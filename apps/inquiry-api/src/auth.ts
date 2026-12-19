import { scrypt, timingSafeEqual } from 'node:crypto'
import { TOTP, Secret } from 'otpauth'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { Store, hash, token, requireThat, payload, Fault, type Options } from './store.js'

export type User = { name: string; role: 'admin' | 'staff'; csrf: string }
declare module 'fastify' {
  interface FastifyRequest {
    member: User
  }
}
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  )
}
export function factor(name: string, secret: string) {
  return new TOTP({ issuer: 'Scintillar', label: name, secret: Secret.fromBase32(secret) })
}
export async function enroll(s: Store, name: string, role: string, password: string) {
  requireThat(
    /^[\p{L}\d_.-]{1,40}$/u.test(name) &&
      ['admin', 'staff'].includes(role) &&
      password.length >= 14 &&
      password.length <= 256,
  )
  const secret = new Secret({ size: 20 }).base32,
    salt = token(),
    digest = await derive(password, salt)
  s.tx(() => {
    s.run(
      'INSERT INTO users(name,role,password,secret) VALUES(?,?,?,?)',
      name,
      role,
      salt + ':' + digest.toString('hex'),
      secret,
    )
    s.audit('operator', 'enroll', name)
  })
  return factor(name, secret)
}
export function suspend(s: Store, name: string) {
  s.tx(() => {
    requireThat(s.run('UPDATE users SET enabled=0 WHERE name=?', name).changes)
    s.run('DELETE FROM sessions WHERE user=?', name)
    s.audit('operator', 'disable', name)
  })
}

export function authenticate(app: FastifyInstance, s: Store, opt: Options) {
  const secure = opt.origin.startsWith('https:')
  const cookie = secure ? '__Host-staff' : 'staff-local'
  const attrs = { path: '/', httpOnly: true, secure, sameSite: 'strict' as const }
  const attempts = new Map<string, { end: number; n: number }>()
  function limit(key: string, max: number) {
    const now = Date.now()
    if (attempts.size > 5000) for (const [k, v] of attempts) if (v.end <= now) attempts.delete(k)
    let a = attempts.get(key)
    if (!a || a.end <= now) {
      requireThat(attempts.size < 10000, 'limited', 429)
      a = { end: now + 60000, n: 0 }
      attempts.set(key, a)
    }
    requireThat(++a.n <= max, 'limited', 429)
  }
  const session = (req: FastifyRequest) => hash(req.cookies[cookie] || '')
  app.addHook('onRequest', async (req, reply) => {
    const path = req.routeOptions.url || ''
    if (!path.startsWith('/api/')) return
    reply.header('Cache-Control', 'no-store')
    const write = !['GET', 'HEAD'].includes(req.method)
    const route = path.split('/').slice(2, 4).join('/')
    if (write && req.headers.origin !== opt.origin) {
      s.audit('anonymous', 'origin', route, 'denied')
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
    const user = s.one(
      'SELECT name,role,csrf FROM users JOIN sessions ON name=user WHERE id=? AND enabled AND expires>?',
      session(req),
      Date.now(),
    ) as User | undefined
    if (
      !user ||
      (write && req.headers['x-csrf-token'] !== user.csrf) ||
      (path.startsWith('/api/admin/media') && user.role !== 'admin')
    ) {
      s.audit(user?.name || 'anonymous', 'access', route, 'denied')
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
      const user = s.one('SELECT * FROM users WHERE name=? AND enabled', name)
      const [salt, known] = (user?.password || token() + ':' + '0'.repeat(128)).split(':')
      const correct = timingSafeEqual(await derive(password, salt), Buffer.from(known, 'hex'))
      const now = Date.now()
      const delta =
        user && correct
          ? factor(name, user.secret).validate({ token: code, window: 1, timestamp: now })
          : null
      const counter = Math.floor(now / 30000) + (delta ?? 0)
      const key = token(),
        csrf = token()
      const accepted = s.tx(() => {
        if (
          delta === null ||
          !s.run(
            'UPDATE users SET counter=? WHERE name=? AND enabled AND counter<?',
            counter,
            name,
            counter,
          ).changes
        ) {
          s.audit(user?.name || 'unknown', 'login', '', 'denied')
          return false
        }
        s.run('DELETE FROM sessions WHERE id=? OR expires<=?', session(req), now)
        s.run('INSERT INTO sessions VALUES(?,?,?,?)', hash(key), name, csrf, now + 8 * 3600000)
        s.audit(name, 'login')
        return true
      })
      requireThat(accepted, 'login', 401)
      reply.setCookie(cookie, key, attrs)
      return { name, role: user!.role, csrf }
    } finally {
      checking = false
    }
  })
  app.get('/api/admin/me', async (req) => req.member)
  app.post('/api/admin/logout', async (req, reply) => {
    s.tx(() => {
      s.run('DELETE FROM sessions WHERE id=?', session(req))
      s.audit(req.member.name, 'logout')
    })
    reply.clearCookie(cookie, attrs)
    return { ok: true }
  })
}
