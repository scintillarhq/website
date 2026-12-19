import Fastify from 'fastify'
import cookie from '@fastify/cookie'

import { mediaRoutes } from './media.js'
import { Fault, Store, type Options } from './store.js'
import { authenticate } from './auth.js'
import { receive } from './inbox.js'
import { work } from './work.js'
export function application(store: Store, options: Options) {
  const app = Fastify({ bodyLimit: 16384, trustProxy: 'loopback', requestTimeout: 90000, logger: false })
  app.register(cookie)
  app.setErrorHandler((error: Error & { statusCode?: number }, req, reply) => {
    const status =
      error instanceof Fault
        ? error.status
        : error.statusCode && error.statusCode >= 400 && error.statusCode < 500
          ? error.statusCode
          : 503
    if (status === 403 || status === 429)
      store.audit(req.member?.name || 'anonymous', 'reject', '', 'denied')
    reply
      .code(status)
      .send({
        error: error instanceof Fault ? error.message : status === 503 ? 'unavailable' : 'invalid',
      })
  })
  app.setNotFoundHandler((_, reply) => reply.code(404).send({ error: 'missing' }))
  authenticate(app, store, options)
  app.get('/ready', async (req) => {
    if (!['127.0.0.1', '::1'].includes(req.ip)) throw new Fault(404, 'missing')
    store.ready()
    return { ok: true }
  })
  app.post('/api/inquiries', async (req) => {
    if (options.paused) throw new Fault(503, 'paused')
    return receive(store, options, req.body)
  })
  work(app, store)

  mediaRoutes(app, store, options)
  return app
}
