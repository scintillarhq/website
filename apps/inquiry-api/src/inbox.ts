import { randomUUID, createHmac } from 'node:crypto'
import { Store, hash, requireThat, str, payload, token, type Options } from './store.js'
import { actions } from './slots.js'

export function validContact(value: string) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) || /^\+?\d{7,15}$/.test(value.replace(/[ -]/g, ''))
}
export function receive(store: Store, options: Options, input: unknown) {
  const b = payload(input)
  const id = str(b.id, 36)
  requireThat(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(id))
  const values = [
    str(b.source, 32),
    str(b.name, 60),
    str(b.company, 120),
    str(b.contact, 160),
    str(b.industry, 60, true),
    str(b.topic, 60, true),
    str(b.message, 2000, true),
  ]
  const [source, , , contact, , topic] = values
  requireThat(
    Object.hasOwn(actions, source) &&
      ['', '工业智能体', '手机中框外观缺陷检测', '商务合作', '其他'].includes(topic),
  )
  requireThat(validContact(contact))
  requireThat(b.consent === true)
  requireThat(b.version === options.notice, 'notice', 409)
  const fingerprint = hash(JSON.stringify([...values, options.notice]))
  return store.tx(() => {
    const saved = store.one('SELECT ref,fingerprint FROM inquiries WHERE request=?', id)
    if (saved) {
      requireThat(saved.fingerprint === fingerprint, 'conflict', 409)
      return { reference: saved.ref }
    }
    const reference = randomUUID(),
      now = Date.now()
    store.run(
      'INSERT INTO inquiries(ref,request,fingerprint,created,source,name,company,contact,industry,topic,message,consent,notice) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
      reference,
      id,
      fingerprint,
      now,
      ...values,
      now,
      options.notice,
    )
    store.run('INSERT INTO delivery(ref) VALUES(?)', reference)
    return { reference }
  })
}

// A lease lets a replacement worker resume interrupted deliveries after a crash.
export async function deliver(store: Store, opt: Options, now = Date.now()) {
  if (!opt.hook) return false
  const lease = token()
  const job = store.tx(() => {
    const row = store.one(
      "SELECT ref,attempt,created,source FROM delivery JOIN inquiries USING(ref) WHERE state IN ('pending','sending') AND next<=? ORDER BY next,created LIMIT 1",
      now,
    )
    if (row)
      store.run(
        "UPDATE delivery SET state='sending',lease=?,next=? WHERE ref=?",
        lease,
        now + 30000,
        row.ref,
      )
    return row
  })
  if (!job) return false
  const timestamp = String(Math.floor(now / 1000))
  const signature = opt.deliveryKey
    ? { timestamp, sign: createHmac('sha256', timestamp + '\n' + opt.deliveryKey).digest('base64') }
    : {}
  const text = [
    '官网业务咨询',
    job.ref,
    new Date(job.created).toISOString(),
    actions[job.source],
    opt.origin + '/admin/?ref=' + job.ref,
  ].join('\n')
  let ok = false
  try {
    const res = await fetch(opt.hook, {
      method: 'POST',
      redirect: 'error',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...signature, msg_type: 'text', content: { text } }),
      signal: AbortSignal.timeout(6000),
    })
    const data = (await res.json()) as { code?: number; StatusCode?: number }
    ok = res.ok && (data.code ?? data.StatusCode) === 0
  } catch {
    /* do not log webhook URLs or provider payloads */
  }
  const state = ok ? 'sent' : job.attempt >= 4 ? 'failed' : 'pending'
  store.run(
    'UPDATE delivery SET state=?,attempt=attempt+1,next=?,lease=NULL WHERE ref=? AND lease=?',
    state,
    now + 15000 * 4 ** job.attempt,
    job.ref,
    lease,
  )
  return true
}
