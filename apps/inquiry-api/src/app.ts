import type { StaffIAM } from './accounts.js'
import Fastify from 'fastify'
import cookie from '@fastify/cookie'

import { alertRoutes } from './alerts.js'
import { mediaRoutes } from './media-routes.js'
import { Fault, type Store, type Options } from './store.js'
import { authenticate } from './auth.js'
import { inquiryRoutes } from './inquiry-routes.js'
import { discovery, type Discovery } from './discovery.js'

function publicFailure(error: Error & { statusCode?: number }) {
  if (error instanceof Fault) return { status: error.status, code: error.message }
  const status = error.statusCode
  if (status && status >= 400 && status < 500) return { status, code: 'invalid' }
  return { status: 503, code: 'unavailable' }
}

export function application(store: Store, options: Options & Discovery & { iam?: StaffIAM }) {
  const app = Fastify({
    bodyLimit: 16384,
    trustProxy: 'loopback',
    requestTimeout: 90000,
    logger: false,
  })
  app.register(cookie)
  app.setErrorHandler((error: Error & { statusCode?: number }, req, reply) => {
    const { status, code } = publicFailure(error)
    if (status === 401 || status === 403 || status === 429 || req.access) {
      try {
        const id =
          (req.params as { id?: string; ref?: string })?.id || (req.params as { ref?: string })?.ref
        store.audit(
          req.member?.name || 'anonymous',
          'reject',
          id && /^[a-f0-9-]{36}$/i.test(id) ? id : '',
          'denied',
        )
      } catch {
        // Throwing from this handler would expose the storage exception via Fastify's fallback.
        return reply.code(503).send({ error: 'unavailable' })
      }
    }
    return reply.code(status).send({ error: code })
  })
  app.setNotFoundHandler((_, reply) => reply.code(404).send({ error: 'missing' }))
  if (options.visitorOnly)
    app.addHook('onRequest', async (req) => {
      if (req.routeOptions.url?.startsWith('/api/admin/')) throw new Fault(404, 'missing')
    })
  authenticate(app, store, options)
  if (!options.adminOnly)
    for (const { path, type, body } of discovery(options)) {
      app.get(path, async (_, reply) => reply.type(type + '; charset=utf-8').send(body))
    }
  app.get('/ready', async (req) => {
    if (!['127.0.0.1', '::1'].includes(req.ip)) throw new Fault(404, 'missing')
    store.ready()
    return { ok: true }
  })
  inquiryRoutes(app, store, options)
  alertRoutes(app, store, options)
  mediaRoutes(app, store, options)
  return app
}
