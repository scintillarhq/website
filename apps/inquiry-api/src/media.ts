import { createWriteStream, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { Transform, Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { Member } from '../../contracts/admin.js'
import { type Store, Fault, requireThat, type Options } from './store.js'
import { files } from './slots.js'
import { publish, reconcile, edition } from './library.js'
import { mediaDir, space, saveAsset, sizeLimit } from './assets.js'
import { processFile } from './media-processing.js'

export async function seed(store: Store, source: string, options: Options, rights: string) {
  reconcile(store)
  const current = edition(store)
  if (current) return current
  requireThat(rights.trim(), 'rights')
  const prepared: (Awaited<ReturnType<typeof processFile>> & { file: string })[] = []
  for (const file of files) {
    const path = join(source, file)
    requireThat(statSync(path).size <= sizeLimit(file), 'size')
    prepared.push({ file, ...(await processFile(path, file, options)) })
  }
  const changes = store.tx(() =>
    Object.fromEntries(
      prepared.map((item) => [
        item.file,
        saveAsset(store, item.file, item.path, 'operator', item.meta, options),
      ]),
    ),
  )
  return publish(store, 'operator', { version: 0, confirm: true, changes, rights }).version
}

export const uploadTypes = ['image/jpeg', 'image/webp', 'image/png', 'video/mp4']

type Upload = { slot: string; body: unknown; mime: string; length: number }

async function writeUpload(body: Readable, path: string, expected: number) {
  let size = 0
  const guard = new Transform({
    transform(data, _, cb) {
      size += data.length
      if (size > expected) cb(new Fault(413, 'size'))
      else cb(null, data)
    },
  })
  await pipeline(body, guard, createWriteStream(path, { flags: 'wx', mode: 0o600 }))
  requireThat(size === expected, 'incomplete')
}

export function createUploader(store: Store, options: Options) {
  let busy = false
  return async function upload(member: Member, { slot, body, mime, length }: Upload) {
    requireThat(files.includes(slot) && body instanceof Readable, 'slot')
    requireThat(!busy, 'busy', 429)
    const max = sizeLimit(slot)
    space(store, options, max * 2)
    const root = join(mediaDir(store), 'work')
    mkdirSync(root, { recursive: true, mode: 0o700 })
    const tmp = mkdtempSync(join(root, 'job-'))
    busy = true
    try {
      const path = join(tmp, 'upload')
      requireThat(uploadTypes.includes(mime), 'format')
      requireThat(length > 0 && length <= max, 'size', 413)
      await writeUpload(body, path, length)
      const output = await processFile(path, slot, options, mime)
      return store.tx(() => {
        // A session can expire or be revoked while decoding the file.
        requireThat(
          store.one(
            "SELECT 1 FROM users JOIN sessions ON name=user WHERE enabled AND name=? AND role='admin' AND csrf=? AND expires>?",
            member.name,
            member.csrf,
            Date.now(),
          ),
          'forbidden',
          403,
        )
        const id = saveAsset(store, slot, output.path, member.name, output.meta, options)
        store.audit(member.name, 'upload', id)
        return { id }
      })
    } finally {
      busy = false
      rmSync(tmp, { recursive: true, force: true, maxRetries: 3 })
    }
  }
}
