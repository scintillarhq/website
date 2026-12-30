import { randomUUID } from 'node:crypto'
import { type Store, hash, requireThat, str, payload, type Options } from './store.js'
import { inquiryFields } from './inquiry-fields.js'
import { schedule } from './alerts.js'
import { actions } from './slots.js'

export function receive(store: Store, options: Options, input: unknown) {
  const body = payload(input)
  const id = str(body.id, 36)
  requireThat(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(id))
  const source = str(body.source, 32)
  requireThat(Object.hasOwn(actions, source))
  const values = [source, ...inquiryFields(body, 'website')]
  requireThat(body.consent === true)
  requireThat(body.version === options.notice, 'notice', 409)
  const fingerprint = hash(JSON.stringify([...values, options.notice]))
  return store.tx(() => {
    const saved = store.one<{ ref: string; fingerprint: string }>(
      'SELECT ref,fingerprint FROM inquiries WHERE request=?',
      id,
    )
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
    schedule(store, options.alerts, reference, 'new_inquiry', 1, now)
    return { reference }
  })
}
