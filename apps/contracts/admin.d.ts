// Type-only contract between the same-origin admin client and inquiry service.
export type Member = {
  name: string
  role: 'admin' | 'staff'
  csrf: string
  canUpdate: boolean
  canMedia: boolean
}

export type InquiryView = 'total' | 'pending' | 'mine' | 'overdue'
export type InquiryStatus = '待处理' | '已联系' | '跟进中' | '已归档' | '无效'

type Assignment = {
  status: InquiryStatus
  owner: string | null
  due: number | null
}

type Inquiry = Assignment & {
  ref: string
  company: string
  created: number
  topic: string
  source: string
  state: string | null
}

export type InquirySummary = Inquiry & { masked: string }

export type InquiryList = {
  rows: InquirySummary[]
  total: number
  counts: Record<InquiryView, number>
  states: InquiryStatus[]
  owners: string[]
  sources: Record<string, string>
}

export type FollowUp = Assignment & {
  ref: string
  actor: string
  at: number
  note: string
}

export type InquiryDetail = Inquiry & {
  name: string
  industry: string
  contact: string
  message: string
  history: FollowUp[]
  version: number
  original_source?: string | null
  batch?: string
  notice: string | null
  consent: number | null
  attempt: number | null
  next: number | null
}

export type Asset = {
  id: string
  slot: string
  digest: string
  size: number
  width: number
  height: number
  duration: number
  actor: string
  created: number
}

export type Manifest = Record<string, string>

export type Edition = {
  id: number
  parent: number
  actor: string
  rights: string
  created: number
  manifest: Manifest
}

export type MediaLibrary = {
  slots: string[][]
  version: number
  manifest: Manifest
  assets: Asset[]
  history: Edition[]
  quota: number
}
