import type { FastifyInstance } from 'fastify'
import { readFileSync } from 'node:fs'
import { Transform, Readable } from 'node:stream'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import {
  createWriteStream,
  statSync,
  openSync,
  readSync,
  closeSync,
  mkdtempSync,
  rmSync,
  mkdirSync,
} from 'node:fs'
import { join, extname } from 'node:path'
import { pipeline } from 'node:stream/promises'
import sharp from 'sharp'
import { serveFile } from './files.js'
import { Store, Fault, requireThat, type Options } from './store.js'
import { files } from './slots.js'
import { MB, library, mediaDir, space, publish, saveAsset, reconcile, edition } from './library.js'

const execute = promisify(execFile)
const processLimits = {
  timeout: 35000,
  maxBuffer: 64 * 1024,
  windowsHide: true,
  killSignal: 'SIGKILL' as const,
}
async function probe(path: string, opt: Options) {
  const handle = openSync(path, 'r')
  const header = Buffer.alloc(12)
  try {
    readSync(handle, header)
  } finally {
    closeSync(handle)
  }
  requireThat(header.toString('ascii', 4, 8) === 'ftyp', 'format')
  const { stdout } = await execute(
    opt.ffprobe || 'ffprobe',
    [
      '-v',
      'error',
      '-protocol_whitelist',
      'file',
      '-f',
      'mov',
      '-show_entries',
      'stream=codec_type,codec_name,width,height,duration:format=duration',
      '-of',
      'json',
      path,
    ],
    processLimits,
  )
  const { streams, format } = JSON.parse(stdout)
  const videos = streams.filter((s: { codec_type: string }) => s.codec_type === 'video')
  const v = videos[0],
    duration = Number(format.duration)
  requireThat(
    videos.length === 1 &&
      v.codec_name === 'h264' &&
      v.width > 0 &&
      v.width <= 2560 &&
      v.height > 0 &&
      v.height <= 1080 &&
      duration > 0 &&
      duration <= 60 &&
      streams.every((s: { codec_name: string }) => ['aac', 'h264'].includes(s.codec_name)),
    'format',
  )
  return { width: v.width, height: v.height, duration }
}
async function processFile(path: string, slot: string, opt: Options, mime?: string) {
  try {
    if (slot === files[1]) {
      const meta = await probe(path, opt)
      if (!mime) return { path, meta }
      requireThat(mime === 'video/mp4', 'format')
      const output = path + '.mp4'
      const args = [
        '-v',
        'error',
        '-nostdin',
        '-xerror',
        '-threads',
        '1',
        '-protocol_whitelist',
        'file',
        '-f',
        'mov',
        '-i',
        path,
        '-map',
        '0:v:0',
        '-an',
        '-t',
        '60',
      ]
      await execute(opt.ffmpeg || 'ffmpeg', [...args, '-f', 'null', '-'], processLimits)
      await execute(
        opt.ffmpeg || 'ffmpeg',
        [
          ...args,
          '-map_metadata',
          '-1',
          '-map_chapters',
          '-1',
          '-c:v',
          'copy',
          '-movflags',
          '+faststart',
          output,
        ],
        processLimits,
      )
      return { path: output, meta: await probe(output, opt) }
    }
    const image = sharp(readFileSync(path), { limitInputPixels: 25000000, failOn: 'warning' })
    const data = await image.metadata()
    requireThat(
      ['jpeg', 'png', 'webp'].includes(data.format) &&
        (!data.pages || data.pages === 1) &&
        (!mime || mime === 'image/' + data.format),
      'format',
    )
    const meta = { width: data.width, height: data.height, duration: 0 }
    if (!mime) return { path, meta }
    const output = path + extname(slot)
    const info = await image
      .rotate()
      .resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true })
      .toFile(output)
    return { path: output, meta: { width: info.width, height: info.height, duration: 0 } }
  } catch {
    throw new Fault(400, 'format')
  }
}

export async function seed(s: Store, source: string, opt: Options, rights: string) {
  reconcile(s)
  if (edition(s)) return edition(s)
  requireThat(rights.trim(), 'rights')
  const prepared: (Awaited<ReturnType<typeof processFile>> & { file: string })[] = []
  for (const file of files) {
    const path = join(source, file)
    requireThat(statSync(path).size <= (file === files[1] ? 50 : 10) * MB, 'size')
    prepared.push({ file, ...(await processFile(path, file, opt)) })
  }
  const changes = s.tx(() =>
    Object.fromEntries(
      prepared.map((item) => [
        item.file,
        saveAsset(s, item.file, item.path, 'operator', item.meta, opt),
      ]),
    ),
  )
  return publish(s, 'operator', { version: 0, confirm: true, changes, rights }).version
}

export function mediaRoutes(app: FastifyInstance, s: Store, opt: Options) {
  const route = '/api/admin/media'
  const types = ['image/jpeg', 'image/webp', 'image/png', 'video/mp4']
  app.addContentTypeParser(types, (req, stream, done) => {
    if (req.routeOptions.url !== route) return done(new Fault(415, 'format'))
    done(null, stream)
  })
  app.get(route, async (req) => {
    s.audit(req.member.name, 'media')
    return library(s, opt)
  })
  app.get<{ Params: { id: string } }>(route + '/:id', async (req, reply) => {
    const asset = s.one('SELECT * FROM assets WHERE id=?', req.params.id)
    requireThat(asset, 'missing', 404)
    s.audit(req.member.name, 'preview', asset.id)
    const type =
      asset.slot === files[1] ? 'video/mp4' : asset.slot.endsWith('jpg') ? 'image/jpeg' : 'image/webp'
    return serveFile(reply, join(mediaDir(s), 'private'), asset.digest, type)
  })
  let busy = false
  app.post<{ Querystring: { slot: string } }>(route, async (req) => {
    const slot = req.query.slot
    requireThat(files.includes(slot) && req.body instanceof Readable, 'slot')
    requireThat(!busy, 'busy', 429)
    const max = slot === files[1] ? 50 * MB : 10 * MB
    space(s, opt, max * 2)
    const root = join(mediaDir(s), 'work')
    mkdirSync(root, { recursive: true, mode: 0o700 })
    const tmp = mkdtempSync(join(root, 'job-'))
    busy = true
    try {
      const path = join(tmp, 'upload')
      const mime = req.headers['content-type'] || ''
      requireThat(types.includes(mime), 'format')
      const expected = Number(req.headers['content-length'])
      requireThat(expected > 0 && expected <= max, 'size', 413)
      let size = 0
      const guard = new Transform({
        transform(data, _, cb) {
          size += data.length
          if (size > expected) cb(new Fault(413, 'size'))
          else cb(null, data)
        },
      })
      await pipeline(req.body, guard, createWriteStream(path, { flags: 'wx', mode: 0o600 }))
      requireThat(size === expected, 'incomplete')
      const output = await processFile(path, slot, opt, mime)
      return s.tx(() => {
        requireThat(
          s.one(
            "SELECT 1 FROM users JOIN sessions ON name=user WHERE enabled AND name=? AND role='admin' AND csrf=? AND expires>?",
            req.member.name,
            req.member.csrf,
            Date.now(),
          ),
          'forbidden',
          403,
        )
        const id = saveAsset(s, slot, output.path, req.member.name, output.meta, opt)
        s.audit(req.member.name, 'upload', id)
        return { id }
      })
    } finally {
      busy = false
      rmSync(tmp, { recursive: true, force: true, maxRetries: 3 })
    }
  })
  app.post(route + '/publish', async (req) => publish(s, req.member.name, req.body))
}
