import { randomUUID } from 'node:crypto'
import { existsSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import { request } from 'node:http'
import { type Store, day, requireThat, hash } from './store.js'
import { eligible, type StaffIAM } from './accounts.js'
import { policy, selectRecipient, type AlertConfig, type Event, unseal } from './alerts.js'

export type Receipt = {
  id: string
  state: 'accepted' | 'delivered' | 'not_accepted' | 'rejected' | 'unknown'
}
export type Gateway = {
  mode: 'live' | 'simulate'
  send: (data: { id: string; phone: string; template: 'staff_todo' }) => Promise<Receipt>
  query: (id: string) => Promise<Receipt>
}
export function gateway(c: AlertConfig): Gateway {
  if (c.mode === 'simulate')
    return {
      mode: 'simulate',
      async send({ id }) {
        return { id, state: 'accepted' }
      },
      async query(id) {
        return { id, state: 'delivered' }
      },
    }
  const socketPath = c.socket
  requireThat(c.mode === 'live' && socketPath, 'disabled')
  function exchange(path: string, body: object): Promise<Receipt> {
    const stat = lstatSync(socketPath!)
    requireThat(stat.isSocket() && stat.uid === 0 && (stat.mode & 7) === 0, 'gateway')
    return new Promise((resolve, reject) => {
      const req = request(
        {
          socketPath,
          path,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(5000),
        },
        (res) => {
          let data = ''
          res.on('error', reject)
          res.on('data', (chunk) => {
            data += chunk
            if (data.length > 4096) res.destroy(Error('size'))
          })
          res.on('end', () => {
            try {
              requireThat(res.statusCode === 200, 'gateway')
              resolve(JSON.parse(data))
            } catch {
              reject(Error('receipt'))
            }
          })
        },
      )
      req.on('error', reject)
      req.end(JSON.stringify(body))
    })
  }
  return {
    mode: 'live',
    send: (data) => exchange('/send', data),
    query: (id) => exchange('/query', { id }),
  }
}

function provider(c: AlertConfig) {
  return c.mode === 'simulate' ? 'simulate' : hash(c.socket!)
}

function result(s: Store, id: string, receipt: Receipt, now: number) {
  s.tx(() => {
    const row = s.one<{
      id: string
      state: string
      attempt: number
      expires: number
      generation: number
    }>('SELECT id,state,attempt,expires,generation FROM alerts WHERE attempt_id=?', id)
    if (!row || !['sending', 'unknown', 'accepted'].includes(row.state)) return
    const state =
      receipt?.id === id &&
      ['accepted', 'delivered', 'not_accepted', 'rejected'].includes(receipt?.state)
        ? receipt.state
        : 'unknown'
    if (row.state === 'accepted' && (state === 'unknown' || state === 'not_accepted')) return
    const retry =
      state === 'not_accepted' &&
      row.attempt < 3 &&
      row.expires > now &&
      row.generation === policy(s).generation
    const next = retry ? 'pending' : ['not_accepted', 'rejected'].includes(state) ? 'failed' : state
    s.run('UPDATE alert_attempts SET state=? WHERE id=?', state, id)
    s.run(
      'UPDATE alerts SET state=?,next=?,lease=NULL,reason=? WHERE id=?',
      next,
      now + 60000 * 2 ** row.attempt,
      retry ? 'retry' : '',
      row.id,
    )
    s.audit('worker', 'alert.' + next, row.id)
  })
}

export async function dispatch(s: Store, c: AlertConfig, iam: StaffIAM, g: Gateway = gateway(c)) {
  requireThat(g.mode === c.mode && c.key && !existsSync(join(s.root, 'ISOLATED')), 'isolated')
  const event = s.tx(() => {
    const current = policy(s),
      now = Date.now()
    s.run(
      "UPDATE alerts SET state='unknown',reason='interrupted' WHERE lease<=? AND state='sending'",
      now,
    )
    s.run("UPDATE alerts SET state='pending' WHERE lease<=? AND state='checking'", now)
    s.run(
      "UPDATE alerts SET state='cancelled',reason='expired' WHERE expires<=? AND state IN ('pending','checking','paused')",
      now,
    )
    if (current.mode !== c.mode || current.paused) return
    const row = s.one<Event>(
      "SELECT * FROM alerts WHERE mode=? AND generation=? AND state='pending' AND next<=? ORDER BY next LIMIT 1",
      c.mode,
      current.generation,
      now,
    )
    if (row) s.run("UPDATE alerts SET state='checking',lease=? WHERE id=?", now + 30000, row.id)
    return row
  })
  if (!event) return
  let ok = false
  try {
    ok =
      (event.kind !== 'follow_up' ||
        (await eligible(iam, event.principal, 'inquiry', event.department ?? undefined))) &&
      (await eligible(iam, event.principal, event.kind, event.department ?? undefined))
  } catch {
    /* no local fallback */
  }
  const task = s.tx(() => {
    const now = Date.now(),
      current = policy(s)
    if (!s.one("SELECT id FROM alerts WHERE id=? AND state='checking' AND lease>?", event.id, now))
      return
    const match = selectRecipient(s, event.kind, event.ref, now)
    function stop(reason: string) {
      s.run("UPDATE alerts SET state='paused',reason=? WHERE id=?", reason, event!.id)
      s.audit('worker', 'alert.pause', event!.id, reason)
    }
    if (
      !ok ||
      current.paused ||
      current.mode !== c.mode ||
      event.generation !== current.generation ||
      !match ||
      event.expires <= now ||
      match.principal !== event.principal ||
      match.rule.id !== event.rule_id ||
      match.rule.version !== event.rule_version ||
      match.recipient.version !== event.recipient_version ||
      match.department !== event.department ||
      (event.kind === 'follow_up' && match.due !== event.due)
    )
      return stop('unavailable')
    const usage = s.one<{ total: number; personal: number }>(
      'SELECT count(*) total,count(*) FILTER(WHERE principal=?) personal FROM alert_attempts WHERE at>?',
      event.principal,
      now - day,
    )!
    if (usage.total >= 200 || usage.personal >= 20) return stop('quota')
    let phone: string
    try {
      phone = unseal(c.key!, event.principal, match.recipient.encrypted)
    } catch {
      return stop('key')
    }
    const id = randomUUID()
    s.run(
      "INSERT INTO alert_attempts VALUES(?,?,?,?,'sending',?)",
      id,
      event.id,
      event.principal,
      now,
      provider(c),
    )
    s.run(
      "UPDATE alerts SET state='sending',attempt=attempt+1,lease=?,attempt_id=?,reason='' WHERE id=?",
      now + 30000,
      id,
      event.id,
    )
    s.audit('worker', 'alert.submit', event.id)
    return { id, phone, template: 'staff_todo' as const }
  })
  if (!task) return
  let reply: Receipt
  try {
    reply = await g.send(task)
  } catch {
    reply = { id: task.id, state: 'unknown' }
  }
  result(s, task.id, reply, Date.now())
}

export async function reconcileAlerts(s: Store, c: AlertConfig, g: Gateway = gateway(c)) {
  requireThat(g.mode === c.mode && !existsSync(join(s.root, 'ISOLATED')), 'isolated')
  const rows = s.all<{ attempt_id: string }>(
    "SELECT attempt_id FROM alerts JOIN alert_attempts t ON t.id=alerts.attempt_id WHERE t.provider=? AND mode=? AND alerts.state IN ('unknown','accepted') AND next<=? ORDER BY next LIMIT 20",
    provider(c),
    c.mode,
    Date.now(),
  )
  for (const { attempt_id: id } of rows) {
    try {
      result(s, id, await g.query(id), Date.now())
    } catch {
      s.audit('worker', 'alert.query', id, 'unavailable')
    }
  }
  return { checked: rows.length }
}
