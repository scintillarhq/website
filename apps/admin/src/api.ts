import type { Member } from '../../contracts/admin'
import { createRequest } from './http.ts'
import { inquiryRequests } from './inquiries/api.ts'
import { mediaRequests } from './media/api.ts'

export { errorMessage } from './http.ts'
export { previewUrl } from './media/api.ts'
export { login, restoreMember } from './session/api.ts'

export function createAdminApi(
  { name, role, csrf, canMedia, canUpdate }: Member,
  expire: () => void,
) {
  const request = createRequest({ csrf, expire })
  return {
    name,
    role,
    canMedia,
    canUpdate,
    logout: () => request('logout', { data: {} }),
    ...inquiryRequests(request),
    ...mediaRequests(request),
  }
}

export type AdminApi = ReturnType<typeof createAdminApi>
