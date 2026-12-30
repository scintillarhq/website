import test from 'node:test'
import assert from 'node:assert/strict'
import { channel } from 'node:diagnostics_channel'
import { application } from '../dist/app.js'
import { config } from '../dist/config.js'
import { discovery } from '../dist/discovery.js'
import { preview } from '../dist/preview.js'
import { actions, files } from '../dist/slots.js'
import { inspect } from '../scripts/check.mjs'
import { context, message } from './fixture.mjs'

test('login and discovery share canonical IAM origins and release rules', () => {
  const options = { origin: 'https://site.example.org', notice: 'preview' }
  for (const publicIAM of [
    'http://127.1',
    'http://2130706433',
    'http://sub.localhost',
    'https://iam.example.org:',
    'https://iam.example.org:0',
    'https://iam.example.org/./',
  ]) {
    assert.throws(() => discovery({ ...options, publicIAM }), {
      message: 'Invalid PUBLIC_IAM_ORIGIN',
    })
  }
  for (const publicIAM of ['http://localhost:8090', 'https://127.0.0.1', 'https://[::1]']) {
    assert.throws(() => discovery({ ...options, publicIAM, release: true }), {
      message: 'Invalid PUBLIC_IAM_ORIGIN',
    })
  }
  const docs = discovery({ ...options, publicIAM: 'https://IAM.example.org:443/' })
  assert.ok(docs.some(({ body }) => body.includes('https://iam.example.org/')))
  assert.ok(!docs.some(({ body }) => body.includes(':443')))
})

const documents = {
  '/llms.txt': 'text/plain',
  '/openapi.json': 'application/json',
  '/.well-known/api-catalog': 'application/linkset+json',
}
const admin = [
  'GET /api/admin/me',
  'POST /api/admin/logout',
  'GET /api/admin/inquiries',
  'GET /api/admin/inquiries/:ref',
  'POST /api/admin/inquiries/:ref',
  'POST /api/admin/inquiries/:ref/retry',
  'POST /api/admin/inquiries/:ref/link',
  'GET /api/admin/customers',
  'POST /api/admin/customers',
  'GET /api/admin/customers/:id',
  'POST /api/admin/customers/:id',
  'POST /api/admin/customers/:id/contacts',
  'GET /api/admin/alerts',
  'POST /api/admin/alerts/recipients',
  'POST /api/admin/alerts/rules',
  'GET /api/admin/media',
  'GET /api/admin/media/:id',
  'POST /api/admin/media',
  'POST /api/admin/media/publish',
]
const staticRoutes = [
  '/*',
  '/admin/',
  '/admin/main.js',
  '/admin/main.css',
  ...files.map((file) => '/media/' + file),
]
const inquiry = '/api/inquiries'

// Observe the actual Fastify registrations, including plugins and automatic HEAD routes.
async function inventory(t, db, opt) {
  const routes = []
  const init = channel('fastify.initialization')
  const observe = ({ fastify }) =>
    fastify.addHook('onRoute', ({ method, url }) => {
      for (const verb of [method].flat()) routes.push(verb + ' ' + url)
    })
  init.subscribe(observe)
  let app
  try {
    app = application(db, opt)
  } finally {
    init.unsubscribe(observe)
  }
  t.after(() => app.close())
  preview(app, db, opt.onsite ? 'release/site' : 'release/legacy')
  await app.ready()
  const publicRoutes = Object.keys(documents).map((path) => 'GET ' + path)
  if (opt.onsite) publicRoutes.push('POST ' + inquiry)
  const expected = [
    ...publicRoutes,
    ...admin,
    'POST /api/admin/login',
    'GET /api/admin/callback',
    'GET /ready',
    ...staticRoutes.map((path) => 'GET ' + path),
  ]
  const head = expected
    .filter((s) => s.startsWith('GET ') && s !== 'GET /api/admin/callback')
    .map((s) => s.replace('GET ', 'HEAD '))
  assert.deepEqual(routes.sort(), [...expected, ...head].sort())
  for (const route of admin) {
    const [method, url] = route.split(' ')
    const res = await app.inject({ method, url, headers: { origin: opt.origin } })
    assert.equal(res.statusCode, 401, route)
  }
  return { app, publicRoutes }
}

function checkContent(path, body) {
  inspect(path, Buffer.from(body), true)
  const sensitive =
    /\/(?:api\/admin|admin|ready|internal|ops|customers|alerts|notification-recipient|assignee-access|workspace-access)\b|__Host-|private[_-]?key|client[_-]?secret|access[_-]?token|web[_-]?session|Bearer\s+[\w.+/-]{10,}|https?:\/\/[^/\s]+@/i
  assert.ok(!sensitive.test(body), 'Sensitive content in ' + path)
}
function checkReferences(value, api) {
  if (!value || typeof value !== 'object') return
  if ('$ref' in value) {
    assert.match(value.$ref, /^#\//)
    let target = api
    for (const segment of value.$ref.slice(2).split('/')) {
      const key = segment.replaceAll('~1', '/').replaceAll('~0', '~')
      assert(Object.hasOwn(target, key), 'Unresolved OpenAPI reference')
      target = target[key]
    }
  }
  for (const item of Object.values(value)) checkReferences(item, api)
}

for (const onsite of [true, false])
  test(
    'public discovery matches ' + (onsite ? 'onsite' : 'legacy') + ' routes and access',
    async (t) => {
      const { db, opt } = context(t)
      const origins = [opt.origin]
      if (onsite) origins.push('https://accounts.example.org', 'https://storage.example.org')
      const { app, publicRoutes } = await inventory(t, db, {
        ...opt,
        onsite,
        publicIAM: origins[1],
        objectStore: origins[2],
      })
      const content = {}
      for (const [path, mime] of Object.entries(documents)) {
        const res = await app.inject({
          url: path,
          headers: { host: 'untrusted.invalid', 'x-forwarded-host': 'untrusted.invalid' },
        })
        assert.equal(res.statusCode, 200)
        assert.equal(res.headers['content-type'].split(';')[0], mime)
        assert.equal(res.cookies.length, 0)
        checkContent(path, res.body)
        assert.doesNotMatch(res.body, /untrusted\.invalid/)
        content[path] = res.body
      }
      const api = JSON.parse(content['/openapi.json'])
      assert.equal(api.openapi, '3.1.0')
      assert.deepEqual(api.servers, [{ url: opt.origin }])
      assert.deepEqual(api.externalDocs, { url: opt.origin + '/llms.txt' })
      assert.deepEqual(api.security, [])
      checkReferences(api, api)
      const ids = new Set()
      const methods = []
      for (const [path, entry] of Object.entries(api.paths))
        for (const [verb, operation] of Object.entries(entry)) {
          methods.push(verb.toUpperCase() + ' ' + path)
          assert.ok(operation.operationId && !ids.has(operation.operationId))
          ids.add(operation.operationId)
          assert.deepEqual(operation.security, [])
          assert.equal(operation['x-access'], path === inquiry ? 'visitor' : 'public')
          assert.deepEqual(Object.keys(operation.responses[200].content), [
            documents[path] || 'application/json',
          ])
        }
      assert.deepEqual(methods.sort(), publicRoutes.sort())

      const index = content['/llms.txt']
      assert.match(index, /^# [^\n]+\n\n> /)
      assert.match(index, /HttpOnly.*Cookie/)
      assert.match(index, /client_credentials.*Bearer/)
      assert.equal(index.includes('POST ' + inquiry), onsite)
      const links = [...index.matchAll(/^- \[.+?\]\((.+?)\)/gm)].map((m) => m[1])
      const expected = [
        '/',
        '/inquiry/',
        '/privacy/',
        '/.well-known/api-catalog',
        '/openapi.json',
      ].map((p) => opt.origin + p)
      for (const origin of origins.slice(1))
        for (const path of Object.keys(documents)) expected.push(origin + path)
      assert.deepEqual(links.sort(), expected.sort())
      assert.deepEqual(JSON.parse(content['/.well-known/api-catalog']), {
        linkset: origins.map((origin) => ({
          anchor: origin + '/',
          'service-doc': [{ href: origin + '/llms.txt', type: 'text/plain' }],
          'service-desc': [{ href: origin + '/openapi.json', type: 'application/json' }],
        })),
      })
      const result = await app.inject({
        method: 'POST',
        url: inquiry,
        headers: { origin: opt.origin },
        payload: message(),
      })
      assert.equal(result.statusCode, onsite ? 200 : 404)
      if (!onsite) return
      const operation = api.paths[inquiry].post
      const schema = operation.requestBody.content['application/json'].schema
      assert.deepEqual(operation.parameters, [
        {
          in: 'header',
          name: 'Origin',
          required: true,
          schema: { type: 'string', const: opt.origin },
        },
      ])
      assert.deepEqual(schema.properties.source.enum, Object.keys(actions))
      assert.ok(schema.properties.topic.enum.includes('数据管理平台'))
      assert.ok(schema.properties.source.enum.includes('data-management'))
      assert.equal(schema.properties.version.const, opt.notice)
      assert.equal(schema.properties.consent.const, true)
      assert.deepEqual(schema.required.sort(), [
        'company',
        'consent',
        'contact',
        'id',
        'name',
        'source',
        'version',
      ])
      assert.deepEqual(
        Object.keys(result.json()),
        operation.responses[200].content['application/json'].schema.required,
      )
      assert.match(
        result.json().reference,
        new RegExp(
          operation.responses[200].content['application/json'].schema.properties.reference.pattern,
        ),
      )
    },
  )

test('public inquiry error responses match the documented status, MIME and codes', async (t) => {
  const { request, opt } = context(t)
  const operation = (await request('/openapi.json')).json().paths[inquiry].post
  async function error(status, body, headers) {
    const result = await request(inquiry, body, headers)
    assert.equal(result.statusCode, status)
    const mime = result.headers['content-type'].split(';')[0]
    const schema = operation.responses[status].content[mime].schema
    assert.deepEqual(Object.keys(result.json()), schema.required)
    assert.ok(schema.properties.error.enum.includes(result.json().error))
  }
  await error(400, {})
  await error(401, message(), { 'x-api-key': 'invalid' })
  await error(403, message(), { origin: 'https://wrong.invalid' })
  await error(409, { ...message(), version: 'previous' })
  await error(413, { message: 'x'.repeat(16385) })
  await error(415, 'invalid', { 'content-type': 'application/unknown' })
  opt.paused = true
  await error(503, message())
  for (let i = 5; i < 20; i++) await error(503, message())
  await error(429, message())
})

test('bad discovery settings, sensitive text and unresolved references fail checks', () => {
  for (const value of [
    'http://public.invalid',
    'https://name:pass@example.org',
    'https://example.org/a/..',
    'https://example.org/?q=1',
    'https://example.org/#fragment',
    'http://127.0.0.1:8789',
  ]) {
    assert.throws(() =>
      discovery({ origin: 'https://website.example.org', objectStore: value, release: true }),
    )
  }
  assert.throws(() => config({ PUBLIC_SITE_ORIGIN: 'https://wrong.invalid' }))
  assert.throws(() => config({ PUBLIC_INQUIRY_MODE: 'off' }))
  assert.throws(() => checkReferences({ $ref: '#/missing' }, {}))
  for (const text of ['/api/admin/me', 'client_secret', 'sample@example.invalid'])
    assert.throws(() => checkContent('/llms.txt', text))
})
