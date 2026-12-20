import { randomUUID } from 'node:crypto'
import { Store, hash, requireThat, str, payload, type Options } from './store.js'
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
    return { reference }
  })
}
