// Type-only contract between the same-origin admin client and inquiry service.
export type Member = {
  name: string
  role: 'admin' | 'staff'
  csrf: string
  canUpdate: boolean
  canMedia: boolean
  canRead: boolean
  canCustomers: boolean
  canEditCustomers: boolean
  canAssignCustomers: boolean
  canAlerts: boolean
}

export type InquiryView = 'total' | 'pending' | 'mine' | 'overdue' | 'assigned'
export type InquiryStatus = '待处理' | '已联系' | '跟进中' | '已归档' | '无效'

type Assignment = {
  status: InquiryStatus
  owner: string | null
  department: string | null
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
  previous_owner: string | null
  previous_department: string | null
  ref: string
  actor: string
  at: number
  note: string
}

export type InquiryDetail = Inquiry & {
  link?: { customer: string; name: string; contact: string | null }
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

export type Customer = {
  id: string
  name: string
  owner: string | null
  department: string | null
  archived: number
  expires: number
  version: number
}
export type Contact = {
  id: string
  name: string
  contact: string
  basis: string
  source: string
  version: number
  expires: number
}
export type Customers = { rows: Customer[]; owners: string[]; total: number }
export type CustomerDetail = Customer & {
  contacts: Contact[]
  inquiries?: Pick<Inquiry, 'ref' | 'status' | 'created' | 'due' | 'topic'>[]
}

export type AlertKind = 'new_inquiry' | 'follow_up'
export type Rule = {
  id: string
  version: number
  kind: AlertKind
  source: string
  principal: string | null
  enabled: number
}
export type AlertSettings = {
  mode: 'off' | 'simulate' | 'live'
  paused: number
  generation: number
  configured: boolean
  recipients: { principal: string; verified: number | null; expires: number; version: number }[]
  rules: Rule[]
  events: {
    id: string
    kind: AlertKind
    state: string
    reason: string
    attempt: number
    due: number
    mode: string
  }[]
  sources: Record<string, string>
}
