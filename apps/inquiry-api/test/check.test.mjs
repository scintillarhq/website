import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from '../scripts/check.mjs'
import { context, message } from './fixture.mjs'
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
  assert.throws(() => inspect('index.html', Buffer.from('https://forms.example.invalid/unused'), true))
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
