import type { FastifyInstance } from 'fastify'
import type { Asset } from '../../contracts/admin.js'
import { join } from 'node:path'
import { serveFile } from './files.js'
import { type Store, Fault, requireThat, type Options } from './store.js'
import { files } from './slots.js'
import { library, publish } from './library.js'
import { mediaDir } from './assets.js'
import { createUploader, uploadTypes } from './media.js'

export function mediaRoutes(app: FastifyInstance, store: Store, options: Options) {
  const route = '/api/admin/media'
  const upload = createUploader(store, options)
  app.addContentTypeParser(uploadTypes, (req, stream, done) => {
    if (req.routeOptions.url !== route) return done(new Fault(415, 'format'))
    done(null, stream)
  })
  app.get(route, async (req) => {
    store.audit(req.member.name, 'media')
    return library(store, options)
  })
  app.get<{ Params: { id: string } }>(route + '/:id', async (req, reply) => {
    const asset = store.one<Pick<Asset, 'id' | 'slot' | 'digest'>>(
      'SELECT id,slot,digest FROM assets WHERE id=?',
      req.params.id,
    )
    requireThat(asset, 'missing', 404)
    store.audit(req.member.name, 'preview', asset.id)
    const mime =
      asset.slot === files[1]
        ? 'video/mp4'
        : asset.slot.endsWith('jpg')
          ? 'image/jpeg'
          : 'image/webp'
    return serveFile(reply, join(mediaDir(store), 'private'), asset.digest, mime)
  })
  app.post<{ Querystring: { slot: string } }>(route, async (req) =>
    upload(
      req.member,
      {
        slot: req.query.slot,
        body: req.body,
        mime: req.headers['content-type'] || '',
        length: Number(req.headers['content-length']),
      },
      req.reauthorize,
    ),
  )
  app.post(route + '/publish', async (req) => publish(store, req.member.name, req.body))
}
