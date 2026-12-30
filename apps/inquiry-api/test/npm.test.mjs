import assert from 'node:assert/strict'
import { test } from 'node:test'
import { npmEnvironment } from '../scripts/npm.mjs'

test('nested Windows builds keep tools but do not inherit repeated project bins', () => {
  const app = 'D:\\Test Project\\apps\\admin'
  const tools = ['C:\\runtime', 'D:\\elsewhere\\node_modules\\.bin', 'C:\\other tools']
  const prefix = [
    app + '\\node_modules\\.bin',
    'D:/test project/apps/node_modules/.bin',
    'D:\\Test Project\\node_modules\\.bin',
    'D:\\node_modules\\.bin',
  ]
  const path = [...prefix, ...prefix, ...tools].join(';')
  const env = Object.freeze({ Path: path, PUBLIC_RELEASE: 'no' })
  const result = npmEnvironment(app, env, 'win32')
  assert.deepEqual(result, { Path: tools.join(';'), PUBLIC_RELEASE: 'no' })
  assert.deepEqual(npmEnvironment(app, result, 'win32'), result)
  assert.equal(env.Path, path)
})

test('build environments preserve the original variable name and platform semantics', () => {
  const app = 'C:\\repo'
  const env = { PATH: 'C:\\repo\\node_modules\\.bin;C:\\node' }
  assert.deepEqual(npmEnvironment(app, env, 'win32'), { PATH: 'C:\\node' })
  assert.deepEqual(npmEnvironment(app, {}, 'win32'), {})
  const unix = { PATH: '/src/node_modules/.bin:/usr/bin' }
  assert.equal(npmEnvironment('/src', unix, 'linux'), unix)
})
