import { backup } from 'node:sqlite'
import { join, dirname } from 'node:path'
import {
  appendFileSync,
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { day, Fault, hash, requireThat, Store } from './store.js'
import { blob } from './assets.js'
import { activate, edition, manifest, reconcile } from './library.js'
import { files } from './slots.js'

type Decision = { ref: string; origin: string | null; at: number }
export function journal(s: Store) {
  return join(s.root, 'deletions.ndjson')
}
export function initializeJournal(s: Store) {
  if (!existsSync(journal(s))) {
    requireThat(!s.one('SELECT ref FROM erased LIMIT 1'), 'missing_journal')
    writeFileSync(journal(s), '', { mode: 0o600, flag: 'wx' })
  }
}
function remove(s: Store, d: Decision) {
  s.run('INSERT OR IGNORE INTO erased VALUES(?,?,?)', d.ref, d.origin, d.at)
  s.run(
    'DELETE FROM inquiries WHERE ref=? OR ref IN (SELECT ref FROM imports WHERE origin=?)',
    d.ref,
    d.origin,
  )
}
export function erase(s: Store, ref: string) {
  return s.tx(() => {
    const item = s.one<Pick<Decision, 'ref' | 'origin'>>(
      'SELECT ref,origin FROM inquiries LEFT JOIN imports USING(ref) WHERE ref=?',
      ref,
    )
    requireThat(item && existsSync(journal(s)), 'record_or_ledger_missing')
    const d = { ref, origin: item.origin, at: Date.now() }
    // Write ahead so recovery cannot lose an acknowledged deletion.
    appendFileSync(journal(s), JSON.stringify(d) + '\n', { flush: true })
    remove(s, d)
    s.audit('operator', 'erase', ref)
    return { erased: 1 }
  })
}
export function expire(s: Store, days: number, now = Date.now()) {
  requireThat(Number.isSafeInteger(days) && days > 0, 'retention')
  const rows = s.all<{ ref: string }>(
    'SELECT ref FROM inquiries WHERE created<=?',
    now - days * day,
  )
  for (const row of rows) erase(s, row.ref)
  return { expired: rows.length }
}
export function replay(s: Store) {
  const lines = readFileSync(journal(s), 'utf8').split('\n')
  const seen = new Set<string>()
  s.tx(() => {
    for (const line of lines) {
      if (!line) continue
      const d: Decision = JSON.parse(line)
      requireThat(
        /^[a-f0-9-]{36}$/.test(d.ref) &&
          Number.isSafeInteger(d.at) &&
          (d.origin === null || /^[a-f0-9]{64}$/.test(d.origin)),
        'invalid_journal',
      )
      remove(s, d)
      seen.add(d.ref)
    }
    for (const d of s.all<{ ref: string }>('SELECT ref FROM erased'))
      requireThat(seen.has(d.ref), 'stale_journal')
  })
}
const tables = [
  'inquiries',
  'imports',
  'events',
  'delivery',
  'users',
  'sessions',
  'audit',
  'erased',
  'assets',
  'editions',
]
const sha = (path: string) => hash(readFileSync(path))
function inventory(s: Store) {
  requireThat(
    s.one('PRAGMA integrity_check')?.integrity_check === 'ok' && !s.one('PRAGMA foreign_key_check'),
    'integrity',
  )
  const version = edition(s)
  requireThat(version, 'no_active_media')
  const counts = Object.fromEntries(
    tables.map((t) => [t, s.one<{ n: number }>('SELECT count(*) n FROM ' + t)!.n]),
  )
  for (const row of s.all<{ id: number }>('SELECT id FROM editions WHERE active>=0')) {
    const map = manifest(s, row.id)
    for (const slot of files)
      requireThat(
        s.one('SELECT 1 FROM assets WHERE slot=? AND id=?', slot, map[slot]),
        'manifest_' + slot,
      )
  }
  const assets = s.all<{ slot: string; digest: string }>(
    'SELECT slot,digest FROM assets ORDER BY id',
  )
  return { version, counts, assets }
}
function copyAssets(
  s: Store,
  root: string,
  toBackup: boolean,
  assets: ReturnType<typeof inventory>['assets'],
) {
  const seen = new Set<string>()
  for (const { digest, slot } of assets) {
    if (seen.has(digest)) continue
    const local = blob(s, digest),
      snapshot = join(root, 'private', digest)
    const [src, out] = toBackup ? [local, snapshot] : [snapshot, local]
    try {
      mkdirSync(dirname(out), { recursive: true, mode: 0o700 })
      copyFileSync(src, out, constants.COPYFILE_EXCL)
      requireThat(sha(out) === digest, 'checksum')
    } catch {
      throw new Fault(400, 'media_' + (files.includes(slot) ? slot : 'unknown'))
    }
    seen.add(digest)
  }
}
export async function snapshot(s: Store, root: string) {
  mkdirSync(root, { mode: 0o700 })
  const path = join(root, 'site.sqlite')
  await backup(s.db, path)
  const frozen = new Store(root)
  let data
  try {
    data = inventory(frozen)
    copyAssets(s, root, true, data.assets)
  } finally {
    frozen.close()
  }
  const summary = { ...data, sha256: sha(path) }
  writeFileSync(join(root, 'snapshot.json'), JSON.stringify(summary), { mode: 0o600, flag: 'wx' })
  return { version: data.version, counts: data.counts }
}
export function restore(root: string, destination: string, latestJournal: string, days: number) {
  const data = JSON.parse(readFileSync(join(root, 'snapshot.json'), 'utf8'))
  mkdirSync(destination, { mode: 0o700 })
  writeFileSync(
    join(destination, 'ISOLATED'),
    'Block automatic service and delivery until manual reconciliation.',
    { flag: 'wx' },
  )
  const target = join(destination, 'site.sqlite')
  copyFileSync(join(root, 'site.sqlite'), target, constants.COPYFILE_EXCL)
  requireThat(data.sha256 === sha(target), 'database_checksum')
  const db = new Store(destination)
  try {
    const saved = inventory(db)
    requireThat(
      JSON.stringify(saved) ===
        JSON.stringify({ version: data.version, counts: data.counts, assets: data.assets }),
      'backup_mismatch',
    )
    copyAssets(db, root, false, saved.assets)
    db.run('DELETE FROM sessions')
    copyFileSync(latestJournal, journal(db), constants.COPYFILE_EXCL)
    replay(db)
    expire(db, days)
    db.audit('operator', 'isolated_restore')
    activate(db, saved.version)
    reconcile(db)
    const verified = inventory(db)
    return { version: saved.version, before: saved.counts, after: verified.counts, isolated: true }
  } finally {
    db.close()
  }
}
