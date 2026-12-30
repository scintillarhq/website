import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { Store, migrations } from '../dist/store.js'
import { context, message } from './fixture.mjs'

test('migration, rollback, restart and readiness', async (t) => {
  const { dir, app } = context(t)
  const root = join(dir, 'upgrade')
  mkdirSync(root)
  const old = new DatabaseSync(join(root, 'site.sqlite'))
  old.exec(migrations[0] + 'PRAGMA user_version=1')
  old.close()
  assert.throws(() => new Store(root), /offline_migration/)
  let db
  for (let i = 0; i < 2; i++) {
    db = new Store(root, false, true)
    db.ready()
    assert.equal(db.one('PRAGMA user_version').user_version, 4)
    db.close()
  }
  assert.throws(() => new Store(join(root, 'site.sqlite', 'blocked')))
  assert.equal((await app.inject('/ready')).statusCode, 200)
})
test('public boundary and write limits', async (t) => {
  const { request, db } = context(t)
  const url = '/api/inquiries'
  for (const patch of [
    { name: ' ' },
    { company: '' },
    { contact: 'abc' },
    { consent: false },
    { message: 'x'.repeat(2001) },
    { source: '__proto__' },
    { topic: 'not-a-service' },
    { version: 'old' },
  ]) {
    const res = await request(url, { ...message(), ...patch })
    assert.equal(res.statusCode, patch.version ? 409 : 400)
    assert.ok(!res.body.includes('sample@'))
  }
  assert.equal((await request(url, message(), { origin: 'https://other.test' })).statusCode, 403)
  assert.equal((await request(url, { ...message(), message: 'x'.repeat(18000) })).statusCode, 413)
  assert.equal((await request(url)).statusCode, 404)
  for (let i = 0; i < 15; i++) await request(url, {})
  assert.equal((await request(url, message())).statusCode, 429)
  assert.equal(db.all('SELECT * FROM inquiries').length, 0)
})
test('concurrent submission and transaction failure', async (t) => {
  const { request, submit, db } = context(t),
    b = message()
  const refs = await Promise.all(Array.from({ length: 10 }, () => submit(b)))
  assert.ok(refs[0] && new Set(refs).size === 1)
  assert.equal((await request('/api/inquiries', { ...b, name: '其他' })).statusCode, 409)
  db.db.exec(
    "CREATE TRIGGER fail AFTER INSERT ON inquiries BEGIN SELECT RAISE(ABORT,'disk full'); END",
  )
  assert.equal((await request('/api/inquiries', message())).statusCode, 503)
  assert.equal(db.all('SELECT * FROM delivery').length, 0)
  assert.equal(db.all('SELECT * FROM inquiries').length, 1)
})
test('standalone intake leaves old delivery records inert', async (t) => {
  const { db, submit, login } = context(t)
  const ref = await submit()
  const admin = await login()
  assert.equal((await admin('inquiries/' + ref)).json().state, null)
  db.run("INSERT INTO delivery(ref,state) VALUES(?,'failed')", ref)
  assert.equal((await admin('inquiries/' + ref + '/retry', {})).statusCode, 409)
  assert.equal(db.one('SELECT state FROM delivery WHERE ref=?', ref).state, 'failed')
  assert.equal((await admin('inquiries/' + ref, { version: 1, status: '跟进中' })).statusCode, 200)
  assert.equal((await admin('inquiries/' + ref)).json().status, '跟进中')
})

test('session expiry, csrf, callback replay, login limit, role visibility, transfer & audit', async (t) => {
  const { db, submit, request, login } = context(t)
  const ref = await submit(),
    p = 'inquiries/' + ref
  assert.equal((await request('/api/admin/me')).statusCode, 401)
  const a = await login(),
    b = await login('B', 'staff'),
    c = await login('C', 'staff')
  const change = {
    owner: b.owner,
    department: b.person.department,
    version: 1,
    note: '初次',
    status: '跟进中',
    due: Date.now() - 500,
  }
  assert.equal((await a(p, change, { 'x-csrf-token': 'x' })).statusCode, 403)
  assert.equal((await a(p, change)).statusCode, 200)
  assert.equal((await a(p, change)).statusCode, 409)
  assert.equal((await b(p)).json().message, message().message)
  assert.equal((await b('inquiries?view=overdue')).json().counts.overdue, 1)
  assert.equal(
    (await c('inquiries?search=' + encodeURIComponent(message().company))).json().counts.total,
    0,
  )
  assert.equal((await c(p)).statusCode, 404)
  assert.equal((await b(p, { ...change, owner: c.owner, version: 2 })).statusCode, 403)
  for (const [version, status] of [
    [2, '已归档'],
    [3, '已联系'],
  ])
    assert.equal((await b(p, { ...change, status, version })).statusCode, 200)
  assert.equal((await a(p, { ...change, owner: c.owner, version: 4 })).statusCode, 200)
  assert.equal((await b(p)).statusCode, 404)
  assert.equal((await c(p)).json().history.length, 4)
  assert.doesNotMatch(JSON.stringify(db.all('SELECT * FROM audit')), /离线样本|sample@|纯文本/)
  c.person.active = false
  assert.equal((await c(p)).statusCode, 401)
  b.person.active = false
  assert.equal((await b(p)).statusCode, 401)
  await a('logout', {})
  assert.equal((await a(p)).statusCode, 401)
  assert.equal((await request(a.path, null, { cookie: a.cookie })).statusCode, 401)
  for (let i = 0; i < 5; i++) await request('/api/admin/login', {})
  assert.equal((await request('/api/admin/login', {})).statusCode, 429)
})
