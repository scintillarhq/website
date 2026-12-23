import {
  mkdirSync,
  readFileSync,
  statSync,
  statfsSync,
  copyFileSync,
  constants,
  existsSync,
} from 'node:fs'
import { join, dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { type Store, type Options, hash, requireThat } from './store.js'
import { files } from './slots.js'

const MB = 1024 * 1024
export const defaultQuota = 5120 * MB
export const sizeLimit = (slot: string) => (slot === files[1] ? 50 : 10) * MB
export const mediaDir = (store: Store) => join(store.root, 'media')
export const blob = (store: Store, digest: string) => {
  requireThat(/^[0-9a-f]{64}$/.test(digest), 'digest')
  return join(mediaDir(store), 'private', digest)
}
export function space(store: Store, options: Options, required: number, digest?: string) {
  const stats = statfsSync(store.root)
  const used = store.one<{ n: number }>(
    'SELECT coalesce(sum(size),0) n FROM (SELECT DISTINCT digest,size FROM assets)',
  )!.n
  const already = digest && store.one('SELECT 1 FROM assets WHERE digest=?', digest)
  requireThat(
    stats.bavail * stats.bsize - required >= (options.reserve ?? 5120 * MB) &&
      (already || used + required <= (options.quota ?? defaultQuota)),
    'space',
    507,
  )
}
export function saveAsset(
  store: Store,
  slot: string,
  path: string,
  actor: string,
  meta: { width: number; height: number; duration: number },
  options: Options,
) {
  requireThat(files.includes(slot), 'slot')
  const size = statSync(path).size
  requireThat(size > 0 && size <= sizeLimit(slot), 'size', 413)
  const digest = hash(readFileSync(path))
  space(store, options, size, digest)
  const dest = blob(store, digest)
  mkdirSync(dirname(dest), { recursive: true, mode: 0o700 })
  if (!existsSync(dest)) copyFileSync(path, dest, constants.COPYFILE_EXCL)
  requireThat(hash(readFileSync(dest)) === digest, 'corrupt')
  const id = randomUUID()
  store.run(
    'INSERT INTO assets(id,slot,digest,size,width,height,duration,actor,created) VALUES(?,?,?,?,?,?,?,?,?)',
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
