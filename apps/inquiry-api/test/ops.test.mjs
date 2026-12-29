import { spawnSync, spawn } from 'node:child_process'
import { join } from 'node:path'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { context } from './fixture.mjs'

test('CLI bootstrap, no local enrollment, real process readiness, restart and isolated guard', async (t) => {
  const { dir, opt } = context(t)
  const root = join(dir, 'cli')
  const env = {
    ...process.env,
    SITE_ORIGIN: 'http://localhost:4175',
    PUBLIC_SITE_ORIGIN: 'http://localhost:4175',
    PUBLIC_INQUIRY_MODE: 'onsite',
    PUBLIC_RELEASE: 'no',
    PUBLIC_IAM_ORIGIN: '',
    PUBLIC_OBJECTSTORE_ORIGIN: '',
    IAM_ISSUER: '',
    IAM_CLIENT_ID: '',
    IAM_CLIENT_SECRET: '',
    IAM_PLATFORM_TENANT_ID: '',
    FFMPEG: opt.ffmpeg,
    FFPROBE: opt.ffprobe,
    DATA_DIR: root,
    PORT: '0',
    PUBLIC_RETENTION_DAYS: '180',
    PUBLIC_NOTICE_VERSION: 'preview',
    FEISHU_HOOK: 'invalid-obsolete-setting',
    FEISHU_SIGNING_KEY: '',
  }
  const run = (...args) => {
    const result = spawnSync(process.execPath, ['dist/ops.js', ...args], {
      input: randomUUID(),
      encoding: 'utf-8',
      windowsHide: true,
      env,
      timeout: 30000,
    })
    assert.equal(result.status, 0, result.stderr)
    assert.doesNotMatch(result.stdout, /otpauth:/)
    return JSON.parse(result.stdout)
  }
  assert.equal(run('seed', '../web/public', 'fixture').version, 1)
  const otp = join(dir, 'new-member')
  for (const command of ['add', 'disable']) {
    const old = spawnSync(process.execPath, ['dist/ops.js', command, 'member', 'staff', otp], {
      env,
      encoding: 'utf8',
    })
    assert.equal(old.status, 1)
    assert.match(old.stderr, /unknown_command/)
  }
  assert.equal(existsSync(otp), false)
  for (let i = 0; i < 2; i++) {
    const server = spawn(process.execPath, ['dist/server.js'], {
      env,
      windowsHide: true,
      timeout: 20000,
    })
    try {
      const url = await Promise.race([
        once(server.stdout, 'data').then(([line]) => line.toString().trim()),
        once(server, 'exit').then(() => {
          throw Error('early exit')
        }),
      ])
      assert.equal((await fetch(url + '/ready')).status, 200)
      const index = await fetch(url + '/.well-known/api-catalog')
      assert.equal(index.status, 200)
      assert.equal(index.headers.get('content-type').split(';')[0], 'application/linkset+json')
      assert.deepEqual((await index.json()).linkset.map((link) => link.anchor), [env.SITE_ORIGIN + '/'])
    } finally {
      if (server.exitCode === null && server.signalCode === null) {
        server.kill()
        await once(server, 'exit')
      }
    }
  }
  const backup = join(dir, 'backup'),
    restore = join(dir, 'restore')
  run('backup', backup)
  assert.equal(run('restore', backup, restore, join(root, 'deletions.ndjson')).isolated, true)
  const isolated = spawnSync(process.execPath, ['dist/server.js'], {
    env: { ...env, DATA_DIR: restore },
    encoding: 'utf-8',
    windowsHide: true,
    timeout: 5000,
  })
  assert.equal(isolated.status, 1)
  assert.match(isolated.stderr, /startup_failed/)
})
