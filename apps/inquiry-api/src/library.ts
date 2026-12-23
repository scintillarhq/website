import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  readlinkSync,
  symlinkSync,
  writeFileSync,
  linkSync,
  copyFileSync,
  constants,
} from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { Asset, Edition, Manifest, MediaLibrary } from '../../contracts/admin.js'
import { type Store, hash, requireThat, str, payload, type Options } from './store.js'
import { slots, files } from './slots.js'
import { mediaDir, blob, defaultQuota } from './assets.js'

type StoredEdition = Omit<Edition, 'manifest'> & { manifest: string }

export function manifest(store: Store, id: number): Manifest {
  const row = store.one<{ manifest: string }>('SELECT manifest FROM editions WHERE id=?', id)
  requireThat(row, 'unknown_version', 404)
  const data: Manifest = JSON.parse(row.manifest)
  requireThat(
    Object.keys(data).length === files.length && files.every((k) => typeof data[k] === 'string'),
    'manifest',
  )
  return data
}
export const edition = (store: Store) =>
  store.one<{ id: number }>('SELECT id FROM editions WHERE active=1')?.id
export function active(store: Store) {
  const path = join(mediaDir(store), 'current')
  if (!existsSync(path)) return undefined
  const id =
    process.platform === 'win32' ? readFileSync(path, 'utf8') : basename(readlinkSync(path))
  requireThat(/^[1-9]\d*$/.test(id), 'pointer')
  return Number(id)
}
export const directory = (store: Store, id: number) => join(mediaDir(store), 'sets', String(id))

// Ubuntu publishes by replacing one relative symlink. Windows previews resolve an atomic text pointer.
export function activate(store: Store, id: number) {
  const target = directory(store, id),
    map = manifest(store, id)
  for (const file of files) {
    const asset = store.one<{ digest: string }>(
      'SELECT digest FROM assets WHERE slot=? AND id=?',
      file,
      map[file],
    )
    requireThat(asset, 'incomplete')
    const src = blob(store, asset.digest),
      out = join(target, file)
    requireThat(hash(readFileSync(src)) === asset.digest, 'corrupt')
    mkdirSync(dirname(out), { recursive: true })
    if (!existsSync(out)) {
      if (process.platform === 'win32') copyFileSync(src, out, constants.COPYFILE_EXCL)
      else linkSync(src, out)
    }
    requireThat(hash(readFileSync(out)) === asset.digest, 'corrupt')
  }
  const pending = join(mediaDir(store), randomUUID())
  if (process.platform === 'win32') writeFileSync(pending, String(id), { flag: 'wx' })
  else symlinkSync('sets/' + id, pending, 'dir')
  renameSync(pending, join(mediaDir(store), 'current'))
}

export function reconcile(store: Store) {
  const id = active(store),
    old = edition(store)
  if (!id && !old) return
  requireThat(id, 'lost_pointer', 503)
  const pending = store.one<{ actor: string; active: number; parent: number }>(
    'SELECT actor,active,parent FROM editions WHERE id=?',
    id,
  )
  requireThat(
    pending && (id === old || (pending.active === -1 && pending.parent === (old ?? 0))),
    'mismatch',
    503,
  )
  const map = manifest(store, id)
  for (const file of files) {
    const a = store.one('SELECT digest FROM assets WHERE id=? AND slot=?', map[file], file)
    requireThat(
      a && hash(readFileSync(join(directory(store, id), file))) === a.digest,
      'incomplete',
      503,
    )
  }
  if (id !== old)
    store.tx(() => {
      store.run('UPDATE editions SET active=0 WHERE active=1')
      store.run('UPDATE editions SET active=1 WHERE id=?', id)
      store.audit(pending.actor, 'publish', String(id))
    })
}
export function publish(store: Store, actor: string, input: unknown, switchTo = activate) {
  const body = payload(input)
  const rights = str(body.rights, 240)
  const current = edition(store)
  requireThat(
    body.confirm === true && active(store) === current && body.version === (current ?? 0),
    'conflict',
    409,
  )
  const map: Manifest = body.version ? manifest(store, body.version) : {}
  if (body.revert) {
    requireThat(
      typeof body.revert === 'number' || typeof body.revert === 'string',
      'unknown_version',
    )
    const previous = store.one<{ id: number }>(
      'SELECT id FROM editions WHERE id=? AND active=0',
      body.revert,
    )
    requireThat(previous, 'unknown_version')
    Object.assign(map, manifest(store, previous.id))
  } else {
    const changes = payload(body.changes)
    const keys = Object.keys(changes)
    requireThat(keys.length && keys.every((k) => files.includes(k)), 'slot')
    if (keys.includes(files[1])) requireThat(keys.includes(files[0]), 'pair')
    for (const k of keys) {
      requireThat(
        typeof changes[k] === 'string' &&
          store.one('SELECT id FROM assets WHERE slot=? AND id=?', k, changes[k]),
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
    store.run(
      'INSERT INTO editions(parent,manifest,actor,rights,created,active) VALUES(?,?,?,?,?,-1)',
      body.version,
      JSON.stringify(map),
      actor,
      rights,
      Date.now(),
    ).lastInsertRowid,
  )
  try {
    switchTo(store, id)
    reconcile(store)
  } catch (e) {
    store.audit(actor, 'switch', String(id), 'interrupted')
    throw e
  }
  return { version: id }
}

export function library(store: Store, options: Options): MediaLibrary {
  const version = edition(store)
  requireThat(version && active(store) === version, 'not_seeded', 503)
  return {
    slots,
    version,
    manifest: manifest(store, version),
    assets: store.all<Asset>(
      'SELECT id,slot,digest,size,width,height,duration,actor,created FROM assets ORDER BY created DESC',
    ),
    quota: options.quota ?? defaultQuota,
    history: store
      .all<StoredEdition>(
        'SELECT id,parent,actor,rights,created,manifest FROM editions WHERE active>=0 ORDER BY id DESC',
      )
      .map((e) => ({ ...e, manifest: JSON.parse(e.manifest) })),
  }
}
