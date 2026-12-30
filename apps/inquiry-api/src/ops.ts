import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setPolicy } from './alerts.js'
import { dispatch, reconcileAlerts } from './alert-worker.js'
import { Fault, Store, requireThat, str } from './store.js'
import { config, dataRoot } from './config.js'
import { seed } from './media.js'
import { ingest } from './import.js'
import { eraseEntity, erase, expire, initializeJournal, restore, snapshot } from './recovery.js'

async function run() {
  const [cmd, a, b, c] = process.argv.slice(2)
  const opt = config()
  const root = dataRoot()
  if (cmd === 'restore') return restore(a, b, c, opt.days)
  requireThat(cmd === 'seed' || existsSync(join(root, 'site.sqlite')), 'initialize_first')
  const db = new Store(root, cmd === 'preview-import' || cmd === 'preflight', cmd === 'migrate')
  try {
    switch (cmd) {
      case 'migrate':
      case 'preflight':
        return db.preflight()
      case 'alerts':
        return setPolicy(db, opt.alerts, a)
      case 'dispatch':
        requireThat(opt.alerts && opt.iam, 'disabled')
        await dispatch(db, opt.alerts, opt.iam)
        return { ok: true }
      case 'reconcile':
        requireThat(opt.alerts, 'disabled')
        return await reconcileAlerts(db, opt.alerts)
      case 'seed': {
        const version = await seed(db, a, opt, str(b, 240))
        initializeJournal(db)
        return { version }
      }
      case 'preview-import':
      case 'import':
        return ingest(db, a, readFileSync(b, 'utf8'), cmd === 'import')
      case 'erase':
        return erase(db, a)
      case 'erase-entity':
        return eraseEntity(db, a, b)
      case 'expire':
        return expire(db, opt.days)
      case 'backup':
        return await snapshot(db, a)
      default:
        throw new Fault(400, 'unknown_command')
    }
  } finally {
    db.close()
  }
}
run()
  .then((result) => console.log(JSON.stringify(result)))
  .catch((error) => {
    console.error(error instanceof Fault ? error.message : 'operation_failed')
    process.exitCode = 1
  })
