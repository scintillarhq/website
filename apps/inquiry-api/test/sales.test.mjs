import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Store, migrations } from '../dist/store.js'
import { context, message } from './fixture.mjs'
import { alertConfig, setPolicy } from '../dist/alerts.js'
import { dispatch, reconcileAlerts } from '../dist/alert-worker.js'
import {
  initializeJournal,
  eraseEntity,
  expire,
  erase,
  snapshot,
  restore,
  journal,
} from '../dist/recovery.js'
import { seed } from '../dist/media.js'

test('schema 3 requires explicit migration and preserves old records without trusting old names', (t) => {
  const { dir } = context(t)
  for (const broken of [false, true]) {
    const path = join(dir, broken ? 'broken' : 'old')
    mkdirSync(path)
    const db = new DatabaseSync(join(path, 'site.sqlite'))
    db.exec(
      migrations.slice(0, 3).join('') +
        `
 PRAGMA user_version=3;
 INSERT INTO users(name,role,password,secret) VALUES('old','staff','','');
 INSERT INTO inquiries(ref,created,owner) VALUES('keep',123,'old');
 INSERT INTO events(ref,actor,at,note) VALUES('keep','old',125,'old note');
 INSERT INTO delivery(ref,state) VALUES('keep','failed');
 INSERT INTO assets(id,slot) VALUES('old','old');
 `,
    )
    if (broken) db.exec('CREATE TABLE links(a)')
    db.close()
    assert.throws(() => new Store(path), /offline_migration/)
    if (broken) assert.throws(() => new Store(path, false, true))
    else new Store(path, false, true).close()
    const check = new Store(path, true)
    assert.equal(check.preflight().version, broken ? 3 : 4)
    assert.equal(
      check.one("SELECT owner FROM inquiries WHERE ref='keep'").owner,
      broken ? 'old' : null,
    )
    assert.equal(check.one('SELECT state FROM delivery').state, 'failed')
    assert.equal(check.one('SELECT note FROM events').note, 'old note')
    assert.equal(check.one('SELECT id FROM assets').id, 'old')
    if (!broken) {
      assert.equal(
        check.one('SELECT previous_owner FROM events ORDER BY rowid DESC').previous_owner,
        'old',
      )
      assert.equal(check.one('SELECT id FROM alerts'), undefined)
      new Store(path, false, true).close()
    }
    check.close()
  }
})

const contact = {
  contact: message().contact,
  name: message().name,
  source: '本人确认',
  basis: '独立授权',
  version: 1,
}
test('customer links preserve repeated submissions, corrections, contact and privacy boundaries', async (t) => {
  const { db, login, submit, iam } = context(t)
  const a = await login()
  const before = iam.directory.size
  const create = async () => (await a('customers', { name: '示例' })).json().id
  const first = await create(),
    second = await create()
  const path = 'customers/' + first
  const person = (await a(path + '/contacts', contact)).json().id
  assert.ok(person)
  assert.equal((await a(path + '/contacts', contact)).statusCode, 409)
  const refs = [await submit(), await submit()]
  for (const ref of refs) {
    const body = { version: 1, customer: first, customerVersion: 2, contact: person }
    assert.equal((await a('inquiries/' + ref + '/link', body)).statusCode, 200)
    assert.equal((await a('inquiries/' + ref + '/link', body)).statusCode, 409)
  }
  assert.equal((await a(path)).json().inquiries.length, 2)
  assert.equal((await a('customers?search=' + encodeURIComponent('示例'))).json().total, 2)
  const link = 'inquiries/' + refs[0] + '/link'
  assert.equal(
    (await a(link, { version: 2, customer: second, customerVersion: 1, contact: person }))
      .statusCode,
    400,
  )
  assert.equal(
    (await a(link, { version: 2, customer: second, customerVersion: 1 })).statusCode,
    200,
  )
  assert.equal((await a(path)).json().inquiries.length, 1)
  assert.equal((await a(link, { version: 3, customer: null })).statusCode, 200)
  assert.equal((await a('inquiries/' + refs[0])).json().message, message().message)
  assert.equal(iam.directory.size, before)
  const read = iam.register('customer-only', 'admin')
  read.actions = ['website.customer.read']
  const only = await login(read)
  assert.equal('inquiries' in (await only(path)).json(), false)
  assert.notEqual((await only('inquiries')).statusCode, 200)
  const sales = iam.register('inquiry-only', 'admin')
  sales.actions = ['website.inquiry.read']
  const inbox = await login(sales)
  assert.equal('link' in (await inbox('inquiries/' + refs[1])).json(), false)
  assert.equal((await inbox('customers')).statusCode, 403)
  initializeJournal(db)
  eraseEntity(db, 'contact', person)
  assert.equal(db.one('SELECT * FROM links'), undefined)
  assert.equal(db.all('SELECT * FROM inquiries').length, 2)
  expire(db, 1, Date.now() + 86400001)
  assert.equal(db.one('SELECT id FROM customers'), undefined)
  assert.ok(!JSON.stringify(db.all('SELECT * FROM audit')).includes(contact.contact))
})

test('department assignment verifies both sides and active target, with no implicit media or notifications', async (t) => {
  const { iam, login, submit } = context(t)
  const a = await login()
  const boss = iam.register('boss', 'admin')
  boss.scope = 'department'
  boss.actions = ['website.inquiry.read', 'website.inquiry.update', 'website.inquiry.assign']
  const b = await login(boss)
  const user = await login('sales', 'staff')
  const ref = await submit(),
    other = await submit()
  const route = 'inquiries/' + ref
  const assign = {
    owner: user.owner,
    department: user.person.department,
    status: '已联系',
    version: 1,
  }
  assert.equal((await b('inquiries')).json().total, 0)
  assert.equal((await b(route, assign)).statusCode, 404)
  assert.equal((await a(route, { ...assign, department: randomUUID() })).statusCode, 403)
  assert.equal((await a(route, assign)).statusCode, 200)
  assert.equal((await b('inquiries')).json().total, 1)
  assert.equal((await b('inquiries/' + other)).statusCode, 404)
  const next = iam.register('other')
  next.department = randomUUID()
  await login(next)
  assert.equal(
    (await b(route, { ...assign, version: 2, owner: next.owner, department: next.department }))
      .statusCode,
    403,
  )
  assert.equal((await b(route, { ...assign, version: 2, owner: boss.owner })).statusCode, 200)
  assert.equal((await user(route)).statusCode, 404)
  assert.equal((await b('media')).statusCode, 403)
  assert.equal((await b('alerts')).statusCode, 403)
  next.active = false
  assert.equal(
    (await a(route, { ...assign, version: 3, owner: next.owner, department: next.department }))
      .statusCode,
    403,
  )
  const media = iam.register('editor', 'admin')
  media.actions = ['website.media.read']
  const m = await login(media)
  assert.equal(m.member.canRead, false)
  assert.equal(m.member.canMedia, true)
  assert.notEqual((await m('inquiries')).statusCode, 200)
  assert.equal((await m('media/publish', {})).statusCode, 403)
  boss.version++
  assert.equal((await b(route)).statusCode, 401)
})

const phone = '+12025550123'
async function setup(t) {
  const ctx = context(t)
  const { db, login, opt, iam } = ctx
  const a = await login()
  const principal = a.person.subject
  const config = (opt.alerts = { mode: 'simulate', key: randomBytes(32) })
  const save = (version, verify) =>
    a('alerts/recipients', { principal, phone, version, verify, confirmed: true })
  assert.equal((await save(0, false)).statusCode, 200)
  assert.equal((await save(1, true)).statusCode, 200)
  const body = { kind: 'new_inquiry', source: '*', enabled: true, principal, version: 0 }
  assert.equal((await a('alerts/rules', body)).statusCode, 200)
  setPolicy(db, config, 'enable')
  setPolicy(db, config, 'resume')
  const sent = []
  const gateway = {
    mode: 'simulate',
    send: async (data) => {
      sent.push(data)
      return { id: data.id, state: 'accepted' }
    },
    query: async (id) => ({ id, state: 'delivered' }),
  }
  const run = () => dispatch(db, config, iam.config, gateway)
  const query = () => reconcileAlerts(db, config, gateway)
  return { ...ctx, run, query, sent, gateway, a, config, body, save }
}

test('alerts submit once, protect numbers, distinguish receipt and never fall back to a visitor', async (t) => {
  const { db, submit, run, query, sent, a, config, body, save, login } = await setup(t)
  const data = message()
  await Promise.all([submit(data), submit(data)])
  await Promise.all([run(), run()])
  assert.equal(sent.length, 1)
  assert.deepEqual(Object.keys(sent[0]).sort(), ['id', 'phone', 'template'])
  assert.equal(sent[0].phone, phone)
  assert.equal(db.one('SELECT state FROM alerts').state, 'accepted')
  db.run('UPDATE alerts SET next=0')
  await query()
  await query()
  assert.equal(db.one('SELECT state FROM alerts').state, 'delivered')
  assert.equal((await (await login('staff', 'staff'))('alerts')).statusCode, 403)
  for (const txt of [
    JSON.stringify(db.all('SELECT * FROM recipients')),
    JSON.stringify(db.all('SELECT * FROM audit')),
    (await a('alerts')).body,
  ]) {
    assert.ok(!txt.includes(phone) && !txt.includes(data.contact) && !txt.includes(data.name))
  }
  await submit()
  await save(2, false)
  await run()
  assert.equal(sent.length, 1)
  await save(3, true)
  await a('alerts/rules', body)
  await submit()
  await run()
  assert.equal(sent.length, 1)
  setPolicy(db, config, 'off')
  await submit()
  setPolicy(db, config, 'enable')
  setPolicy(db, config, 'resume')
  await run()
  assert.equal(sent.length, 1)
})
test('unavailable authority, ambiguous transport, interruption and retries stay bounded', async (t) => {
  const { db, run, submit, gateway, iam, config, sent } = await setup(t)
  const status = () => db.one('SELECT state FROM alerts ORDER BY rowid DESC').state
  await submit()
  iam.offline = true
  await run()
  iam.offline = false
  assert.equal(status(), 'paused')
  setPolicy(db, config, 'pause')
  await submit()
  await run()
  assert.equal(sent.length, 0)
  setPolicy(db, config, 'resume')
  gateway.send = async (data) => ({ id: data.id, state: 'not_accepted' })
  for (let i = 0; i < 4; i++) {
    db.run('UPDATE alerts SET next=0')
    await run()
  }
  assert.equal(status(), 'failed')
  assert.equal(db.all('SELECT id FROM alert_attempts').length, 3)
  gateway.send = async () => {
    throw Error('transport')
  }
  await submit()
  await run()
  await run()
  assert.equal(status(), 'unknown')
  await submit()
  db.run("UPDATE alerts SET state='sending',lease=1 WHERE state='pending'")
  await run()
  assert.equal(status(), 'unknown')
  assert.throws(() => alertConfig({ ALERT_MODE: 'live' }, 'http://localhost:4175'))
  writeFileSync(join(db.root, 'ISOLATED'), '')
  await assert.rejects(run())
})
test('expired followups are cancelled on reassignment, archival, and erasure', async (t) => {
  const { db, run, submit, sent, a, login } = await setup(t)
  const ref = await submit()
  await a('alerts/rules', { kind: 'follow_up', enabled: true, source: '*', version: 0 })
  const update = {
    version: 1,
    owner: a.owner,
    department: a.person.department,
    status: '跟进中',
    due: Date.now() - 100,
  }
  assert.equal((await a('inquiries/' + ref, update)).statusCode, 200)
  await run()
  assert.equal(sent.length, 1)
  const b = await login('next', 'staff')
  await a('inquiries/' + ref, { ...update, version: 2, owner: b.owner })
  await run()
  assert.equal(sent.length, 1)
  await a('inquiries/' + ref, { ...update, version: 3, status: '已归档' })
  await run()
  assert.equal(sent.length, 1)
  initializeJournal(db)
  erase(db, ref)
  assert.equal(db.one('SELECT * FROM alerts'), undefined)
})
test('sales backup, contact deletion replay and notifications recover in isolation', async (t) => {
  const { db, submit, dir, opt, a } = await setup(t)
  await seed(db, '../web/public', opt, 'fixture')
  initializeJournal(db)
  const customer = (await a('customers', { name: 'test' })).json().id
  const person = (await a('customers/' + customer + '/contacts', contact)).json().id
  await submit()
  const saved = join(dir, 'saved'),
    dest = join(dir, 'restored')
  await snapshot(db, saved)
  eraseEntity(db, 'contact', person)
  const output = restore(saved, dest, journal(db), opt.days)
  assert.equal(output.before.contacts, 1)
  assert.equal(output.after.contacts, 0)
  const reader = new Store(dest, true)
  assert.equal(reader.one('SELECT mode FROM alert_policy').mode, 'off')
  assert.equal(reader.one('SELECT state FROM alerts').state, 'cancelled')
  assert.equal(reader.one('SELECT verified FROM recipients').verified, null)
  reader.close()
})
test('multiple channels remain independent during staged cutover and read-only rollback', async (t) => {
  const { run, query, db, submit, request, sent, opt, config, a } = await setup(t)
  const input = { ...message(), topic: '数据管理平台', source: 'data-management' }
  setPolicy(db, config, 'pause')
  const ref = await submit(input)
  assert.equal(await submit(input), ref)
  assert.equal((await a('inquiries/' + ref)).json().topic, input.topic)
  assert.equal((await a('inquiries/' + ref)).json().source, input.source)
  assert.equal(db.one('SELECT state FROM alerts').state, 'paused')
  await run()
  assert.equal(sent.length, 0)
  setPolicy(db, config, 'resume')
  await run()
  assert.equal(sent.length, 1)
  db.run('UPDATE alerts SET next=0')
  await query()
  assert.equal(db.one('SELECT state FROM alerts').state, 'delivered')
  assert.equal((await a('inquiries/' + ref + '/retry', {})).statusCode, 409)
  setPolicy(db, config, 'off')
  opt.paused = true
  assert.equal((await request('/api/inquiries', message())).statusCode, 503)
  assert.equal(db.one('SELECT count(*) n FROM inquiries').n, 1)
  assert.equal(db.one('SELECT count(*) n FROM delivery').n, 0)
  assert.equal((await a('inquiries/' + ref)).json().ref, ref)
})
test('authority revocation, quota exhaustion and reordered receipts fail closed', async (t) => {
  const { run, query, db, submit, gateway, sent, a } = await setup(t)
  const status = () => db.one('SELECT state FROM alerts ORDER BY rowid DESC').state
  await submit()
  a.person.active = false
  await run()
  a.person.active = true
  assert.equal(sent.length, 0)
  assert.equal(status(), 'paused')
  await submit()
  await run()
  db.run('UPDATE alerts SET next=0')
  for (const receipt of [
    (id) => ({ id: randomUUID(), state: 'delivered' }),
    (id) => ({ id, state: 'not_accepted' }),
  ]) {
    gateway.query = async (id) => receipt(id)
    await query()
    assert.equal(status(), 'accepted')
  }
  gateway.query = async (id) => ({ id, state: 'delivered' })
  await query()
  assert.equal(status(), 'delivered')
  const first = db.one('SELECT id FROM alerts WHERE state=?', 'delivered').id
  for (let i = 0; i < 19; i++)
    db.run(
      "INSERT INTO alert_attempts VALUES(?,?,?,?,'accepted','simulate')",
      randomUUID(),
      first,
      a.person.subject,
      Date.now(),
    )
  await submit()
  await run()
  assert.equal(sent.length, 1)
  assert.equal(db.one('SELECT reason FROM alerts ORDER BY rowid DESC').reason, 'quota')
})
test('assignment without update preserves the inquiry and verifies an unseen employee ID', async (t) => {
  const { submit, login, iam, db } = context(t)
  const manager = iam.register('coordinator')
  manager.actions = ['website.inquiry.read', 'website.inquiry.assign']
  manager.scope = 'all'
  const a = await login(manager),
    target = iam.register('first')
  const ref = await submit()
  const data = { owner: target.subject, department: target.department, version: 1 }
  assert.equal((await a('inquiries/' + ref, { ...data, status: '已归档' })).statusCode, 403)
  assert.equal(db.one('SELECT owner FROM inquiries WHERE ref=?', ref).owner, null)
  assert.equal((await a('inquiries/' + ref, data)).statusCode, 200)
  const person = await login(target)
  assert.equal((await person('inquiries/' + ref)).json().status, '待处理')
})
test('legacy configuration stays inert across rehearsal, alert access and recovery boundaries', async (t) => {
  const { request, db, login, submit, opt } = context(t)
  const env = {
    PUBLIC_FEISHU_CONTACT_FORM_URL: 'https://forms.example.invalid/unused',
    FEISHU_HOOK: 'unused',
    FEISHU_SIGNING_KEY: 'unused',
  }
  const config = alertConfig(env, 'http://localhost:4175')
  assert.equal(config.mode, 'off')
  opt.alerts = config
  const ref = await submit()
  const user = await login()
  db.run("INSERT INTO delivery(ref,state,next) VALUES(?,'failed',1)", ref)
  assert.equal((await user('inquiries/' + ref + '/retry', {})).statusCode, 409)
  assert.equal(db.one('SELECT state FROM delivery').state, 'failed')
  assert.equal(db.one('SELECT id FROM alerts'), undefined)
  const live = {
    ALERT_MODE: 'live',
    ALERT_NUMBER_KEY: randomBytes(32).toString('base64'),
    ALERT_GATEWAY_SOCKET: '/tmp/not-connected',
    ALERT_ENVIRONMENT: 'production',
    PUBLIC_RELEASE: 'yes',
    PUBLIC_APPROVED: 'yes',
    ALERT_APPROVED: 'yes',
    PUBLIC_NOTICE_VERSION: 'ok',
  }
  for (const patch of [
    { ALERT_MODE: 'simulate' },
    { ALERT_APPROVED: '' },
    { ALERT_ENVIRONMENT: 'stage' },
    { ALERT_GATEWAY_SOCKET: '' },
    { PUBLIC_RELEASE: 'no' },
    { PUBLIC_NOTICE_VERSION: 'preview' },
  ])
    assert.throws(() => alertConfig({ ...live, ...patch }, 'https://site.test'))
  assert.throws(() => alertConfig(live, 'http://localhost:4175'))
  assert.throws(() => alertConfig({ ...live, SITE_AUDIENCE: 'visitor' }, 'https://site.test'))
  const capture = alertConfig(
    { ...live, SITE_AUDIENCE: 'visitor', ALERT_NUMBER_KEY: '', ALERT_GATEWAY_SOCKET: '' },
    'https://site.test',
  )
  assert.equal(capture.key, undefined)
  assert.ok(!capture.socket)
  assert.equal((await request('/api/admin/alerts')).statusCode, 401)
})
