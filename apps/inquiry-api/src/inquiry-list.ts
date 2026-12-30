import type { InquiryList, InquirySummary, Member } from '../../contracts/admin.js'
import { visible } from './access.js'
import type { Scope } from './accounts.js'
import { states } from './inquiry-fields.js'
import { actions } from './slots.js'
import { type Store, payload, requireThat, str } from './store.js'

const open = "status NOT IN ('已归档','无效')"
const pageSize = 15

export function listInquiries(
  store: Store,
  member: Member,
  query: unknown,
  read: Scope,
  assignAll: boolean,
): InquiryList {
  const filters = payload(query)
  const now = Date.now()
  const { sql: scope, args } = visible(read, member.name)
  const params: (string | number)[] = [...args]

  // Counters cover the member's visible records, before applying the selected filters.
  const counts = store.one<InquiryList['counts']>(
    `SELECT count(*) total,
            count(*) FILTER(WHERE status='待处理') pending,
            count(*) FILTER(WHERE owner IS NOT NULL) assigned,
            count(*) FILTER(WHERE owner=? AND ${open}) mine,
            count(*) FILTER(WHERE due<? AND ${open}) overdue
       FROM inquiries WHERE ${scope}`,
    member.name,
    now,
    ...params,
  )!

  const conditions = [scope]
  function addFilter(sql: string, value: string | number) {
    conditions.push(sql)
    params.push(value)
  }
  if (filters.view === 'pending') conditions.push("status='待处理'")
  if (filters.view === 'assigned') conditions.push('owner IS NOT NULL')
  if (filters.view === 'mine') addFilter('owner=? AND ' + open, member.name)
  if (filters.view === 'overdue') addFilter('due<? AND ' + open, now)
  if (filters.search) addFilter('instr(lower(company),lower(?))>0', str(filters.search, 120))
  for (const key of ['status', 'owner', 'department', 'source']) {
    if (filters[key]) addFilter(key + '=?', str(filters[key], 180))
  }

  const page = Number(filters.page || 1)
  requireThat(Number.isSafeInteger(page) && page >= 1 && page < 100000)
  const where = conditions.join(' AND ')
  const total = store.one<{ n: number }>(
    'SELECT COUNT(*) n FROM inquiries WHERE ' + where,
    ...params,
  )!.n
  const rows = store.all<InquirySummary>(
    `SELECT ref,created,company,topic,status,owner,department,source,due,state,substr(contact,1,1)||'***' masked
       FROM inquiries LEFT JOIN delivery USING(ref)
      WHERE ${where} ORDER BY created DESC,ref LIMIT ? OFFSET ?`,
    ...params,
    pageSize,
    (page - 1) * pageSize,
  )
  store.audit(member.name, 'list')
  return {
    counts,
    rows,
    total,
    states,
    sources: { ...actions, import: '历史导入' },
    owners:
      assignAll && read.all
        ? store
            .all<{ name: string }>(
              "SELECT name FROM users WHERE name GLOB 'iam:*:*' AND enabled=0 ORDER BY name",
            )
            .map((row) => row.name)
        : [
            ...new Set([
              member.name,
              ...store
                .all<{ owner: string }>(
                  'SELECT DISTINCT owner FROM inquiries WHERE owner IS NOT NULL AND ' + scope,
                  ...args,
                )
                .map((row) => row.owner),
            ]),
          ],
  }
}
