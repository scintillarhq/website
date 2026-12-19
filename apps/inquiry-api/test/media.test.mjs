import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import sharp from 'sharp'
import { context } from './fixture.mjs'
import { seed } from '../dist/media.js'
import { activate, active, library, publish, reconcile } from '../dist/library.js'
import { files } from '../dist/slots.js'
import { preview } from '../dist/server.js'

function upload(call, slot, bytes, mime = 'image/webp', end = true) {
  return call('media?slot=' + encodeURIComponent(slot), bytes, {
    'content-type': mime,
    'content-length': String(bytes.length + (end ? 0 : 10)),
  })
}
test('private drafts, publishing, conflict, pair, rollback, recovery, read-only public ranges', async (t) => {
  const { app, db, opt, dir, login, submit } = context(t)
  preview(app, db)
  await assert.rejects(seed(db, dir, opt, 'test'))
  await seed(db, '../web/public', opt, 'approved fixtures')
  const a = await login(),
    b = await login('B', 'staff')
  const ref = await submit()
  const [poster, film, pic] = files
  const original = await app.inject('/media/' + pic)
  assert.equal(original.statusCode, 200)
  const image = readFileSync('../web/public/images/assembly.webp')
  const r = await upload(a, pic, image)
  assert.equal(r.statusCode, 200, r.body)
  const id = r.json().id
  assert.equal((await b('media/' + id)).statusCode, 403)
  assert.equal((await a('media/' + id)).statusCode, 200)
  assert.equal((await b('media')).statusCode, 403)
  assert.equal((await app.inject('/media/private/' + id)).statusCode, 404)
  assert.deepEqual((await app.inject('/media/' + pic)).rawPayload, original.rawPayload)
  const release = { confirm: true, rights: 'allowed', version: 1, changes: { [pic]: id } }
  assert.equal((await app.inject('/api/admin/media/' + id)).statusCode, 401)
  assert.equal((await upload(b, pic, image)).statusCode, 403)
  assert.equal((await b('media/publish', release)).statusCode, 403)
  assert.equal((await a('media/publish', { ...release, rights: '' })).statusCode, 400)
  assert.equal((await a('media/publish', { ...release, confirm: false })).statusCode, 409)
  assert.equal((await a('media/publish', release)).statusCode, 200)
  assert.equal((await a('media/publish', release)).statusCode, 409)
  assert.notDeepEqual((await app.inject('/media/' + pic)).rawPayload, original.rawPayload)
  assert.equal(await seed(db, '../web/public', opt, 'test'), 2)
  const [vid, concurrent] = await Promise.all([
    upload(a, film, readFileSync('../web/public/' + film), 'video/mp4'),
    submit(),
  ])
  assert.ok(concurrent)
  assert.equal(vid.statusCode, 200, vid.body)
  const pair = { ...release, version: 2, changes: { [film]: vid.json().id } }
  assert.equal((await a('media/publish', pair)).statusCode, 400)
  pair.changes[poster] = (await upload(a, poster, image)).json().id
  assert.equal((await a('media/publish', pair)).statusCode, 200)
  assert.equal(
    (await app.inject({ url: '/media/' + film, headers: { range: 'bytes=0-1023' } })).statusCode,
    206,
  )
  const back = { ...release, version: 3, revert: 1 }
  assert.equal((await b('media/publish', back)).statusCode, 403)
  assert.throws(() =>
    publish(db, 'A', back, () => {
      throw Error('before switch')
    }),
  )
  assert.equal(active(db), 3)
  assert.throws(() =>
    publish(db, 'A', back, (s, id) => {
      activate(s, id)
      throw Error('crash')
    }),
  )
  reconcile(db)
  assert.equal(library(db, opt).manifest[pic], library(db, opt).history.at(-1).manifest[pic])
  assert.deepEqual((await app.inject('/media/' + pic)).rawPayload, original.rawPayload)
  assert.equal((await a('inquiries/' + ref)).statusCode, 200)
})
test('invalid content, limits, interruption and disk reservation', async (t) => {
  const { db, opt, login, submit } = context(t)
  const a = await login(),
    slot = files[2],
    tiny = Buffer.from('bad')
  const huge = await sharp({ create: { width: 5200, height: 5200, channels: 3, background: 'red' } })
    .png()
    .toBuffer()
  for (const [file, bytes, mime, end] of [
    [slot, tiny],
    [slot, huge, 'image/png'],
    ['../x', tiny],
    [slot, tiny, 'image/webp', false],
    [slot, Buffer.alloc(11 * 1024 * 1024)],
    [files[1], tiny, 'video/mp4'],
  ]) {
    const res = await upload(a, file, bytes, mime, end)
    assert.ok(res.statusCode >= 400, res.body)
  }
  opt.reserve = Number.MAX_SAFE_INTEGER
  assert.equal((await upload(a, slot, tiny)).statusCode, 507)
  assert.equal(db.all('SELECT * FROM assets').length, 0)
  assert.equal(readdirSync(join(db.root, 'media/work')).length, 0)
  assert.ok(await submit())
})
