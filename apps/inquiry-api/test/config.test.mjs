import test from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { config, dataRoot } from '../dist/config.js'

test('server and CLI share local defaults and require explicit production settings', () => {
  assert.equal(dataRoot({}), resolve('state'))
  assert.equal(config({}).origin, 'http://localhost:4175')
  const env = {
    SITE_ORIGIN: 'https://site.test',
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
    { PUBLIC_NOTICE_VERSION: 'preview' },
    { PUBLIC_RETENTION_DAYS: undefined },
    { PUBLIC_RETENTION_DAYS: '1.5' },
    { INQUIRY_WRITES: 'invalid' },
  ]) {
    assert.throws(() => config({ ...env, ...patch }))
  }
})
