import type { FastifyInstance } from 'fastify'
import { Fault, type Store, type Options, requireThat, payload } from './store.js'
import { receive } from './inbox.js'
import { listInquiries } from './inquiry-list.js'
import { getInquiry, updateInquiry } from './inquiry-record.js'
import { customerRoutes } from './customers.js'
import { visible } from './access.js'

type ByReference = { Params: { ref: string } }

export function inquiryRoutes(
  app: FastifyInstance,
  store: Store,
  options: Options & { onsite?: boolean },
) {
  if (!options.adminOnly && options.onsite !== false)
    app.post('/api/inquiries', async (req) => {
      if (options.paused) throw new Fault(503, 'paused')
      return receive(store, options, req.body)
    })

  const root = '/api/admin/inquiries'
  app.get(root, async (req) => {
    const [scope, assign] = await Promise.all([
      req.access.list('inquiry'),
      req.access.list('inquiry', 'assign'),
    ])
    requireThat(scope, 'unauthorized', 401)
    req.access.validate()
    return listInquiries(store, req.member, req.query, scope, !!assign?.all)
  })
  app.get<ByReference>(root + '/:ref', async (req) => {
    const { ref } = req.params
    const customers = await req.access.list('customer')
    await req.access.record('inquiry', ref)
    return store.tx(() => {
      req.access.validate()
      return getInquiry(store, req.member, ref, visible(customers, req.member.name, 'c.'))
    })
  })
  app.post<ByReference>(root + '/:ref', async (req) => {
    const body = payload(req.body)
    const { ref } = req.params
    const edit = ['status', 'note', 'due'].some((field) => Object.hasOwn(body, field))
    const { next, move } = await req.access.record('inquiry', ref, edit, body)
    requireThat(move || edit)
    return store.tx(() => {
      req.access.validate()
      return updateInquiry(store, req.member, ref, body, next, move, options, edit)
    })
  })
  app.post<ByReference>(root + '/:ref/retry', async (req) => {
    await req.access.record('inquiry', req.params.ref, false, undefined, true)
    req.access.validate()
    throw new Fault(409, 'notifications_disabled')
  })
  customerRoutes(app, store, options)
}
