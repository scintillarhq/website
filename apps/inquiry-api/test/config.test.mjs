import test from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { config, dataRoot } from '../dist/config.js'

test('server and CLI share local defaults and require explicit production settings', () => {
  assert.equal(dataRoot({}), resolve('state'))
  assert.equal(config({}).origin, 'http://localhost:4175')
  const env = {
    SITE_ORIGIN: 'https://site.test',
    PUBLIC_SITE_ORIGIN: 'https://site.test',
    PUBLIC_INQUIRY_MODE: 'onsite',
    PUBLIC_RELEASE: 'yes',
    PUBLIC_APPROVED: 'yes',
    PUBLIC_RETENTION_DAYS: '30',
    PUBLIC_NOTICE_VERSION: 'approved',
    DATA_DIR: resolve('isolated'),
    INQUIRY_WRITES: 'off',
  }
  assert.equal(config(env).paused, true)
  assert.equal(config(env).days, 30)
  assert.equal(dataRoot(env), env.DATA_DIR)
  for (const patch of [
    { SITE_ORIGIN: 'http://site.test' },
    { SITE_ORIGIN: 'https://site.test/path' },
    { DATA_DIR: 'relative' },
    { PUBLIC_APPROVED: 'no' },
    { PUBLIC_INQUIRY_MODE: undefined },
    { PUBLIC_SITE_ORIGIN: undefined },
    { PUBLIC_RELEASE: 'no' },
    { PUBLIC_NOTICE_VERSION: 'preview' },
    { PUBLIC_RETENTION_DAYS: undefined },
    { PUBLIC_RETENTION_DAYS: '1.5' },
    { INQUIRY_WRITES: 'invalid' },
  ]) {
    assert.throws(() => config({ ...env, ...patch }))
  }
})

test('customer site and admin application have separate exact origins', async (t) => {
  const { context, message } = await import('./fixture.mjs')
  const { application } = await import('../dist/app.js')
  const { db, opt } = context(t)
  const common = {
    PUBLIC_SITE_ORIGIN: 'https://site.test',
    PUBLIC_RELEASE: 'yes',
    PUBLIC_APPROVED: 'yes',
    PUBLIC_NOTICE_VERSION: 'approved',
    PUBLIC_RETENTION_DAYS: '30',
    PUBLIC_INQUIRY_MODE: 'onsite',
    DATA_DIR: resolve('isolated'),
  }
  const visitor = config({
    ...common,
    SITE_ORIGIN: common.PUBLIC_SITE_ORIGIN,
    SITE_AUDIENCE: 'visitor',
  })
  const staff = config({ ...common, SITE_ORIGIN: 'https://admin.test', SITE_AUDIENCE: 'admin' })
  const front = application(db, visitor)
  const back = application(db, { ...staff, iam: opt.iam })
  t.after(async () => {
    await front.close()
    await back.close()
  })
  const post = (app, url, origin, payload = {}) =>
    app.inject({ method: 'POST', headers: { origin }, url, payload })
  const inquiry = '/api/inquiries',
    login = '/api/admin/login'
  const data = { ...message(), version: 'approved' }
  assert.equal((await post(front, login, visitor.origin)).statusCode, 404)
  assert.equal((await post(front, inquiry, visitor.origin, data)).statusCode, 200)
  assert.equal((await post(front, inquiry, staff.origin, data)).statusCode, 403)
  assert.equal((await post(back, inquiry, staff.origin, data)).statusCode, 404)
  assert.equal((await post(back, login, visitor.origin)).statusCode, 403)
  assert.equal((await post(back, login, staff.origin)).statusCode, 200)
  assert.equal((await back.inject('/openapi.json')).statusCode, 404)
  assert.throws(() =>
    config({ ...common, SITE_ORIGIN: 'https://admin.test', SITE_AUDIENCE: 'visitor' }),
  )
  assert.throws(() =>
    config({ ...common, SITE_ORIGIN: common.PUBLIC_SITE_ORIGIN, SITE_AUDIENCE: 'admin' }),
  )
})
