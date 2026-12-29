import type { FollowUp, InquiryDetail, Member } from '../../contracts/admin.js'
import { Fault, type Store, payload, str, requireThat } from './store.js'
import { states } from './inquiry-fields.js'

type AccessRow = Pick<InquiryDetail, 'ref' | 'owner' | 'version'>
type DetailRow = Omit<InquiryDetail, 'history' | 'original_source' | 'batch'>

function authorize(
  store: Store,
  member: Member,
  item: AccessRow | undefined,
  adminOnly = false,
): asserts item {
  if (!item || (member.role !== 'admin' && (adminOnly || item.owner !== member.name))) {
    store.audit(member.name, 'record', item?.ref || 'unknown', 'denied')
    throw new Fault(404, 'missing')
  }
}

function authorizedRecord(store: Store, member: Member, ref: string, adminOnly = false) {
  const item = store.one<AccessRow>('SELECT ref,owner,version FROM inquiries WHERE ref=?', ref)
  authorize(store, member, item, adminOnly)
  return item
}

export function getInquiry(store: Store, member: Member, ref: string): InquiryDetail {
  const detail = store.one<DetailRow>(
    `SELECT ref,created,source,name,company,contact,industry,topic,message,consent,notice,
            owner,status,due,version,state,attempt,next
       FROM inquiries LEFT JOIN delivery USING(ref) WHERE ref=?`,
    ref,
  )
  authorize(store, member, detail)
  store.audit(member.name, 'view', ref)
  return {
    ...detail,
    ...store.one<Pick<InquiryDetail, 'original_source' | 'batch'>>(
      'SELECT original_source,batch FROM imports WHERE ref=?',
      ref,
    ),
    history: store.all<FollowUp>(
      'SELECT ref,actor,at,note,status,owner,due FROM events WHERE ref=? ORDER BY at DESC,rowid DESC',
      ref,
    ),
  }
}

export function updateInquiry(store: Store, member: Member, ref: string, input: unknown) {
  const body = payload(input)
  // Denials must survive a rollback. Recheck ownership under the write lock as well.
  authorizedRecord(store, member, ref)
  return store.tx(() => {
    const previous = authorizedRecord(store, member, ref)
    requireThat(previous.version === body.version, 'conflict', 409)
    const owner = body.owner || null
    requireThat(member.role === 'admin' || previous.owner === owner, 'forbidden', 403)
    requireThat(
      owner === null ||
        (typeof owner === 'string' &&
          store.one(
            "SELECT name FROM users WHERE name=? AND name GLOB 'iam:*:*' AND enabled=0",
            owner,
          )),
    )
    const status = body.status
    requireThat(typeof status === 'string' && states.some((state) => state === status))
    const note = str(body.note, 2000, true)
    const due = body.due ?? null
    requireThat(
      due === null ||
        (typeof due === 'number' && Number.isSafeInteger(due) && due > 0 && due < 8640000000000000),
    )
    store.run(
      'UPDATE inquiries SET owner=?,status=?,due=?,version=version+1 WHERE ref=?',
      owner,
      status,
      due,
      ref,
    )
    store.run(
      'INSERT INTO events(ref,actor,at,note,status,owner,due) VALUES(?,?,?,?,?,?,?)',
      ref,
      member.name,
      Date.now(),
      note,
      status,
      owner,
      due,
    )
    store.audit(member.name, 'update', ref)
    return { ok: true }
  })
}

export function rejectRetry(store: Store, member: Member, ref: string): never {
  authorizedRecord(store, member, ref, true)
  throw new Fault(409, 'notifications_disabled')
}
