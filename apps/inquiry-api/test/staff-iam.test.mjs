import { strict as assert } from 'node:assert'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { context, message } from './fixture.mjs'
import { config } from '../dist/config.js'

test('staff login uses a one-use browser binding and PKCE, never local credentials', async (t) => {
  const { request, login, iam, db, opt } = context(t)
  const path = '/api/admin/login'
  db.run("INSERT INTO users(name,role,password,secret) VALUES('legacy','admin','old','old')")
  db.run("INSERT INTO sessions VALUES('old','legacy','csrf',?)", Date.now() + 60000)
  assert.equal(
    (await request(path, { name: 'legacy', password: 'old', code: '000000' })).statusCode,
    400,
  )
  assert.equal(
    (await request('/api/admin/me', null, { cookie: '__Host-staff=old' })).statusCode,
    401,
  )
  const r = await request(path, {})
  const url = new URL(iam.redirect(r.json().url, iam.register('employee')))
  assert.equal(r.cookies[0].httpOnly, true)
  assert.equal(r.cookies[0].secure, true)
  const full = url.pathname + url.search
  assert.equal((await request(full)).statusCode, 401)
  assert.equal(
    (
      await request(full + '&state=duplicate', null, {
        cookie: r.headers['set-cookie'].split(';')[0],
      })
    ).statusCode,
    401,
  )
  assert.equal(
    (await request(full, null, { cookie: r.headers['set-cookie'].split(';')[0] })).statusCode,
    401,
  )
  const staff = await login()
  assert.equal(staff.fresh.secure, true)
  assert.equal(staff.fresh.httpOnly, true)
  assert.ok(!staff.headers.cookie.includes([...iam.sessions.keys()][0]))
  assert.equal((await request(staff.path, null, { cookie: staff.cookie })).statusCode, 401)
  assert.equal((await staff('logout', {})).statusCode, 200)
  assert.equal(iam.sessions.size, 0)
  opt.iam = undefined
  assert.equal((await request(path, {})).statusCode, 503)
  assert.equal((await request('/api/inquiries', message())).statusCode, 200)
})

test('configuration requires a complete trusted issuer and platform tenant', () => {
  const tenant = randomUUID()
  const env = {
    IAM_ISSUER: 'http://127.0.0.1:8091',
    IAM_CLIENT_ID: 'site',
    IAM_CLIENT_SECRET: randomUUID(),
    IAM_PLATFORM_TENANT_ID: tenant,
  }
  assert.equal(config(env).iam.tenant, tenant)
  for (const patch of [
    { IAM_ISSUER: 'https://x.invalid/path' },
    { IAM_ISSUER: 'http://x.invalid' },
    { IAM_CLIENT_SECRET: '' },
    { IAM_PLATFORM_TENANT_ID: 'bad' },
  ]) {
    assert.throws(() => config({ ...env, ...patch }))
  }
})

test('rejects duplicate, mixed, wrong-channel and forged credentials before serving business data', async (t) => {
  const { login, iam, request, submit } = context(t)
  const ref = await submit()
  const a = await login()
  const { cookie } = a.headers
  for (const headers of [
    { authorization: 'Bearer unrelated' },
    { authorization: ['Bearer one', 'Bearer two'] },
    { 'x-iam-credential': 'unrelated' },
    { 'x-api-key': 'unrelated' },
    { 'x-access-key': 'unrelated' },
    { 'x-secret-key': 'unrelated' },
    { cookie: cookie + '; ' + cookie },
    { cookie: cookie + '; staff-local=legacy' },
    { cookie: cookie + '; access_token=other' },
  ])
    assert.equal((await a('me', null, headers)).statusCode, 401)
  assert.equal((await a('me', null, { cookie: 'other-app=other; ' + cookie })).statusCode, 200)
  assert.equal((await a('inquiries?access_token=other')).statusCode, 401)
  assert.equal((await a('inquiries/' + ref, { access_token: 'other' })).statusCode, 401)
  assert.equal((await a('logout', {}, { origin: 'https://other.invalid' })).statusCode, 403)
  assert.equal((await a('logout', {}, { 'x-csrf-token': ['one', 'two'] })).statusCode, 403)
  assert.equal(
    (await request('/api/admin/inquiries', null, { authorization: 'Bearer unrelated' })).statusCode,
    401,
  )
  assert.equal((await a('me')).statusCode, 200)
  assert.equal(iam.sessions.size, 1)
})

test('live IAM checks bind employee, scope, app, tenant, action and concrete resource on each request', async (t) => {
  const { login, iam, submit, db, request } = context(t)
  const ref = await submit()
  const user = await login()
  const route = 'inquiries/' + ref
  assert.equal((await user(route)).statusCode, 200)
  assert.deepEqual(iam.calls.at(-1).resource, { type: 'inquiry', id: 'inquiry-' + ref })
  for (const decision of [
    { principal_type: 'external' },
    { principal_type: 'service' },
    { principal_id: randomUUID() },
    { tenant_id: randomUUID() },
    { home_tenant_id: randomUUID() },
    { scope: 'another' },
    { application: 'objectstore' },
    { grant_id: '' },
    { results: [] },
    { allowed: false },
  ]) {
    iam.decision = decision
    const response = await user(route)
    assert.ok([403, 503].includes(response.statusCode))
    assert.doesNotMatch(response.body, /sample@/)
  }
  iam.decision = {}
  user.person.actions = ['website.inquiry.read', 'website.inquiry.assign', 'website.media.read']
  assert.equal((await user(route, { status: '已联系', version: 1 })).statusCode, 403)
  assert.equal((await user('media/publish', {})).statusCode, 403)
  assert.equal((await user('media?slot=images%2Foptics.webp', {})).statusCode, 403)
  assert.equal(db.one('SELECT version FROM inquiries WHERE ref=?', ref).version, 1)
  iam.offline = true
  for (const path of [route, 'inquiries', 'media', 'me'])
    assert.equal((await user(path)).statusCode, 503)
  assert.equal((await user('logout', {})).statusCode, 503)
  assert.equal((await request('/api/inquiries', message())).statusCode, 200)
  iam.offline = false
  user.person.active = false
  assert.equal((await user(route)).statusCode, 401)
})

test('exchange rejects identities outside the platform or a scoped grant', async (t) => {
  const { login, iam } = context(t)
  for (const token of [
    { principal_type: 'external' },
    { principal_type: 'service' },
    { scope: 'one' },
    { tenant_id: randomUUID() },
    { audience: 'other' },
  ]) {
    iam.tokens = token
    await assert.rejects(login(), /unauthorized/)
  }
})
