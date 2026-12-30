import { staffConfig, type StaffIAM } from './accounts.js'
import { isAbsolute, resolve } from 'node:path'
import { requireThat, type Options } from './store.js'
import type { Discovery } from './discovery.js'

export function config(
  env: NodeJS.ProcessEnv = process.env,
): Options & Discovery & { iam?: StaffIAM } {
  const origin = env.SITE_ORIGIN || 'http://localhost:4175'
  requireThat(/^https?:\/\//.test(origin), 'origin')
  const url = new URL(origin)
  requireThat(
    url.origin === origin && (url.protocol === 'https:' || url.hostname === 'localhost'),
    'origin',
  )
  const days = Number(env.PUBLIC_RETENTION_DAYS || 180),
    notice = env.PUBLIC_NOTICE_VERSION || 'preview'
  requireThat(Number.isSafeInteger(days) && days > 0, 'retention')
  if (url.protocol === 'https:')
    requireThat(
      env.PUBLIC_RETENTION_DAYS &&
        env.DATA_DIR &&
        isAbsolute(env.DATA_DIR) &&
        notice.trim() &&
        notice !== 'preview',
      'production_settings',
    )
  requireThat(!env.INQUIRY_WRITES || ['on', 'off'].includes(env.INQUIRY_WRITES), 'writes')
  requireThat(
    !env.PUBLIC_INQUIRY_MODE || ['onsite', 'legacy'].includes(env.PUBLIC_INQUIRY_MODE),
    'mode',
  )
  requireThat(!env.PUBLIC_SITE_ORIGIN || env.PUBLIC_SITE_ORIGIN === origin, 'site_origin')
  return {
    iam: staffConfig(env, origin),
    onsite: env.PUBLIC_INQUIRY_MODE !== 'legacy',
    publicIAM: env.PUBLIC_IAM_ORIGIN,
    objectStore: env.PUBLIC_OBJECTSTORE_ORIGIN,
    release: url.protocol === 'https:' || env.PUBLIC_RELEASE === 'yes',
    paused: env.INQUIRY_WRITES === 'off',
    origin,
    days,
    notice,
    ffmpeg: env.FFMPEG || undefined,
    ffprobe: env.FFPROBE || undefined,
  }
}

export function dataRoot(env: NodeJS.ProcessEnv = process.env) {
  return resolve(env.DATA_DIR || 'state')
}
