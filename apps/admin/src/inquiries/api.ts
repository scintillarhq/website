import type { InquiryDetail, InquiryList, InquiryView } from '../../../contracts/admin'
import type { Request } from '../http'

type FollowUpInput = {
  version: number
  owner: string | null
  status: string
  note: string
  due: number | null
}

const inquiryPath = (ref: string) => 'inquiries/' + encodeURIComponent(ref)

export function inquiryRequests(request: Request) {
  return {
    list(view: InquiryView, page: number, filters: string, signal: AbortSignal) {
      const query = new URLSearchParams(filters)
      query.set('view', view)
      query.set('page', String(page))
      return request<InquiryList>('inquiries?' + query, { signal })
    },
    detail: (ref: string, signal?: AbortSignal) =>
      request<InquiryDetail>(inquiryPath(ref), { signal }),
    followUp: (ref: string, data: FollowUpInput) => request(inquiryPath(ref), { data }),
  }
}
