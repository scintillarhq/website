import { verifySite } from './site-check.js'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Store, requireThat } from './store.js'
import { application } from './app.js'
import { config, dataRoot } from './config.js'
import { preview } from './preview.js'
import { replay } from './recovery.js'
import { reconcile, active } from './library.js'

export async function start() {
  const opt = config()
  if (opt.release)
    verifySite(
      { ...opt, origin: process.env.PUBLIC_SITE_ORIGIN! },
      process.env.SITE_STATIC_ROOT || (opt.onsite ? '../site' : '../legacy'),
    )
  const root = dataRoot()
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
  if (opt.origin.startsWith('http://localhost:'))
    preview(app, db, opt.onsite ? 'release/site' : 'release/legacy')
  app.addHook('onClose', async () => {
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
