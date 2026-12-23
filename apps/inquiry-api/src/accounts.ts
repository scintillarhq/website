import { scrypt, timingSafeEqual } from 'node:crypto'
import { TOTP, Secret } from 'otpauth'
import type { Member } from '../../contracts/admin.js'
import { type Store, token, hash, requireThat } from './store.js'

function derivePassword(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  )
}

function factor(name: string, secret: string) {
  return new TOTP({ issuer: 'Scintillar', label: name, secret: Secret.fromBase32(secret) })
}

export async function enroll(store: Store, name: string, role: string, password: string) {
  requireThat(
    /^[\p{L}\d_.-]{1,40}$/u.test(name) &&
      ['admin', 'staff'].includes(role) &&
      password.length >= 14 &&
      password.length <= 256,
  )
  const secret = new Secret({ size: 20 }).base32,
    salt = token(),
    digest = await derivePassword(password, salt)
  store.tx(() => {
    store.run(
      'INSERT INTO users(name,role,password,secret) VALUES(?,?,?,?)',
      name,
      role,
      salt + ':' + digest.toString('hex'),
      secret,
    )
    store.audit('operator', 'enroll', name)
  })
  return factor(name, secret)
}

export function suspend(store: Store, name: string) {
  store.tx(() => {
    requireThat(store.run('UPDATE users SET enabled=0 WHERE name=?', name).changes)
    store.run('DELETE FROM sessions WHERE user=?', name)
    store.audit('operator', 'disable', name)
  })
}

type LoginAccount = Pick<Member, 'name' | 'role'> & { password: string; secret: string }

export async function createSession(
  store: Store,
  name: string,
  password: string,
  code: string,
  priorSession: string,
) {
  const user = store.one<LoginAccount>(
    'SELECT name,role,password,secret FROM users WHERE name=? AND enabled',
    name,
  )
  const [salt, known] = (user?.password || token() + ':' + '0'.repeat(128)).split(':')
  const correct = timingSafeEqual(await derivePassword(password, salt), Buffer.from(known, 'hex'))
  const now = Date.now()
  const delta =
    user && correct
      ? factor(name, user.secret).validate({ token: code, window: 1, timestamp: now })
      : null
  const counter = Math.floor(now / 30000) + (delta ?? 0)
  const key = token(),
    csrf = token()
  const accepted = store.tx(() => {
    if (
      delta === null ||
      !store.run(
        'UPDATE users SET counter=? WHERE name=? AND enabled AND counter<?',
        counter,
        name,
        counter,
      ).changes
    ) {
      store.audit(user?.name || 'unknown', 'login', '', 'denied')
      return false
    }
    store.run('DELETE FROM sessions WHERE id=? OR expires<=?', priorSession, now)
    store.run(
      'INSERT INTO sessions(id,user,csrf,expires) VALUES(?,?,?,?)',
      hash(key),
      name,
      csrf,
      now + 8 * 3600000,
    )
    store.audit(name, 'login')
    return true
  })
  requireThat(accepted && user, 'login', 401)
  return { key, member: { name, role: user.role, csrf } satisfies Member }
}
