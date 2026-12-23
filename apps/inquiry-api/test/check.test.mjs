import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { inspect, verifyOutput } from '../scripts/check.mjs'
import { context, message } from './fixture.mjs'

test('release refuses stale, incomplete or nested builds', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'scint-build-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const expected = ['app.js', 'server.js']
  writeFileSync(join(directory, 'app.js'), '')
  assert.throws(() => verifyOutput(directory, expected), /incomplete build/)
  writeFileSync(join(directory, 'server.js'), '')
  assert.doesNotThrow(() => verifyOutput(directory, expected))
  writeFileSync(join(directory, 'retired.js'), '')
  assert.throws(() => verifyOutput(directory, expected), /unexpected build/)
  mkdirSync(join(directory, 'nested'))
  assert.throws(
    () => verifyOutput(directory, [...expected, 'retired.js', 'nested']),
    /unexpected build/,
  )
})

test('artifact scan rejects private material and recognizes the public mailbox', () => {
  for (const file of [
    'apps/web/public/videos/raw.mp4',
    'state/site.sqlite',
    'uploads/draft',
    'apps/admin/.env',
  ]) {
    assert.throws(() => inspect(file, Buffer.from('test')))
  }
  assert.throws(() => inspect('output', Buffer.from(message().contact), true))
  assert.throws(() => inspect('output', Buffer.from('FEISHU_' + 'SIGNING_KEY=' + 'x'.repeat(32))))
  assert.throws(() =>
    inspect('index.html', Buffer.from('https://forms.example.invalid/unused'), true),
  )
  assert.throws(() => inspect('privacy.html', Buffer.from('飞书'), true))
  assert.doesNotThrow(() => inspect('index.html', Buffer.from('sales@scintillar.cn'), true))
})
test('rollback switch refuses new writes and preserves prior inquiries', async (t) => {
  const { opt, submit, request, db } = context(t)
  const ref = await submit()
  opt.paused = true
  assert.equal((await request('/api/inquiries', message())).statusCode, 503)
  assert.equal(db.one('SELECT 1 FROM delivery'), undefined)
  assert.deepEqual(
    db.all('SELECT ref FROM inquiries').map((row) => row.ref),
    [ref],
  )
})
