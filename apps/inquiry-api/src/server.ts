import { existsSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { FastifyInstance } from 'fastify'
import { Store, requireThat, type Options } from './store.js'
import { application } from './app.js'
import { deliver } from './inbox.js'
import { replay } from './recovery.js'
import { reconcile, directory, active } from './library.js'
import { files } from './slots.js'
import { serveFile } from './files.js'

export function config(): Options {
  const env = process.env
  const origin = env.SITE_ORIGIN || 'http://localhost:4175'
  requireThat(/^https?:\/\//.test(origin), 'origin')
  const url = new URL(origin)
  requireThat(
    url.origin === origin && (url.protocol === 'https:' || url.hostname === 'localhost'),
    'origin',
  )
  const days = Number(env.PUBLIC_RETENTION_DAYS || 180),
    notice = env.PUBLIC_NOTICE_VERSION || 'preview'
  requireThat(Number.isSafeInteger(days) && days > 0, 'retention')
  if (url.protocol === 'https:')
    requireThat(
      env.PUBLIC_RETENTION_DAYS &&
        env.DATA_DIR &&
        isAbsolute(env.DATA_DIR) &&
        notice.trim() &&
        notice !== 'preview',
      'production_settings',
    )
  const hook = env.FEISHU_HOOK
  if (hook) {
    const target = new URL(hook)
    requireThat(
      target.origin === 'https://open.feishu.cn' &&
        !target.username &&
        !target.password &&
        target.pathname.startsWith('/open-apis/bot/v2/hook/') &&
        url.protocol === 'https:',
      'hook',
    )
  }
  requireThat(!env.INQUIRY_WRITES || ['on', 'off'].includes(env.INQUIRY_WRITES), 'writes')
  return {
    paused: env.INQUIRY_WRITES === 'off',
    origin,
    days,
    notice,
    hook,
    deliveryKey: env.FEISHU_SIGNING_KEY,
    ffmpeg: env.FFMPEG || undefined,
    ffprobe: env.FFPROBE || undefined,
  }
}

// Only the local preview serves frontend bundles. Production uses Nginx.
export function preview(app: FastifyInstance, s: Store, site = 'release/site') {
  for (const file of files)
    app.get('/media/' + file, async (_, reply) => {
      const id = active(s)
      requireThat(id, 'missing', 404)
      return serveFile(reply, directory(s, id), file)
    })
  for (const file of ['index.html', 'main.js', 'main.css']) {
    app.get('/admin/' + (file === 'index.html' ? '' : file), async (_, reply) =>
      serveFile(reply, resolve('../admin/dist'), file),
    )
  }
  app.get('/*', async (req, reply) => {
    const path = (req.params as { '*': string })['*']
    if (path.startsWith('api/') || path.startsWith('media/') || path.startsWith('admin/'))
      return reply.code(404).send()
    const page = path.replace(/\/$/, '')
    const file = ['', 'inquiry', 'privacy', 'about', 'tech', 'products'].includes(page)
      ? (page ? page + '/' : '') + 'index.html'
      : path
    return serveFile(reply, resolve(site), file)
  })
}
export async function start() {
  const opt = config(),
    root = resolve(process.env.DATA_DIR || 'state')
  requireThat(
    existsSync(join(root, 'site.sqlite')) && !existsSync(join(root, 'ISOLATED')),
    'initialize_or_verify_restore_first',
  )
  const db = new Store(root)
  replay(db)
  reconcile(db)
  db.ready()
  requireThat(active(db), 'seed_media_first')
  const app = application(db, opt)
  if (opt.origin.startsWith('http://localhost:')) preview(app, db)
  let worker: Promise<unknown> | undefined
  const timer = setInterval(() => {
    if (!worker && opt.hook)
      worker = deliver(db, opt)
        .catch(() => app.log.error('delivery'))
        .finally(() => {
          worker = undefined
        })
  }, 3000)
  app.addHook('onClose', async () => {
    clearInterval(timer)
    await worker
    db.close()
  })
  const stop = () => void app.close()
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  console.log(await app.listen({ port: Number(process.env.PORT || 4175), host: '127.0.0.1' }))
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  await start().catch(() => {
    console.error('startup_failed')
    process.exitCode = 1
  })
