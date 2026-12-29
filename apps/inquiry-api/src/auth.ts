import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { Member } from '../../contracts/admin.js'
import {
  allowed,
  begin,
  exchange,
  logout,
  rememberOwner,
  type Login,
  type Staff,
  type StaffIAM,
  type Resource,
} from './accounts.js'
import { type Store, hash, token, requireThat, payload, Fault, type Options } from './store.js'

declare module 'fastify' {
  interface FastifyRequest {
    member: Member
    reauthorize: () => Promise<void>
  }
}

type Session = { staff: Staff; csrf: string; expires: number; name: string }
type Timed = { expires: number }
function insert<T extends Timed>(map: Map<string, T>, key: string, item: T) {
  const now = Date.now()
  for (const [id, value] of map) if (value.expires <= now) map.delete(id)
  requireThat(map.size < 10000, 'limited', 429)
  map.set(key, item)
}

function headerCount(req: FastifyRequest, name: string) {
  return req.raw.rawHeaders.filter((v, i) => i % 2 === 0 && v.toLowerCase() === name).length
}

const foreignHeaders = [
  'authorization',
  'proxy-authorization',
  'x-iam-credential',
  'x-api-key',
  'x-access-token',
  'x-auth-token',
  'x-access-key',
  'x-secret-key',
  'x-access-key-id',
  'x-ak',
  'x-sk',
  'x-session-token',
  'x-session-id',
  'x-iam-token',
  'x-iam-session',
  'x-iam-context',
  'x-iam-context-id',
]
const foreignFields =
  /^(access[_-]?token|refresh[_-]?token|access[_-]?key([_-]?id)?|secret[_-]?key|ak|sk|web[_-]?session|credential|authorization|token|api[_-]?key|session[_-]?id|client[_-]?secret)$/i
function checkFields(input: unknown) {
  if (input && typeof input === 'object' && !Buffer.isBuffer(input))
    requireThat(!Object.keys(input).some((key) => foreignFields.test(key)), 'unauthorized', 401)
}
function credential(req: FastifyRequest, name: string) {
  const cookies = (req.headers.cookie || '').split(';').map((x) => x.trim())
  const keys = cookies.map((v) => v.split('=', 1)[0].trim())
  const matching = cookies.filter((_, i) => keys[i] === name)
  requireThat(
    headerCount(req, 'cookie') <= 1 &&
      matching.length <= 1 &&
      !keys.some(
        (k) =>
          foreignFields.test(k) ||
          k === '__Host-staff' ||
          k === 'staff-local' ||
          (['__Host-website', 'website-local'].includes(k) && k !== name) ||
          k.startsWith('__Host-iam_website_'),
      ),
    'unauthorized',
    401,
  )
  if (!matching.length) return ''
  const key = matching[0].slice(name.length + 1)
  requireThat(matching[0] === name + '=' + key && /^[0-9a-f]{64}$/.test(key), 'unauthorized', 401)
  return hash(key)
}

const inquiries: Resource = { type: 'inquiry', id: 'inquiries' }
const media: Resource = { type: 'media', id: 'media-library' }
async function authorize(config: StaffIAM, session: Session, req: FastifyRequest): Promise<Member> {
  const path = req.routeOptions.url || ''
  const method = req.method === 'HEAD' ? 'GET' : req.method
  const route = method + ' ' + path
  const staff = session.staff
  const params = req.params as { ref?: string; id?: string }
  let role: Member['role'] = 'staff'
  let canUpdate = false,
    canMedia = false
  const check = (resource: Resource, ...actions: string[]) =>
    allowed(config, staff, resource, actions)
  switch (route) {
    case 'GET /api/admin/me':
    case 'POST /api/admin/logout':
    case 'GET /api/admin/inquiries':
    case 'GET /api/admin/inquiries/:ref':
    case 'POST /api/admin/inquiries/:ref':
    case 'POST /api/admin/inquiries/:ref/retry': {
      const resource = { ...inquiries }
      if (params.ref) {
        requireThat(/^[a-f0-9-]{36}$/.test(params.ref), 'missing', 404)
        resource.id = 'inquiry-' + params.ref
      }
      const actions = ['inquiry.read']
      const update = method === 'POST' && path.endsWith('/:ref')
      if (update) actions.push('inquiry.update')
      if (await check(resource, ...actions, 'inquiry.assign')) role = 'admin'
      else {
        requireThat(await check(resource, ...actions), 'unauthorized', update ? 403 : 401)
        requireThat(!path.endsWith('/retry'), 'forbidden', 403)
      }
      if (path === '/api/admin/me') {
        canUpdate = await check(resource, 'inquiry.update')
        canMedia = await check(media, 'media.read')
      }
      break
    }
    case 'GET /api/admin/media':
    case 'GET /api/admin/media/:id':
    case 'POST /api/admin/media':
    case 'POST /api/admin/media/publish': {
      const resource = { ...media }
      const actions = ['media.read']
      if (params.id) {
        requireThat(/^[a-f0-9-]{36}$/.test(params.id), 'missing', 404)
        resource.id = 'media-' + params.id
      }
      if (method === 'POST' && path.endsWith('/publish')) actions.push('media.publish')
      else if (method === 'POST') {
        const slot = (req.query as { slot?: unknown }).slot
        requireThat(typeof slot === 'string' && /^[\w./-]{1,100}$/.test(slot), 'slot')
        resource.id = 'slot-' + slot
        actions.push('media.upload')
      }
      requireThat(await check(resource, ...actions), 'forbidden', 403)
      break
    }
    default:
      throw new Fault(403, 'forbidden')
  }
  return { name: session.name, role, csrf: session.csrf, canUpdate, canMedia }
}

export function authenticate(
  app: FastifyInstance,
  store: Store,
  options: Options & { iam?: StaffIAM },
) {
  const secure = options.origin.startsWith('https:')
  const cookie = secure ? '__Host-website' : 'website-local'
  const loginCookie = secure ? '__Host-website-login' : 'website-login-local'
  const attrs = { path: '/', httpOnly: true, secure, sameSite: 'lax' as const }
  const attempts = new Map<string, { expires: number; count: number }>()
  const logins = new Map<string, Login>()
  const sessions = new Map<string, Session>()
  const callback = () => options.origin + '/api/admin/callback'
  function limit(key: string, max: number) {
    const now = Date.now()
    let item = attempts.get(key)
    if (!item || item.expires <= now) {
      item = { expires: now + 60000, count: 0 }
      insert(attempts, key, item)
    }
    requireThat(++item.count <= max, 'limited', 429)
  }
  app.addHook('onRequest', async (req, reply) => {
    const path = req.routeOptions.url || ''
    if (!path.startsWith('/api/')) return
    reply.header('Cache-Control', 'no-store')
    const write = !['GET', 'HEAD'].includes(req.method)
    if (write && (headerCount(req, 'origin') !== 1 || req.headers.origin !== options.origin))
      throw new Fault(403, 'origin')
    requireThat(
      !foreignHeaders.some((h) => req.headers[h] !== undefined || headerCount(req, h) > 0),
      'unauthorized',
      401,
    )
    checkFields(req.query)
    const key = credential(req, cookie)
    if (path === '/api/inquiries' && req.method === 'POST') {
      limit('inbox:' + req.ip, 20)
      return
    }
    if (path === '/api/admin/login' && req.method === 'POST') {
      limit('login:' + req.ip, 8)
      return
    }
    if (path === '/api/admin/callback' && req.method === 'GET') return
    const session = sessions.get(key)
    requireThat(session && session.expires > Date.now(), 'unauthorized', 401)
    if (write)
      requireThat(
        headerCount(req, 'x-csrf-token') === 1 && req.headers['x-csrf-token'] === session.csrf,
        'forbidden',
        403,
      )
    const config = options.iam
    requireThat(config, 'unavailable', 503)
    req.reauthorize = async () => {
      const member = await authorize(config, session, req)
      requireThat(
        sessions.get(key) === session && session.expires > Date.now(),
        'unauthorized',
        401,
      )
      req.member = member
    }
  })
  app.addHook('preValidation', async (req) => {
    if (!req.routeOptions.url?.startsWith('/api/')) return
    checkFields(req.body)
    // Read slow JSON bodies before making the live decision. Media streams get a second check on completion.
    if (req.reauthorize) await req.reauthorize()
  })
  app.post('/api/admin/login', async (req, reply) => {
    requireThat(!Object.keys(payload(req.body)).length, 'login', 400)
    requireThat(options.iam, 'unavailable', 503)
    const key = token()
    const { login, url } = begin(options.iam, callback())
    insert(logins, hash(key), login)
    reply.setCookie(loginCookie, key, { ...attrs, maxAge: 600 })
    return { url }
  })
  app.get('/api/admin/callback', { exposeHeadRoute: false }, async (req, reply) => {
    reply.header('Referrer-Policy', 'no-referrer')
    const loginKeys = (req.headers.cookie || '')
      .split(';')
      .map((x) => x.trim())
      .filter((v) => v.split('=', 1)[0].trim() === loginCookie)
    requireThat(loginKeys.length === 1, 'login', 401)
    const key = hash(loginKeys[0].slice(loginCookie.length + 1))
    const login = logins.get(key)
    logins.delete(key)
    reply.clearCookie(loginCookie, attrs)
    requireThat(login && options.iam, 'login', 401)
    const staff = await exchange(
      options.iam,
      callback(),
      login,
      new URLSearchParams(req.url.split('?').slice(1).join('?')),
    )
    requireThat(await allowed(options.iam, staff, inquiries, ['inquiry.read']), 'forbidden', 403)
    const name = rememberOwner(store, staff)
    const id = token()
    const session = { staff, name, csrf: token(), expires: Date.now() + 8 * 3600000 }
    store.audit(name, 'login')
    sessions.delete(credential(req, cookie))
    insert(sessions, hash(id), session)
    reply.setCookie(cookie, id, { ...attrs, sameSite: 'strict' })
    return reply.redirect('/admin/', 303)
  })
  app.get('/api/admin/me', async (req) => req.member)
  app.post('/api/admin/logout', async (req, reply) => {
    const key = credential(req, cookie)
    const session = sessions.get(key)
    requireThat(session && options.iam, 'unauthorized', 401)
    await logout(options.iam, session.staff)
    sessions.delete(key)
    reply.clearCookie(cookie, attrs)
    store.audit(session.name, 'logout')
    return { ok: true }
  })
}
