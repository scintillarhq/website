import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  readlinkSync,
  symlinkSync,
  writeFileSync,
  linkSync,
  statSync,
  statfsSync,
  copyFileSync,
  constants,
} from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { randomUUID } from 'node:crypto'
import { Store, hash, requireThat, str, payload, type Options } from './store.js'
import { slots, files } from './slots.js'

export type Manifest = Record<string, string>
export const MB = 1024 * 1024
export const mediaDir = (s: Store) => join(s.root, 'media')
export const blob = (s: Store, digest: string) => {
  requireThat(/^[0-9a-f]{64}$/.test(digest), 'digest')
  return join(mediaDir(s), 'private', digest)
}
export function space(s: Store, opt: Options, required: number, digest?: string) {
  const stats = statfsSync(s.root)
  const used = s.one('SELECT coalesce(sum(size),0) n FROM (SELECT DISTINCT digest,size FROM assets)')!.n
  const already = digest && s.one('SELECT 1 FROM assets WHERE digest=?', digest)
  requireThat(
    stats.bavail * stats.bsize - required >= (opt.reserve ?? 5120 * MB) &&
      (already || used + required <= (opt.quota ?? 5120 * MB)),
    'space',
    507,
  )
}
export function saveAsset(
  s: Store,
  slot: string,
  path: string,
  actor: string,
  meta: { width: number; height: number; duration: number },
  opt: Options,
) {
  requireThat(files.includes(slot), 'slot')
  const size = statSync(path).size
  requireThat(size > 0 && size <= (slot === files[1] ? 50 : 10) * MB, 'size', 413)
  const digest = hash(readFileSync(path))
  space(s, opt, size, digest)
  const dest = blob(s, digest)
  mkdirSync(dirname(dest), { recursive: true, mode: 0o700 })
  if (!existsSync(dest)) copyFileSync(path, dest, constants.COPYFILE_EXCL)
  requireThat(hash(readFileSync(dest)) === digest, 'corrupt')
  const id = randomUUID()
  s.run(
    'INSERT INTO assets VALUES(?,?,?,?,?,?,?,?,?)',
    id,
    slot,
    digest,
    size,
    meta.width,
    meta.height,
    meta.duration,
    actor,
    Date.now(),
  )
  return id
}
export function manifest(s: Store, id: number): Manifest {
  const row = s.one('SELECT manifest FROM editions WHERE id=?', id)
  requireThat(row, 'unknown_version', 404)
  const data: Manifest = JSON.parse(row.manifest)
  requireThat(
    Object.keys(data).length === files.length && files.every((k) => typeof data[k] === 'string'),
    'manifest',
  )
  return data
}
export const edition = (s: Store) =>
  s.one('SELECT id FROM editions WHERE active=1')?.id as number | undefined
export function active(s: Store) {
  const path = join(mediaDir(s), 'current')
  if (!existsSync(path)) return undefined
  const id = process.platform === 'win32' ? readFileSync(path, 'utf8') : basename(readlinkSync(path))
  requireThat(/^[1-9]\d*$/.test(id), 'pointer')
  return Number(id)
}
export const directory = (s: Store, id: number) => join(mediaDir(s), 'sets', String(id))

// Ubuntu publishes by replacing one relative symlink. Windows previews resolve an atomic text pointer.
export function activate(s: Store, id: number) {
  const target = directory(s, id),
    map = manifest(s, id)
  for (const file of files) {
    const asset = s.one('SELECT * FROM assets WHERE slot=? AND id=?', file, map[file])
    requireThat(asset, 'incomplete')
    const src = blob(s, asset.digest),
      out = join(target, file)
    requireThat(hash(readFileSync(src)) === asset.digest, 'corrupt')
    mkdirSync(dirname(out), { recursive: true })
    if (!existsSync(out)) {
      if (process.platform === 'win32') copyFileSync(src, out, constants.COPYFILE_EXCL)
      else linkSync(src, out)
    }
    requireThat(hash(readFileSync(out)) === asset.digest, 'corrupt')
  }
  const pending = join(mediaDir(s), randomUUID())
  if (process.platform === 'win32') writeFileSync(pending, String(id), { flag: 'wx' })
  else symlinkSync('sets/' + id, pending, 'dir')
  renameSync(pending, join(mediaDir(s), 'current'))
}

export function reconcile(s: Store) {
  const id = active(s),
    old = edition(s)
  if (!id && !old) return
  requireThat(id, 'lost_pointer', 503)
  const pending = s.one('SELECT * FROM editions WHERE id=?', id)
  requireThat(
    pending && (id === old || (pending.active === -1 && pending.parent === (old ?? 0))),
    'mismatch',
    503,
  )
  const map = manifest(s, id)
  for (const file of files) {
    const a = s.one('SELECT digest FROM assets WHERE id=? AND slot=?', map[file], file)
    requireThat(a && hash(readFileSync(join(directory(s, id), file))) === a.digest, 'incomplete', 503)
  }
  if (id !== old)
    s.tx(() => {
      s.run('UPDATE editions SET active=0 WHERE active=1')
      s.run('UPDATE editions SET active=1 WHERE id=?', id)
      s.audit(pending.actor, 'publish', String(id))
    })
}
export function publish(s: Store, actor: string, input: unknown, switchTo = activate) {
  const b = payload(input),
    rights = str(b.rights, 240)
  requireThat(
    b.confirm === true && active(s) === edition(s) && b.version === (edition(s) ?? 0),
    'conflict',
    409,
  )
  const map: Manifest = b.version ? manifest(s, b.version) : {}
  if (b.revert) {
    requireThat(s.one('SELECT id FROM editions WHERE id=? AND active=0', b.revert), 'unknown_version')
    Object.assign(map, manifest(s, b.revert))
  } else {
    const changes = payload(b.changes)
    const keys = Object.keys(changes)
    requireThat(keys.length && keys.every((k) => files.includes(k)), 'slot')
    if (keys.includes(files[1])) requireThat(keys.includes(files[0]), 'pair')
    for (const k of keys) {
      requireThat(
        typeof changes[k] === 'string' &&
          s.one('SELECT id FROM assets WHERE slot=? AND id=?', k, changes[k]),
        'slot',
      )
      map[k] = changes[k]
    }
  }
  requireThat(
    files.every((f) => map[f]),
    'incomplete',
  )
  const id = Number(
    s.run(
      'INSERT INTO editions(parent,manifest,actor,rights,created,active) VALUES(?,?,?,?,?,-1)',
      b.version,
      JSON.stringify(map),
      actor,
      rights,
      Date.now(),
    ).lastInsertRowid,
  )
  try {
    switchTo(s, id)
    reconcile(s)
  } catch (e) {
    s.audit(actor, 'switch', String(id), 'interrupted')
    throw e
  }
  return { version: id }
}

export function library(s: Store, opt: Options) {
  const version = edition(s)
  requireThat(version && active(s) === version, 'not_seeded', 503)
  return {
    slots,
    version,
    manifest: manifest(s, version),
    assets: s.all('SELECT * FROM assets ORDER BY created DESC'),
    quota: opt.quota ?? 5120 * MB,
    history: s
      .all(
        'SELECT id,parent,actor,rights,created,manifest FROM editions WHERE active>=0 ORDER BY id DESC',
      )
      .map((e) => ({ ...e, manifest: JSON.parse(e.manifest) })),
  }
}
