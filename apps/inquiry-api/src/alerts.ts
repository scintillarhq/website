import { randomUUID, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto'
import { existsSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import type { FastifyInstance } from 'fastify'
import { uuid } from './accounts.js'
import { actions } from './slots.js'
import { type Store, payload, str, requireThat, day, type Options } from './store.js'

type Mode = 'off' | 'simulate' | 'live'
export type AlertConfig = { mode: Mode; key?: Buffer; socket?: string }
export type Kind = 'new_inquiry' | 'follow_up'
type Rule = { id: string; principal: string | null; version: number }
type Recipient = { encrypted: string; verified: number | null; version: number; expires: number }
export type Event = {
  id: string
  ref: string
  kind: Kind
  mode: Mode
  generation: number
  department: string | null
  principal: string
  recipient_version: number
  rule_id: string
  rule_version: number
  attempt: number
  due: number
  expires: number
}
export function alertConfig(env: NodeJS.ProcessEnv, origin: string): AlertConfig {
  const mode = env.ALERT_MODE || 'off'
  requireThat(['off', 'simulate', 'live'].includes(mode), 'alert_mode')
  const key = env.ALERT_NUMBER_KEY ? Buffer.from(env.ALERT_NUMBER_KEY, 'base64') : undefined
  if (key) requireThat(key.length === 32, 'alert_key')
  const captureOnly = env.SITE_AUDIENCE === 'visitor'
  if (captureOnly) requireThat(!key && !env.ALERT_GATEWAY_SOCKET, 'alert_isolation')
  if (!captureOnly && mode !== 'off') requireThat(key, 'alert_key')
  if (mode === 'live') {
    const socket = env.ALERT_GATEWAY_SOCKET
    requireThat(
      env.PUBLIC_RELEASE === 'yes' &&
        env.PUBLIC_APPROVED === 'yes' &&
        env.ALERT_APPROVED === 'yes' &&
        origin.startsWith('https://') &&
        env.PUBLIC_NOTICE_VERSION &&
        env.PUBLIC_NOTICE_VERSION !== 'preview' &&
        env.ALERT_ENVIRONMENT === 'production' &&
        (captureOnly || (socket && isAbsolute(socket))),
      'alert_isolation',
    )
    return { mode, key, socket }
  }
  requireThat(!env.ALERT_GATEWAY_SOCKET, 'alert_isolation')
  return { mode: mode as Mode, key }
}

function seal(key: Buffer, id: string, phone: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(id))
  const bytes = Buffer.concat([cipher.update(phone), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString('base64')
}
export function unseal(key: Buffer, id: string, value: string) {
  const bytes = Buffer.from(value, 'base64')
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
  cipher.setAAD(Buffer.from(id))
  cipher.setAuthTag(bytes.subarray(12, 28))
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString()
}

type Policy = { mode: Mode; paused: number; generation: number }
export const policy = (s: Store) =>
  s.one<Policy>('SELECT mode,paused,generation FROM alert_policy WHERE id=1')!
export function setPolicy(s: Store, config: AlertConfig | undefined, command: string) {
  requireThat(!existsSync(join(s.root, 'ISOLATED')), 'isolated')
  return s.tx(() => {
    const current = policy(s)
    if (command === 'off' || command === 'enable') {
      const mode = command === 'off' ? 'off' : config?.mode
      requireThat(mode && (mode === 'off' || !!config?.key), 'alert_mode')
      requireThat(command === 'off' || (current.mode === 'off' && mode !== 'off'), 'stop_first')
      s.run(
        "UPDATE alerts SET state='cancelled',reason='policy' WHERE state IN ('pending','checking','paused')",
      )
      s.run('UPDATE alert_policy SET mode=?,paused=1,generation=generation+1', mode)
    } else if (command === 'pause') {
      s.run('UPDATE alert_policy SET paused=1')
      s.run(
        "UPDATE alerts SET state='paused',reason='maintenance' WHERE state IN ('pending','checking')",
      )
    } else {
      requireThat(
        command === 'resume' && config?.mode === current.mode && current.mode !== 'off',
        'alert_mode',
      )
      requireThat(
        !s.one(
          "SELECT id FROM alerts WHERE state IN ('sending','unknown','accepted') AND mode=? AND expires>?",
          current.mode,
          Date.now(),
        ),
        'reconcile_first',
      )
      s.run('UPDATE alert_policy SET paused=0')
      s.run(
        "UPDATE alerts SET state='pending',reason='' WHERE state='paused' AND generation=? AND reason='maintenance'",
        current.generation,
      )
    }
    s.audit('operator', 'alerts.' + command)
    return policy(s)
  })
}

export function cancelPending(s: Store, ref: string) {
  s.run(
    "UPDATE alerts SET state='cancelled', reason='changed' WHERE ref=? AND state IN ('pending','checking','paused')",
    ref,
  )
}

export function selectRecipient(s: Store, kind: Kind, ref: string, now: number) {
  const item = s.one<{
    owner: string | null
    department: string | null
    source: string
    due: number | null
    status: string
  }>('SELECT owner,department,source,due,status FROM inquiries WHERE ref=?', ref)
  if (!item || ['已归档', '无效'].includes(item.status)) return
  const rules = s.all<Rule>(
    "SELECT id,principal,version FROM alert_rules WHERE enabled=1 AND kind=? AND (source='*' OR source=?) LIMIT 2",
    kind,
    item.source,
  )
  if (rules.length !== 1) return
  const rule = rules[0]
  const principal = kind === 'new_inquiry' ? rule.principal : item.owner?.split(':')[1]
  if (!principal || !uuid(principal) || (kind === 'follow_up' && (!item.department || !item.due)))
    return
  const recipient = s.one<Recipient>(
    'SELECT encrypted,verified,version,expires FROM recipients WHERE principal=?',
    principal,
  )
  if (!recipient?.verified || recipient.expires <= now) return
  return {
    rule,
    recipient,
    principal,
    department: kind === 'new_inquiry' ? null : item.department,
    due: item.due,
  }
}

// Called in the same transaction as the business change. Never dispatch here.
export function schedule(
  s: Store,
  config: AlertConfig | undefined,
  ref: string,
  kind: Kind,
  revision: number,
  due: number,
) {
  if (!config || config.mode === 'off') return
  const current = policy(s)
  if (current.mode !== config.mode || s.one('SELECT ref FROM imports WHERE ref=?', ref)) return
  const match = selectRecipient(s, kind, ref, Date.now())
  const reason = !match ? 'unresolved' : current.paused ? 'maintenance' : ''
  s.run(
    `INSERT INTO alerts(id,ref,kind,revision,mode,generation,principal,recipient_version,rule_id,rule_version,department,state,due,expires,next,reason)
 VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(ref,kind,revision) DO NOTHING`,
    randomUUID(),
    ref,
    kind,
    revision,
    config.mode,
    current.generation,
    match?.principal ?? null,
    match?.recipient.version ?? null,
    match?.rule.id ?? null,
    match?.rule.version ?? null,
    match?.department ?? null,
    reason ? 'paused' : 'pending',
    due,
    due + day,
    due,
    reason,
  )
}
export function alertRoutes(app: FastifyInstance, s: Store, opt: Options) {
  const root = '/api/admin/alerts'
  app.get(root, async (req) => {
    s.audit(req.member.name, 'alerts.view')
    return {
      ...policy(s),
      sources: actions,
      configured: !!opt.alerts?.key,
      recipients: s.all(
        'SELECT principal,verified,expires,version FROM recipients ORDER BY updated DESC',
      ),
      rules: s.all(
        'SELECT id,kind,source,principal,enabled,version FROM alert_rules ORDER BY rowid DESC',
      ),
      events: s.all(
        'SELECT id,kind,state,reason,attempt,due,mode FROM alerts ORDER BY rowid DESC LIMIT 50',
      ),
    }
  })
  app.post(root + '/recipients', async (req) => {
    const b = payload(req.body),
      principal = b.principal,
      phone = str(b.phone, 16),
      key = opt.alerts?.key
    requireThat(key, 'not_configured', 409)
    requireThat(uuid(principal) && /^\+[1-9]\d{7,14}$/.test(phone) && typeof b.verify === 'boolean')
    return s.tx(() => {
      const prior = s.one<Recipient>(
        'SELECT version,encrypted FROM recipients WHERE principal=?',
        principal,
      )
      requireThat((prior?.version ?? 0) === b.version, 'conflict', 409)
      if (b.verify)
        requireThat(
          prior && b.confirmed === true && unseal(key, principal, prior.encrypted) === phone,
          'verify',
        )
      const now = Date.now()
      s.run(
        `INSERT INTO recipients(principal,encrypted,verified,actor,updated,expires,version) VALUES(?,?,?,?,?,?,1)
    ON CONFLICT(principal) DO UPDATE SET version=version+1,encrypted=excluded.encrypted,verified=excluded.verified,actor=excluded.actor,updated=excluded.updated,expires=excluded.expires`,
        principal,
        seal(key, principal, phone),
        b.verify ? now : null,
        req.member.name,
        now,
        now + opt.days * day,
      )
      s.run(
        "UPDATE alerts SET state='cancelled',reason='recipient' WHERE principal=? AND state IN ('pending','checking','paused')",
        principal,
      )
      s.audit(req.member.name, b.verify ? 'recipient.verify' : 'recipient.change', principal)
      return { ok: true }
    })
  })
  app.post(root + '/rules', async (req) => {
    const b = payload(req.body),
      kind = b.kind,
      source = str(b.source, 32),
      enabled = b.enabled
    const principal = b.principal ?? null
    requireThat(
      ((kind === 'new_inquiry' && uuid(principal)) ||
        (kind === 'follow_up' && principal === null)) &&
        (source === '*' || Object.hasOwn(actions, source)) &&
        typeof enabled === 'boolean',
    )
    const id = b.id ?? randomUUID()
    requireThat(uuid(id))
    return s.tx(() => {
      if (principal && enabled)
        requireThat(
          s.one(
            'SELECT 1 FROM recipients WHERE principal=? AND verified IS NOT NULL AND expires>?',
            principal,
            Date.now(),
          ),
          'verify',
        )
      const prior = s.one('SELECT version FROM alert_rules WHERE id=?', id)
      requireThat(
        b.id === undefined ? b.version === 0 : prior && prior.version === b.version,
        'conflict',
        409,
      )
      s.run(
        `INSERT INTO alert_rules(id,kind,source,principal,enabled,version) VALUES(?,?,?,?,?,1)
      ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,source=excluded.source,principal=excluded.principal,enabled=excluded.enabled,version=version+1`,
        id,
        kind,
        source,
        principal,
        Number(enabled),
      )
      s.run(
        "UPDATE alerts SET state='cancelled',reason='rule' WHERE (rule_id=? OR (kind=? AND (?='*' OR ref IN(SELECT ref FROM inquiries WHERE source=?)))) AND state IN ('pending','checking','paused')",
        id,
        kind,
        source,
        source,
      )
      s.audit(req.member.name, 'alerts.rule', id)
      return { id }
    })
  })
}
