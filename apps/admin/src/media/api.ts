import type { Manifest, MediaLibrary } from '../../../contracts/admin'
import type { Request } from '../http'

type Publication = {
  version: number
  rights: string
  confirm: boolean
} & ({ changes: Manifest; revert?: never } | { revert: number; changes?: never })

export const previewUrl = (id: string) => '/api/admin/media/' + encodeURIComponent(id)

export function mediaRequests(request: Request) {
  return {
    library: (signal?: AbortSignal) => request<MediaLibrary>('media', { signal }),
    upload: (slot: string, data: File) =>
      request<{ id: string }>('media?slot=' + encodeURIComponent(slot), { data }),
    publish: (data: Publication) => request<{ version: number }>('media/publish', { data }),
  }
}
