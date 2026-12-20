export type Member = { name: string; role: 'admin' | 'staff'; csrf: string }
export type Entry = {
  name: string
  ref: string
  masked: string
  company: string
  created: number
  topic: string
  industry: string
  status: string
  owner: string | null
  source: string
  contact: string
  message: string
  history: EventItem[]
  due: number | null
  version: number
  state: string | null
  original_source?: string
  notice: string | null
  consent: number | null
}
export type EventItem = Pick<Entry, 'owner' | 'status' | 'due'> & {
  note: string
  at: number
  actor: string
}
export type List = {
  rows: Entry[]
  total: number
  counts: Record<string, number>
  states: string[]
  owners: string[]
  sources: Record<string, string>
}
export type Asset = {
  id: string
  slot: string
  digest: string
  width: number
  height: number
  size: number
  duration: number
  created: number
}
export type Edition = {
  id: number
  rights: string
  created: number
  actor: string
  manifest: Record<string, string>
}
export type Library = {
  slots: string[][]
  version: number
  manifest: Record<string, string>
  assets: Asset[]
  history: Edition[]
  quota: number
}
const errors: Record<string, string> = {
  conflict: '记录已更新，请刷新后重试',
  format: '请检查文件格式、编码和尺寸',
  space: '剩余空间不足，请联系管理员',
  login: '账号、密码或动态码不正确',
  busy: '服务繁忙，请稍候',
  missing: '记录不存在或无法访问',
  pair: '更换视频时需要同时确认海报',
  slot: '媒体位置不匹配',
  size: '文件大小超出限制',
  invalid: '请检查输入内容',
}
export const date = (n: number | null) =>
  n ? new Date(n).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) : '—'
export const size = (n: number) => (n / 1048576).toFixed(2) + ' MiB'
export const preview = (id: string) => '/api/admin/media/' + id
let csrf = ''
export async function api<T>(route: string, data?: object): Promise<T> {
  const file = data instanceof File
  const res = await fetch('/api/admin/' + route, {
    method: data ? 'POST' : 'GET',
    headers: data ? { 'Content-Type': file ? data.type : 'application/json', 'X-CSRF-Token': csrf } : {},
    body: data ? (file ? data : JSON.stringify(data)) : undefined,
    cache: 'no-store',
  })
  if (res.status === 401) window.dispatchEvent(new Event('expired'))
  const result = await res.json()
  if (!res.ok)
    throw Error(
      errors[result.error] ||
        (res.status === 429
          ? '操作过于频繁，请稍后重试'
          : res.status === 403
            ? '没有权限'
            : '请求失败，请稍后重试'),
    )
  if (result.csrf) csrf = result.csrf
  return result
}
