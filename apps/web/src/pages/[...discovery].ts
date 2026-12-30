import type { APIRoute } from 'astro'
import { discovery } from '../../../inquiry-api/src/discovery'
import { notice, onsite } from '../site'

export function getStaticPaths() {
  const env = import.meta.env
  const release = env.PUBLIC_RELEASE === 'yes'
  return discovery({
    origin: env.PUBLIC_SITE_ORIGIN || (release ? '' : 'http://localhost:4321'),
    publicIAM: env.PUBLIC_IAM_ORIGIN,
    objectStore: env.PUBLIC_OBJECTSTORE_ORIGIN,
    notice,
    onsite,
    release,
  }).map(({ path, type, body }) => ({
    params: { discovery: path.slice(1) },
    props: { type, body },
  }))
}

export const GET: APIRoute = ({ props }) =>
  new Response(props.body, { headers: { 'Content-Type': props.type + '; charset=utf-8' } })
