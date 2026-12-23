import { execFile } from 'node:child_process'
import { openSync, readFileSync, readSync, closeSync } from 'node:fs'
import { extname } from 'node:path'
import { promisify } from 'node:util'
import sharp from 'sharp'
import { Fault, requireThat, type Options } from './store.js'
import { files } from './slots.js'

const execute = promisify(execFile)
const processLimits = {
  timeout: 35000,
  maxBuffer: 64 * 1024,
  windowsHide: true,
  killSignal: 'SIGKILL' as const,
}

async function probe(path: string, options: Options) {
  const handle = openSync(path, 'r')
  const header = Buffer.alloc(12)
  try {
    readSync(handle, header)
  } finally {
    closeSync(handle)
  }
  requireThat(header.toString('ascii', 4, 8) === 'ftyp', 'format')
  const { stdout } = await execute(
    options.ffprobe || 'ffprobe',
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

async function processVideo(path: string, options: Options, mime?: string) {
  const meta = await probe(path, options)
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
  await execute(options.ffmpeg || 'ffmpeg', [...args, '-f', 'null', '-'], processLimits)
  await execute(
    options.ffmpeg || 'ffmpeg',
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
  return { path: output, meta: await probe(output, options) }
}

async function processImage(path: string, slot: string, mime?: string) {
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
}

export async function processFile(path: string, slot: string, options: Options, mime?: string) {
  try {
    if (slot === files[1]) return await processVideo(path, options, mime)
    return await processImage(path, slot, mime)
  } catch {
    throw new Fault(400, 'format')
  }
}
