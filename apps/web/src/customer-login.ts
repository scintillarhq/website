import { publicOrigin } from '../../inquiry-api/src/discovery.ts'

export function customerLoginUrl(origin: string | undefined, release: boolean) {
  const value = publicOrigin('PUBLIC_IAM_ORIGIN', origin, release)
  return value ? value + '/' : undefined
}
