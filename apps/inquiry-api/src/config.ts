import { alertConfig } from './alerts.js'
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
  const adminOnly = env.SITE_AUDIENCE === 'admin'
  const visitorOnly = env.SITE_AUDIENCE === 'visitor'
  requireThat(!env.SITE_AUDIENCE || adminOnly || visitorOnly, 'audience')
  if (visitorOnly)
    requireThat(
      !env.IAM_CLIENT_ID &&
        !env.IAM_CLIENT_SECRET &&
        !env.IAM_PLATFORM_TENANT_ID &&
        !env.IAM_ISSUER,
      'iam_settings',
    )
  if (adminOnly) {
    const site = env.PUBLIC_SITE_ORIGIN
    requireThat(
      site &&
        site !== origin &&
        site.startsWith('https://') &&
        new URL(site).origin === site &&
        origin.startsWith('https://'),
      'site_origin',
    )
  }
  const days = Number(env.PUBLIC_RETENTION_DAYS || 180),
    notice = env.PUBLIC_NOTICE_VERSION || 'preview'
  requireThat(Number.isSafeInteger(days) && days > 0, 'retention')
  if (url.protocol === 'https:' || env.PUBLIC_RELEASE === 'yes')
    requireThat(
      url.protocol === 'https:' &&
        env.PUBLIC_RELEASE === 'yes' &&
        env.PUBLIC_APPROVED === 'yes' &&
        (adminOnly || env.PUBLIC_SITE_ORIGIN === origin) &&
        env.PUBLIC_INQUIRY_MODE &&
        /^[a-zA-Z0-9._-]{1,64}$/.test(notice) &&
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
  requireThat(
    adminOnly || !env.PUBLIC_SITE_ORIGIN || env.PUBLIC_SITE_ORIGIN === origin,
    'site_origin',
  )
  return {
    adminOnly,
    visitorOnly,
    alerts: alertConfig(env, origin),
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
