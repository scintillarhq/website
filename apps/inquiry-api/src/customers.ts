import type { FastifyInstance } from 'fastify'
import { randomUUID } from 'node:crypto'
import type { Customer, Contact, Customers, CustomerDetail } from '../../contracts/admin.js'
import { ownership, visible, persistOwner } from './access.js'
import { uuid } from './accounts.js'
import { day, type Store, type Options, str, payload, requireThat } from './store.js'
import { validContact } from './inquiry-fields.js'

type ById = { Params: { id: string } }
const columns = 'id,name,owner,department,archived,expires,version'
const root = '/api/admin/customers'

function customer(store: Store, id: string) {
  const current = store.one<Customer>('SELECT ' + columns + ' FROM customers WHERE id=?', id)
  requireThat(current && current.expires > Date.now(), 'missing', 404)
  return current
}

export function customerRoutes(app: FastifyInstance, store: Store, options: Options) {
  app.get(root, async (req): Promise<Customers> => {
    const [read, assign] = await Promise.all([
      req.access.list('customer'),
      req.access.list('customer', 'assign'),
    ])
    requireThat(read, 'forbidden', 403)
    req.access.validate()
    const q = payload(req.query)
    const { sql, args } = visible(read, req.member.name)
    let where = sql + ' AND expires>?'
    const params: (string | number)[] = [...args, Date.now()]
    if (q.search) {
      where += ' AND instr(lower(name),lower(?))>0'
      params.push(str(q.search, 120))
    }
    for (const key of ['owner', 'department'])
      if (q[key]) {
        where += ' AND ' + key + '=?'
        params.push(str(q[key], 180))
      }
    if (q.active === '1') where += ' AND archived=0'
    const page = Number(q.page || 1)
    requireThat(Number.isSafeInteger(page) && page > 0 && page < 100000)
    const owners =
      assign?.all && read.all
        ? store
            .all<{ name: string }>(
              "SELECT name FROM users WHERE enabled=0 AND name GLOB 'iam:*:*' ORDER BY name",
            )
            .map((row) => row.name)
        : [
            ...new Set([
              req.member.name,
              ...store
                .all<{ owner: string }>(
                  'SELECT DISTINCT owner FROM customers WHERE owner IS NOT NULL AND expires>? AND ' +
                    sql,
                  Date.now(),
                  ...args,
                )
                .map((row) => row.owner),
            ]),
          ]
    store.audit(req.member.name, 'customers.list')
    return {
      owners,
      rows: store.all<Customer>(
        'SELECT ' +
          columns +
          ' FROM customers WHERE ' +
          where +
          ' ORDER BY created DESC,id LIMIT 15 OFFSET ?',
        ...params,
        (page - 1) * 15,
      ),
      total: store.one<{ n: number }>('SELECT COUNT(*) n FROM customers WHERE ' + where, ...params)!
        .n,
    }
  })
  app.post(root, async (req) => {
    const body = payload(req.body)
    const id = randomUUID(),
      now = Date.now()
    const entry = ownership(store, body, { owner: null, department: null })
    await req.access.createCustomer(id, entry)
    return store.tx(() => {
      req.access.validate()
      persistOwner(store, entry.owner)
      store.run(
        'INSERT INTO customers(id,name,owner,department,created,expires) VALUES(?,?,?,?,?,?)',
        id,
        str(body.name, 120),
        entry.owner,
        entry.department,
        now,
        now + options.days * day,
      )
      store.audit(req.member.name, 'customer.create', id)
      return { id }
    })
  })
  app.get<ById>(root + '/:id', async (req): Promise<CustomerDetail> => {
    const { id } = req.params
    await req.access.record('customer', id)
    const read = await req.access.list('inquiry')
    return store.tx(() => {
      req.access.validate()
      const result: CustomerDetail = {
        ...customer(store, id),
        contacts: store.all<Contact>(
          'SELECT id,name,contact,basis,source,version,expires FROM contacts WHERE customer=? AND expires>? ORDER BY created,id',
          id,
          Date.now(),
        ),
      }
      if (read) {
        const { sql, args } = visible(read, req.member.name, 'i.')
        result.inquiries = store.all<NonNullable<CustomerDetail['inquiries']>[number]>(
          'SELECT i.ref,i.status,i.created,i.due,i.topic FROM inquiries i JOIN links l ON i.ref=l.ref WHERE l.customer=? AND ' +
            sql +
            ' ORDER BY i.created DESC',
          id,
          ...args,
        )
      }
      store.audit(req.member.name, 'customer.view', id)
      return result
    })
  })
  app.post<ById>(root + '/:id', async (req) => {
    const { id } = req.params,
      body = payload(req.body)
    const edit = body.name !== undefined || body.archived !== undefined
    const { next, move } = await req.access.record('customer', id, edit, body)
    requireThat(edit || move)
    return store.tx(() => {
      req.access.validate()
      const record = customer(store, id)
      requireThat(record.version === body.version, 'conflict', 409)
      requireThat(body.archived === undefined || typeof body.archived === 'boolean')
      persistOwner(store, next.owner)
      store.run(
        'UPDATE customers SET name=?,owner=?,department=?,archived=?,version=version+1 WHERE id=?',
        body.name === undefined ? record.name : str(body.name, 120),
        next.owner,
        next.department,
        body.archived === undefined ? record.archived : Number(body.archived),
        id,
      )
      if (move) store.audit(req.member.name, 'customer.assign', id)
      if (edit) store.audit(req.member.name, 'customer.update', id)
      return { ok: true }
    })
  })
  app.post<ById>(root + '/:id/contacts', async (req) => {
    const { id } = req.params,
      body = payload(req.body)
    await req.access.record('customer', id, true)
    const name = str(body.name, 60),
      value = str(body.contact, 160),
      now = Date.now()
    requireThat(
      validContact(value) && body.basis === '独立授权' && body.source === '本人确认',
      'contact',
    )
    return store.tx(() => {
      req.access.validate()
      const record = customer(store, id)
      requireThat(!record.archived && body.version === record.version, 'conflict', 409)
      const person = body.id ?? randomUUID()
      requireThat(uuid(person))
      if (body.id !== undefined) {
        requireThat(typeof body.contactVersion === 'number')
        const write = store.run(
          'UPDATE contacts SET name=?,contact=?,version=version+1 WHERE id=? AND customer=? AND version=? AND expires>?',
          name,
          value,
          person,
          id,
          body.contactVersion,
          now,
        )
        requireThat(write.changes === 1, 'conflict', 409)
      } else
        store.run(
          'INSERT INTO contacts(id,customer,name,contact,source,basis,created,expires) VALUES(?,?,?,?,?,?,?,?)',
          person,
          id,
          name,
          value,
          '本人确认',
          '独立授权',
          now,
          Math.min(record.expires, now + options.days * day),
        )
      store.run('UPDATE customers SET version=version+1 WHERE id=?', id)
      store.audit(req.member.name, body.id ? 'contact.update' : 'contact.create', person)
      return { id: person }
    })
  })
  app.post<{ Params: { ref: string } }>('/api/admin/inquiries/:ref/link', async (req) => {
    const { ref } = req.params,
      body = payload(req.body)
    const before = store.one<{ customer: string }>('SELECT customer FROM links WHERE ref=?', ref)
    requireThat(body.customer === null || uuid(body.customer))
    const next = body.customer
    const contact = body.contact ?? null
    requireThat(contact === null || (next && uuid(contact)))
    const { previous } = await req.access.record('inquiry', ref, true)
    for (const id of new Set([before?.customer, next]))
      if (id) await req.access.record('customer', id, true)
    return store.tx(() => {
      req.access.validate()
      requireThat(
        previous.version === body.version &&
          store.one('SELECT customer FROM links WHERE ref=?', ref)?.customer === before?.customer,
        'conflict',
        409,
      )
      store.run('DELETE FROM links WHERE ref=?', ref)
      if (before) store.audit(req.member.name, 'unlink', ref + ':' + before.customer)
      if (next) {
        const target = customer(store, next)
        requireThat(!target.archived && target.version === body.customerVersion, 'conflict', 409)
        if (contact)
          requireThat(
            store.one(
              'SELECT id FROM contacts WHERE id=? AND customer=? AND expires>?',
              contact,
              next,
              Date.now(),
            ),
            'contact',
          )
        store.run('INSERT INTO links(ref,customer,contact) VALUES(?,?,?)', ref, next, contact)
        store.audit(req.member.name, 'link', ref + ':' + next)
      }
      store.run('UPDATE inquiries SET version=version+1 WHERE ref=?', ref)
      return { ok: true }
    })
  })
}
