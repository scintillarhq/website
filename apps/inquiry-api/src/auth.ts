import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { Member } from '../../contracts/admin.js'
import { createSession } from './accounts.js'
import { type Store, hash, requireThat, payload, Fault, type Options } from './store.js'

declare module 'fastify' {
  interface FastifyRequest {
    member: Member
  }
}

function createRateLimiter() {
  const attempts = new Map<string, { end: number; count: number }>()
  return function limit(key: string, max: number) {
    const now = Date.now()
    if (attempts.size > 5000) {
      for (const [id, window] of attempts) {
        if (window.end <= now) attempts.delete(id)
      }
    }
    let window = attempts.get(key)
    if (!window || window.end <= now) {
      requireThat(attempts.size < 10000, 'limited', 429)
      window = { end: now + 60000, count: 0 }
      attempts.set(key, window)
    }
    window.count++
    requireThat(window.count <= max, 'limited', 429)
  }
}

export function authenticate(app: FastifyInstance, store: Store, options: Options) {
  const secure = options.origin.startsWith('https:')
  const cookie = secure ? '__Host-staff' : 'staff-local'
  const attrs = { path: '/', httpOnly: true, secure, sameSite: 'strict' as const }
  const limit = createRateLimiter()
  const session = (req: FastifyRequest) => hash(req.cookies[cookie] || '')
  app.addHook('onRequest', async (req, reply) => {
    const path = req.routeOptions.url || ''
    if (!path.startsWith('/api/')) return
    reply.header('Cache-Control', 'no-store')
    const write = !['GET', 'HEAD'].includes(req.method)
    const route = path.split('/').slice(2, 4).join('/')
    if (write && req.headers.origin !== options.origin) {
      store.audit('anonymous', 'origin', route, 'denied')
      throw new Fault(403, 'origin')
    }
    if (path === '/api/inquiries') {
      limit('inbox:' + req.ip, 20)
      return
    }
    if (path === '/api/admin/login') {
      limit('login:' + req.ip, 8)
      return
    }
    const user = store.one<Member>(
      'SELECT name,role,csrf FROM users JOIN sessions ON name=user WHERE id=? AND enabled AND expires>?',
      session(req),
      Date.now(),
    )
    if (
      !user ||
      (write && req.headers['x-csrf-token'] !== user.csrf) ||
      (path.startsWith('/api/admin/media') && user.role !== 'admin')
    ) {
      store.audit(user?.name || 'anonymous', 'access', route, 'denied')
      throw new Fault(user ? 403 : 401, 'unauthorized')
    }
    req.member = user
  })

  let checking = false
  app.post('/api/admin/login', async (req, reply) => {
    const { name, password, code } = payload(req.body)
    requireThat(
      typeof name === 'string' &&
        name.length <= 40 &&
        typeof password === 'string' &&
        password.length <= 256 &&
        typeof code === 'string' &&
        /^\d{6}$/.test(code),
    )
    limit('account:' + name, 6)
    requireThat(!checking, 'busy', 429)
    checking = true
    try {
      const { key, member } = await createSession(store, name, password, code, session(req))
      reply.setCookie(cookie, key, attrs)
      return member
    } finally {
      checking = false
    }
  })

  app.get('/api/admin/me', async (req) => req.member)
  app.post('/api/admin/logout', async (req, reply) => {
    store.tx(() => {
      store.run('DELETE FROM sessions WHERE id=?', session(req))
      store.audit(req.member.name, 'logout')
    })
    reply.clearCookie(cookie, attrs)
    return { ok: true }
  })
}
