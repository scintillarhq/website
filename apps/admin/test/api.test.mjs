import assert from 'node:assert/strict'
import test from 'node:test'
import { createAdminApi, errorMessage, login, previewUrl, restoreMember } from '../src/api.ts'

const member = { name: 'operator', role: 'admin', csrf: 'fixture', canMedia: true, canUpdate: false }

test('staff sign-in requests an IAM redirect and preserves independent permissions', async (t) => {
  const url = 'https://iam.example.org/'
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ url }))
  assert.deepEqual(await login(), { url })
  const [path, request] = fetch.mock.calls[0].arguments
  assert.equal(path, '/api/admin/login')
  assert.equal(request.method, 'POST')
  assert.deepEqual(JSON.parse(request.body), {})
  for (const canMedia of [true, false]) {
    const api = createAdminApi({ ...member, canMedia, canUpdate: !canMedia }, () => {})
    assert.equal(api.canMedia, canMedia)
    assert.equal(api.canUpdate, !canMedia)
  }
})

test('inquiry requests keep the selected view, page and cancellation scope', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ items: [] }))
  const signal = new AbortController().signal
  const api = createAdminApi(member, () => assert.fail('unexpected expiration'))
  await api.list('mine', 2, 'source=home&view=total&page=1', signal)
  const [route, request] = fetch.mock.calls[0].arguments
  assert.equal(route, '/api/admin/inquiries?source=home&view=mine&page=2')
  assert.equal(request.signal, signal)
  assert.equal(request.method, 'GET')
  assert.equal(request.cache, 'no-store')
  assert.equal(request.body, undefined)
  assert.deepEqual(request.headers, {})

  const note = { version: 2, owner: null, status: 'open', note: 'sample', due: null }
  await api.followUp('ref/a', note)
  const [path, write] = fetch.mock.calls[1].arguments
  assert.equal(path, '/api/admin/inquiries/ref%2Fa')
  assert.equal(write.method, 'POST')
  assert.deepEqual(write.headers, {
    'X-CSRF-Token': member.csrf,
    'Content-Type': 'application/json',
  })
  assert.deepEqual(JSON.parse(write.body), note)
  assert.equal(write.signal, undefined)
})

test('media uploads send the original file and publication sends JSON', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ version: 3 }))
  const api = createAdminApi(member, () => assert.fail('unexpected expiration'))
  const file = new File(['sample'], 'example.png', { type: 'image/png' })
  await api.upload('products/cover', file)
  const [path, upload] = fetch.mock.calls[0].arguments
  assert.equal(path, '/api/admin/media?slot=products%2Fcover')
  assert.equal(upload.body, file)
  assert.equal(upload.headers['Content-Type'], file.type)
  assert.equal(upload.headers['X-CSRF-Token'], member.csrf)
  assert.equal(previewUrl('products/cover'), '/api/admin/media/products%2Fcover')

  const publication = { version: 2, rights: 'fixture', confirm: true, revert: 1 }
  assert.deepEqual(await api.publish(publication), { version: 3 })
  const [endpoint, publish] = fetch.mock.calls[1].arguments
  assert.equal(endpoint, '/api/admin/media/publish')
  assert.deepEqual(JSON.parse(publish.body), publication)
  assert.equal(publish.headers['Content-Type'], 'application/json')
})

test('session restoration and expiration stay isolated between clients', async (t) => {
  const expire = t.mock.fn()
  const other = t.mock.fn()
  const api = createAdminApi(member, expire)
  const second = createAdminApi({ ...member, csrf: 'second' }, other)
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: 'missing' }, { status: 401 }),
  )
  assert.equal(await restoreMember(new AbortController().signal), undefined)
  assert.equal(expire.mock.callCount(), 0)
  await assert.rejects(api.library(), (error) => errorMessage(error) === '记录不存在或无法访问')
  assert.equal(expire.mock.callCount(), 1)
  assert.equal(other.mock.callCount(), 0)
  fetch.mock.mockImplementation(async () => Response.json({}))
  await second.logout()
  const [route, request] = fetch.mock.calls.at(-1).arguments
  assert.equal(route, '/api/admin/logout')
  assert.equal(request.headers['X-CSRF-Token'], 'second')
  assert.deepEqual(JSON.parse(request.body), {})
})

test('unexpected response details stay out of user-visible errors', async (t) => {
  const api = createAdminApi(member, () => assert.fail('unexpected expiration'))
  t.mock.method(globalThis, 'fetch', async () => new Response('unexpected', { status: 429 }))
  await assert.rejects(
    api.detail('sample'),
    (error) => errorMessage(error) === '操作过于频繁，请稍后重试',
  )
  assert.equal(errorMessage(new Error('unexpected')), '请求失败，请稍后重试')
})
