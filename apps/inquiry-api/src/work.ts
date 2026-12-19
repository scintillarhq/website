import type { FastifyInstance } from 'fastify'
import { Store, payload, str, requireThat } from './store.js'
import type { User } from './auth.js'
import { actions } from './slots.js'
const states = ['待处理', '已联系', '跟进中', '已归档', '无效']
const open = "status NOT IN ('已归档','无效')"
export function work(app: FastifyInstance, s: Store) {
  const root = '/api/admin/inquiries'
  function authorize(member: User, ref: string, admin = false) {
    const item = s.one('SELECT * FROM inquiries LEFT JOIN delivery USING(ref) WHERE ref=?', ref)
    const allowed = item && (member.role === 'admin' || (!admin && item.owner === member.name))
    if (!allowed) s.audit(member.name, 'record', item?.ref || 'unknown', 'denied')
    requireThat(allowed, 'missing', 404)
    return item
  }
  app.get(root, async (req) => {
    const u = req.member,
      q = payload(req.query),
      params: (string | number)[] = []
    const clauses = ['1']
    const filter = (sql: string, value: string | number) => {
      clauses.push(sql)
      params.push(value)
    }
    if (u.role !== 'admin') filter('owner=?', u.name)
    const scope = clauses.join(' AND ')
    const now = Date.now()
    const counts = s.one(
      `SELECT count(*) total,count(*) FILTER(WHERE status='待处理') pending,
  count(*) FILTER(WHERE owner=? AND ${open}) mine,count(*) FILTER(WHERE due<? AND ${open}) overdue FROM inquiries WHERE ${scope}`,
      u.name,
      now,
      ...params,
    )
    if (q.view === 'pending') clauses.push("status='待处理'")
    if (q.view === 'mine') filter('owner=? AND ' + open, u.name)
    if (q.view === 'overdue') filter('due<? AND ' + open, now)
    if (q.search) filter('instr(lower(company),lower(?))>0', str(q.search, 120))
    for (const key of ['status', 'owner', 'source']) if (q[key]) filter(key + '=?', str(q[key], 50))
    const where = clauses.join(' AND ')
    const page = Number(q.page || 1)
    requireThat(Number.isSafeInteger(page) && page >= 1 && page < 100000)
    const total = s.one('SELECT COUNT(*) n FROM inquiries WHERE ' + where, ...params)!.n
    const rows = s.all(
      "SELECT ref,created,company,topic,status,owner,source,due,state,substr(contact,1,1)||'***' masked FROM inquiries LEFT JOIN delivery USING(ref) WHERE " +
        where +
        ' ORDER BY created DESC,ref LIMIT 15 OFFSET ?',
      ...params,
      (page - 1) * 15,
    )
    s.audit(u.name, 'list')
    return {
      counts,
      rows,
      total,
      states,
      sources: { ...actions, import: '历史导入' },
      owners:
        u.role === 'admin'
          ? s.all('SELECT name FROM users WHERE enabled ORDER BY name').map((x) => x.name)
          : [u.name],
    }
  })
  app.get<{ Params: { ref: string } }>(root + '/:ref', async (req) => {
    const item = authorize(req.member, req.params.ref)
    const { request, fingerprint, lease, ...detail } = item
    s.audit(req.member.name, 'view', item.ref)
    return {
      ...detail,
      ...s.one('SELECT original_source,batch FROM imports WHERE ref=?', item.ref),
      history: s.all('SELECT * FROM events WHERE ref=? ORDER BY at DESC,rowid DESC', item.ref),
    }
  })
  app.post<{ Params: { ref: string } }>(root + '/:ref', async (req) => {
    const u = req.member,
      b = payload(req.body),
      ref = req.params.ref
    authorize(u, ref)
    return s.tx(() => {
      const old = authorize(u, ref)
      requireThat(old.version === b.version, 'conflict', 409)
      const owner = b.owner || null
      requireThat(u.role === 'admin' || old.owner === owner, 'forbidden', 403)
      requireThat(
        owner === null ||
          (typeof owner === 'string' && s.one('SELECT name FROM users WHERE name=? AND enabled', owner)),
      )
      requireThat(states.includes(b.status))
      const note = str(b.note, 2000, true)
      const due = b.due ?? null
      requireThat(due === null || (Number.isSafeInteger(due) && due > 0 && due < 8640000000000000))
      s.run(
        'UPDATE inquiries SET owner=?,status=?,due=?,version=version+1 WHERE ref=?',
        owner,
        b.status,
        due,
        ref,
      )
      s.run(
        'INSERT INTO events VALUES(?,?,?,?,?,?,?)',
        ref,
        u.name,
        Date.now(),
        note,
        b.status,
        owner,
        due,
      )
      s.audit(u.name, 'update', ref)
      return { ok: true }
    })
  })
  app.post<{ Params: { ref: string } }>(root + '/:ref/retry', async (req) => {
    const item = authorize(req.member, req.params.ref, true)
    requireThat(
      s.run(
        "UPDATE delivery SET state='pending',next=0,attempt=0 WHERE ref=? AND state='failed'",
        item.ref,
      ).changes,
      'conflict',
      409,
    )
    s.audit(req.member.name, 'retry', item.ref)
    return { ok: true }
  })
}
