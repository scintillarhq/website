import type { FastifyInstance } from 'fastify'
import { Fault, type Store, type Options } from './store.js'
import { receive } from './inbox.js'
import { listInquiries } from './inquiry-list.js'
import { getInquiry, updateInquiry, rejectRetry } from './inquiry-record.js'

type ByReference = { Params: { ref: string } }

export function inquiryRoutes(
  app: FastifyInstance,
  store: Store,
  options: Options & { onsite?: boolean },
) {
  if (options.onsite !== false)
    app.post('/api/inquiries', async (req) => {
      if (options.paused) throw new Fault(503, 'paused')
      return receive(store, options, req.body)
    })

  const root = '/api/admin/inquiries'
  app.get(root, async (req) => listInquiries(store, req.member, req.query))
  app.get<ByReference>(root + '/:ref', async (req) => getInquiry(store, req.member, req.params.ref))
  app.post<ByReference>(root + '/:ref', async (req) =>
    updateInquiry(store, req.member, req.params.ref, req.body),
  )
  app.post<ByReference>(root + '/:ref/retry', async (req) =>
    rejectRetry(store, req.member, req.params.ref),
  )
}
