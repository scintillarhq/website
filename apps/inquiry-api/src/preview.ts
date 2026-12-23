import { resolve } from 'node:path'
import type { FastifyInstance } from 'fastify'
import { requireThat, type Store } from './store.js'
import { directory, active } from './library.js'
import { files } from './slots.js'
import { serveFile } from './files.js'

// Only the local preview serves frontend bundles. Production uses Nginx.
export function preview(app: FastifyInstance, store: Store, site = 'release/site') {
  for (const file of files)
    app.get('/media/' + file, async (_, reply) => {
      const id = active(store)
      requireThat(id, 'missing', 404)
      return serveFile(reply, directory(store, id), file)
    })
  for (const file of ['index.html', 'main.js', 'main.css']) {
    app.get('/admin/' + (file === 'index.html' ? '' : file), async (_, reply) =>
      serveFile(reply, resolve('../admin/dist'), file),
    )
  }
  app.get<{ Params: { '*': string } }>('/*', async (req, reply) => {
    const path = req.params['*']
    if (path.startsWith('api/') || path.startsWith('media/') || path.startsWith('admin/'))
      return reply.code(404).send()
    const page = path.replace(/\/$/, '')
    const file = ['', 'inquiry', 'privacy', 'about', 'tech', 'products'].includes(page)
      ? (page ? page + '/' : '') + 'index.html'
      : path
    return serveFile(reply, resolve(site), file)
  })
}
