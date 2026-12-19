import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { Store, day } from '../dist/store.js'
import { seed } from '../dist/media.js'
import { ingest } from '../dist/import.js'
import { deliver } from '../dist/inbox.js'
import { journal, initializeJournal, erase, expire, restore, snapshot } from '../dist/recovery.js'
import { context, message } from './fixture.mjs'

const head = 'record_id,提交时间,姓名,公司,联系方式,留言'
const when = new Date(Date.now() - day).toISOString()
const record = 'a,' + when + ',访客,示例公司,qa@example.invalid,"留言,样本"'
const csv = (...rows) => [head, ...rows].join('\n')
test('import preview, batches, conflicts, timestamps, no notifications, no overwritten notes', async (t) => {
  const { db, login } = context(t)
  const read = (source, commit = false) => ingest(db, 'table', source, commit)
  assert.equal(read(head).total, 0)
  const withSource = head + ',来源\n' + record.replace(/^a/, 'test') + ',线下展会'
  assert.equal(ingest(db, 'other', withSource, true).added, 1)
  assert.equal(db.one('SELECT original_source FROM imports').original_source, '线下展会')
  initializeJournal(db)
  erase(db, db.one('SELECT ref FROM imports').ref)
  const old = 'b,2024-04-01 08:00:00,访客,示例公司,13800000000,文本'
  const rows = csv(
    record,
    record,
    old,
    record.slice(1),
    record.replace('留言', '变化'),
    old.replace('04-01', '02-31'),
  )
  const dry = new Store(db.root, true)
  let before
  try {
    before = ingest(dry, 'table', rows)
    assert.throws(() => ingest(dry, 'table', rows, true))
  } finally {
    dry.close()
  }
  assert.deepEqual([before.added, before.skipped, before.issues.length, before.total], [2, 1, 3, 6])
  assert.equal(db.one('SELECT 1 FROM inquiries'), undefined)
  assert.equal(read(rows, true).added, 2)
  const item = db.one('SELECT * FROM inquiries ORDER BY created LIMIT 1')
  assert.equal(item.created, Date.parse('2024-04-01T00:00:00Z'))
  assert.equal(item.consent, null)
  const a = await login()
  assert.equal(
    (await a('inquiries/' + item.ref, { version: 1, status: '已联系', note: '回访' })).statusCode,
    200,
  )
  const delta = read(csv(record, old, record.replace(/^a/, 'c')), true)
  assert.deepEqual([delta.added, delta.skipped], [1, 2])
  assert.equal(db.one('SELECT note FROM events').note, '回访')
  assert.equal(db.one('SELECT 1 FROM delivery'), undefined)
  initializeJournal(db)
  assert.equal(expire(db, 180).expired, 1)
  assert.equal(db.one('SELECT 1 FROM events'), undefined)
  assert.equal(read(csv(old), true).issues[0].reason, 'erased')
})
test('consistent online snapshot, replay and fail-closed isolated recovery', async (t) => {
  const { dir, db, opt, submit, login } = context(t)
  initializeJournal(db)
  await seed(db, '../web/public', opt, 'fixture')
  const a = await login()
  const ref = await submit()
  await a('inquiries/' + ref, { version: 1, status: '跟进中', note: '回访' })
  ingest(db, 'table', csv(record), true)
  const keep = await submit()
  db.run("UPDATE delivery SET state='failed' WHERE ref=?", keep)
  const root = join(dir, 'copy'),
    target = join(dir, 'isolated')
  const [saved] = await Promise.all([snapshot(db, root), submit()])
  erase(db, ref)
  erase(db, db.one('SELECT ref FROM imports').ref)
  const result = restore(root, target, journal(db), 180)
  assert.deepEqual(result.before, saved.counts)
  assert.equal(result.after.inquiries, saved.counts.inquiries - 2)
  assert.deepEqual([result.after.events, result.after.sessions, result.after.imports], [0, 0, 0])
  assert.ok(result.isolated && existsSync(join(target, 'ISOLATED')))
  const restored = new Store(target)
  try {
    assert.equal(restored.one('SELECT state FROM delivery WHERE ref=?', keep).state, 'failed')
    assert.equal(ingest(restored, 'table', csv(record), true).issues[0].reason, 'erased')
  } finally {
    restored.close()
  }
  const info = JSON.parse(readFileSync(join(root, 'snapshot.json'), 'utf8'))
  const bad = join(root, 'private', info.assets[0].digest)
  const content = readFileSync(bad)
  writeFileSync(bad, 'bad')
  assert.throws(() => restore(root, join(dir, 'bad'), journal(db), 180), /media_/)
  writeFileSync(bad, content)
  info.counts.events++
  writeFileSync(join(root, 'snapshot.json'), JSON.stringify(info))
  assert.throws(() => restore(root, join(dir, 'mismatch'), journal(db), 180), /backup_mismatch/)
  assert.ok(!existsSync(join(dir, 'bad', 'media', 'current')))
})
test('session rotation invalidates previous cookie, filters paginate and mask contacts', async (t) => {
  const { login, request, submit, db } = context(t)
  const a = await login()
  const res = await request(
    '/api/admin/login',
    { ...a.data, code: a.factor.generate({ timestamp: Date.now() + 30000 }) },
    a.headers,
  )
  assert.equal(res.statusCode, 200)
  assert.equal((await a('me')).statusCode, 401)
  assert.equal(db.all('SELECT * FROM sessions').length, 1)
  for (let i = 0; i < 16; i++) await submit({ ...message(), contact: '13800000000' })
  const r = await request(
    '/api/admin/inquiries?source=scene&page=2',
    {},
    { cookie: res.headers['set-cookie'].split(';')[0] },
  )
  assert.equal(r.statusCode, 404)
  const page = await request('/api/admin/inquiries?source=scene&page=2', null, {
    cookie: res.headers['set-cookie'].split(';')[0],
  })
  assert.equal(page.json().rows.length, 1)
  assert.doesNotMatch(page.body, /13800000000|纯文本/)
})
test('real timeout retries a persisted notification without losing receipt', async (t) => {
  const { db, submit, opt } = context(t)
  const hook = createServer(() => {})
  await new Promise((resolve) => hook.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    hook.closeAllConnections()
    hook.close()
  })
  opt.hook = 'http://127.0.0.1:' + hook.address().port
  const ref = await submit()
  await deliver(db, opt)
  const row = db.one('SELECT * FROM delivery WHERE ref=?', ref)
  assert.equal(row.attempt, 1)
  assert.equal(row.state, 'pending')
  assert.ok(db.one('SELECT ref FROM inquiries WHERE ref=?', ref))
})
