import send from '@fastify/send'
import type { FastifyReply } from 'fastify'
import { Fault } from './store.js'

// Used only for authenticated drafts and the local preview. Range requests stay streamed.
export async function serveFile(reply: FastifyReply, root: string, path: string, mime?: string) {
  const result = await send(reply.request.raw, encodeURI(path), {
    root,
    dotfiles: 'deny',
    index: false,
    cacheControl: false,
    etag: false,
    lastModified: false,
    contentType: !mime,
  })
  if (result.type !== 'file') {
    result.stream.destroy()
    throw new Fault(result.statusCode === 416 ? 416 : 404, 'missing')
  }
  reply
    .code(result.statusCode)
    .headers(result.headers)
    .header('Cache-Control', 'no-store')
    .header('X-Content-Type-Options', 'nosniff')
  if (mime) reply.type(mime)
  return reply.send(result.stream)
}
