import test from 'node:test'
import assert from 'node:assert/strict'
import { context, message } from './fixture.mjs'
import { ingest } from '../dist/import.js'
import { seed } from '../dist/media.js'

function fields(value, expected) {
  assert.deepEqual(Object.keys(value).sort(), expected.split(' ').sort())
}

test('a failed rejection audit returns a generic error without exposing storage details', async (t) => {
  const { db, request } = context(t)
  db.db.exec(`CREATE TRIGGER fail_audit BEFORE INSERT ON audit WHEN NEW.action='reject'
    BEGIN SELECT RAISE(ABORT,'private storage error'); END`)
  const rejected = await request('/api/inquiries', message(), { origin: 'https://other.test' })
  assert.equal(rejected.statusCode, 503)
  assert.deepEqual(rejected.json(), { error: 'unavailable' })
  assert.equal(db.one('SELECT 1 FROM inquiries'), undefined)
})

test('admin inquiry responses expose only the intended fields as storage evolves', async (t) => {
  const { db, login, request } = context(t)
  const admin = await login()
  const response = await request('/api/inquiries', message())
  fields(response.json(), 'reference')
  const ref = response.json().reference
  const path = 'inquiries/' + ref
  db.run("INSERT INTO delivery(ref,state,lease) VALUES(?,'failed','internal')", ref)
  assert.equal((await admin(path, { version: 1, status: '已联系', note: 'ok' })).statusCode, 200)

  // Future storage columns must never silently become API fields.
  for (const table of ['inquiries', 'delivery', 'events', 'users']) {
    db.db.exec(`ALTER TABLE ${table} ADD COLUMN internal_${table} TEXT DEFAULT 'internal'`)
  }
  fields(
    (await admin('me')).json(),
    'name role csrf canMedia canUpdate canCustomers canEditCustomers canAssignCustomers canAlerts canRead',
  )
  const list = await admin('inquiries')
  assert.equal(list.headers['cache-control'], 'no-store')
  fields(list.json(), 'counts rows total states sources owners')
  fields(
    list.json().rows[0],
    'ref created company topic status owner department source due state masked',
  )
  assert.equal(list.json().rows[0].masked, message().contact[0] + '***')
  assert.ok(!list.body.includes(message().contact))

  const detail = (await admin(path)).json()
  fields(
    detail,
    'ref created source name company contact industry topic message consent notice owner department status due version state attempt next history',
  )
  fields(
    detail.history[0],
    'ref actor at note status owner department previous_owner previous_department due',
  )
  assert.equal(detail.contact, message().contact)
  assert.equal(detail.state, 'failed')
  assert.equal(detail.version, 2)

  const batch = ingest(
    db,
    'sample',
    [
      'record_id,提交时间,姓名,公司,联系方式,留言,来源',
      'one,2024-01-01 12:00:00,访客,示例,qa@example.invalid,,线下',
    ].join('\n'),
    true,
  )
  const imported = db.one('SELECT ref FROM imports WHERE batch=?', batch.batch)
  const previous = (await admin('inquiries/' + imported.ref)).json()
  assert.equal(previous.batch, batch.batch)
  assert.equal(previous.original_source, '线下')
  assert.equal(previous.consent, null)
  assert.equal(previous.state, null)
})

test('staff filters preserve the owner scope and failed writes roll back with no details disclosed', async (t) => {
  const { db, login, submit } = context(t)
  const admin = await login()
  const staff = await login('B', 'staff')
  const visible = await submit()
  const hidden = await submit({ ...message(), company: 'Hidden' })
  const path = 'inquiries/' + visible
  const update = {
    owner: staff.owner,
    department: staff.person.department,
    version: 1,
    status: '跟进中',
    due: Date.now() - 1000,
  }
  assert.equal((await admin(path, update)).statusCode, 200)
  for (const query of ['view=pending', 'search=Hidden', 'owner=A', 'source=home']) {
    const list = (await staff('inquiries?' + query)).json()
    assert.deepEqual(list.counts, { total: 1, pending: 0, assigned: 1, mine: 1, overdue: 1 })
    assert.deepEqual(list.owners, [staff.owner])
    assert.deepEqual(list.rows, [])
    assert.equal(list.total, 0)
  }
  const denied = await staff('inquiries/' + hidden, update)
  assert.equal(denied.statusCode, 404)
  assert.deepEqual(denied.json(), { error: 'missing' })
  assert.ok(
    db.one(
      "SELECT 1 FROM audit WHERE actor=? AND subject=? AND result='denied'",
      staff.owner,
      hidden,
    ),
  )

  db.db.exec(
    "CREATE TRIGGER fail_event BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'private error'); END",
  )
  const failed = await staff(path, { ...update, version: 2, status: '已归档', note: 'private' })
  assert.equal(failed.statusCode, 503)
  assert.deepEqual(failed.json(), { error: 'unavailable' })
  const item = (await staff(path)).json()
  assert.equal(item.version, 2)
  assert.equal(item.status, '跟进中')
  assert.equal(item.history.length, 1)
  assert.equal(
    db.one("SELECT 1 FROM audit WHERE actor=? AND action='update'", staff.owner),
    undefined,
  )
})

test('media library and edition responses have explicit fields independent of storage', async (t) => {
  const { db, opt, login } = context(t)
  await seed(db, '../web/public', opt, 'test')
  const admin = await login()
  db.db.exec('ALTER TABLE assets ADD COLUMN internal_path TEXT')
  db.db.exec('ALTER TABLE editions ADD COLUMN internal_note TEXT')
  const response = await admin('media')
  assert.equal(response.headers['cache-control'], 'no-store')
  const library = response.json()
  fields(library, 'slots version manifest assets quota history')
  fields(library.assets[0], 'id slot digest size width height duration actor created')
  fields(library.history[0], 'id parent actor rights created manifest')
})
