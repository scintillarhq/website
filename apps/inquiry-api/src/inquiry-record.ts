import type { FollowUp, InquiryDetail, Member } from '../../contracts/admin.js'
import { type Store, str, requireThat, type Options } from './store.js'
import { states } from './inquiry-fields.js'
import { type Ownership, persistOwner } from './access.js'
import { cancelPending, schedule } from './alerts.js'

type DetailRow = Omit<InquiryDetail, 'history' | 'original_source' | 'batch' | 'link'>

export function getInquiry(
  store: Store,
  member: Member,
  ref: string,
  visibility: { sql: string; args: string[] },
): InquiryDetail {
  const detail = store.one<DetailRow>(
    `SELECT ref,created,source,name,company,contact,industry,topic,message,consent,notice,
            owner,department,status,due,version,state,attempt,next
       FROM inquiries LEFT JOIN delivery USING(ref) WHERE ref=?`,
    ref,
  )
  requireThat(detail, 'missing', 404)
  const link = store.one<NonNullable<InquiryDetail['link']>>(
    'SELECT l.customer,l.contact,c.name FROM links l JOIN customers c ON c.id=l.customer WHERE ref=? AND c.expires>? AND ' +
      visibility.sql,
    ref,
    Date.now(),
    ...visibility.args,
  )
  store.audit(member.name, 'view', ref)
  return {
    ...detail,
    ...(link ? { link } : {}),
    ...store.one<Pick<InquiryDetail, 'original_source' | 'batch'>>(
      'SELECT original_source,batch FROM imports WHERE ref=?',
      ref,
    ),
    history: store.all<FollowUp>(
      'SELECT ref,actor,at,note,status,owner,department,previous_owner,previous_department,due FROM events WHERE ref=? ORDER BY at DESC,rowid DESC',
      ref,
    ),
  }
}

export function updateInquiry(
  store: Store,
  member: Member,
  ref: string,
  body: Record<string, unknown>,
  next: Ownership,
  move: boolean,
  options: Options,
  edit: boolean,
) {
  const { owner, department } = next
  const previous = store.one<Ownership & { version: number; status: string; due: number | null }>(
    'SELECT version,owner,department,status,due FROM inquiries WHERE ref=?',
    ref,
  )!
  requireThat(previous.version === body.version, 'conflict', 409)
  persistOwner(store, owner)
  const status = edit ? body.status : previous.status
  requireThat(typeof status === 'string' && states.some((state) => state === status))
  const note = str(body.note, 2000, true)
  let due = edit ? (body.due ?? null) : previous.due
  requireThat(
    due === null ||
      (typeof due === 'number' && Number.isSafeInteger(due) && due > 0 && due < 8640000000000000),
  )
  if (status === '已归档' || status === '无效') due = null
  store.run(
    'UPDATE inquiries SET owner=?,department=?,status=?,due=?,version=version+1 WHERE ref=?',
    owner,
    department,
    status,
    due,
    ref,
  )
  store.run(
    'INSERT INTO events(ref,actor,at,note,status,owner,due,department,previous_owner,previous_department) VALUES(?,?,?,?,?,?,?,?,?,?)',
    ref,
    member.name,
    Date.now(),
    note,
    status,
    owner,
    due,
    department,
    previous.owner,
    previous.department,
  )
  if (move) store.audit(member.name, 'assign', ref)
  if (edit) store.audit(member.name, 'update', ref)
  cancelPending(store, ref)
  if (owner && due) schedule(store, options.alerts, ref, 'follow_up', previous.version + 1, due)
  return { ok: true }
}
