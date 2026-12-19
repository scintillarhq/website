import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { Store } from '../dist/store.js'
import { deliver } from '../dist/inbox.js'
import { suspend } from '../dist/auth.js'
import { context, message } from './fixture.mjs'

test('migration, rollback, restart and readiness', async (t) => {
  const { dir, app } = context(t)
  const root = join(dir, 'upgrade')
  let db = new Store(root)
  db.db.exec(
    'ALTER TABLE imports DROP COLUMN original_source; DROP INDEX erased_origin; DROP INDEX delivery_due; DROP TABLE editions;DROP TABLE assets;PRAGMA user_version=1',
  )
  db.close()
  for (let i = 0; i < 2; i++) {
    db = new Store(root)
    db.ready()
    assert.equal(db.one('PRAGMA user_version').user_version, 3)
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
  db.db.exec("CREATE TRIGGER fail BEFORE INSERT ON delivery BEGIN SELECT RAISE(ABORT,'disk full'); END")
  assert.equal((await request('/api/inquiries', message())).statusCode, 503)
  assert.equal(db.all('SELECT * FROM delivery').length, 1)
  assert.equal(db.all('SELECT * FROM inquiries').length, 1)
})
test('provider business errors, interrupted lease, bounded retries, redaction and manual retry', async (t) => {
  const { db, opt, submit, login } = context(t)
  const sent = []
  let ok = false
  const hook = createServer(async (req, res) => {
    let b = ''
    for await (const c of req) b += c
    sent.push(JSON.parse(b))
    res.end(JSON.stringify({ code: ok ? 0 : 100 }))
  })
  await new Promise((resolve) => hook.listen(0, '127.0.0.1', resolve))
  t.after(() => hook.close())
  opt.hook = 'http://127.0.0.1:' + hook.address().port
  const ref = await submit()
  db.run("UPDATE delivery SET state='sending',lease='old',next=500")
  assert.equal(await deliver(db, opt, 400), false)
  for (let i = 1; i <= 6; i++) await deliver(db, opt, i * 10000000)
  assert.equal(sent.length, 5)
  assert.equal(db.one('SELECT state FROM delivery').state, 'failed')
  assert.ok(sent[0].content.text.includes(ref))
  assert.doesNotMatch(JSON.stringify(sent), /测试成员|离线样本|sample@|纯文本/)
  const admin = await login()
  assert.equal((await admin('inquiries/' + ref + '/retry', {})).statusCode, 200)
  ok = true
  await deliver(db, opt)
  assert.equal(db.one('SELECT state FROM delivery').state, 'sent')
})
test('session expiry, csrf, otp replay, login limit, role visibility, transfer & audit', async (t) => {
  const { db, submit, request, login } = context(t)
  const ref = await submit(),
    p = 'inquiries/' + ref
  assert.equal((await request('/api/admin/me')).statusCode, 401)
  const a = await login(),
    b = await login('B', 'staff'),
    c = await login('C', 'staff')
  const change = { owner: 'B', version: 1, note: '初次', status: '跟进中', due: Date.now() - 500 }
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
  assert.equal((await b(p, { ...change, owner: 'C', version: 2 })).statusCode, 403)
  for (const [version, status] of [
    [2, '已归档'],
    [3, '已联系'],
  ])
    assert.equal((await b(p, { ...change, status, version })).statusCode, 200)
  assert.equal((await a(p, { ...change, owner: 'C', version: 4 })).statusCode, 200)
  assert.equal((await b(p)).statusCode, 404)
  assert.equal((await c(p)).json().history.length, 4)
  assert.doesNotMatch(JSON.stringify(db.all('SELECT * FROM audit')), /离线样本|sample@|纯文本/)
  suspend(db, 'C')
  assert.equal((await c(p)).statusCode, 401)
  db.run("UPDATE sessions SET expires=0 WHERE user='B'")
  assert.equal((await b(p)).statusCode, 401)
  await a('logout', {})
  assert.equal((await a(p)).statusCode, 401)
  assert.equal((await request('/api/admin/login', a.data)).statusCode, 401)
  for (let i = 0; i < 5; i++) await request('/api/admin/login', {})
  assert.equal((await request('/api/admin/login', {})).statusCode, 429)
})
