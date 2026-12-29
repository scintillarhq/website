import { customerLoginUrl } from './customer-login'

const env = import.meta.env
export const customerLogin = customerLoginUrl(env.PUBLIC_IAM_ORIGIN, env.PUBLIC_RELEASE === 'yes')
export const onsite = env.PUBLIC_INQUIRY_MODE === 'onsite'
export const media = (path: string) => (onsite ? '/media' + path : path)
export const icp = env.PUBLIC_ICP?.trim() ?? '粤ICP备2026217751号-1'
export const police = env.PUBLIC_POLICE_ID?.trim()
export const notice = env.PUBLIC_NOTICE_VERSION?.trim() || 'preview'
export const retention = Number(env.PUBLIC_RETENTION_DAYS || 180)
export const approved = env.PUBLIC_APPROVED === 'yes'

if (env.PUBLIC_INQUIRY_MODE && !['legacy', 'onsite'].includes(env.PUBLIC_INQUIRY_MODE))
  throw Error('Invalid PUBLIC_INQUIRY_MODE')
if (police && !/^\d{10,25}$/.test(police)) throw Error('Invalid PUBLIC_POLICE_ID')
if (!Number.isSafeInteger(retention) || retention < 1) throw Error('Invalid PUBLIC_RETENTION_DAYS')
if (env.PUBLIC_RELEASE === 'yes') {
  if (!icp || !/ICP备\d+号-\d+/.test(icp)) throw Error('Missing verified PUBLIC_ICP')
  if (onsite && (!approved || notice === 'preview' || !env.PUBLIC_RETENTION_DAYS))
    throw Error('Missing approved notice and retention')
}
