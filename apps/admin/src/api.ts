import type {
  InquiryDetail,
  InquiryList,
  InquiryView,
  MediaLibrary,
  Member,
  Manifest,
} from '../../contracts/admin'

const errors: Record<string, string> = {
  conflict: '记录已更新，请刷新后重试',
  format: '请检查文件格式、编码和尺寸',
  space: '剩余空间不足，请联系管理员',
  login: '登录已失效，请重试',
  unavailable: '服务暂时不可用，请稍后重试',
  busy: '服务繁忙，请稍候',
  missing: '记录不存在或无法访问',
  pair: '更换视频时需要同时确认海报',
  slot: '媒体位置不匹配',
  size: '文件大小超出限制',
  invalid: '请检查输入内容',
}

const fallback = '请求失败，请稍后重试'

class RequestError extends Error {
  constructor(
    readonly status: number,
    code: unknown,
  ) {
    const message =
      typeof code === 'string' && Object.hasOwn(errors, code) ? errors[code] : undefined
    super(
      message ??
        (status === 429 ? '操作过于频繁，请稍后重试' : status === 403 ? '没有权限' : fallback),
    )
  }
}

export function errorMessage(error: unknown) {
  return error instanceof RequestError ? error.message : fallback
}

type RequestOptions = {
  data?: object
  signal?: AbortSignal
  session?: { csrf: string; expire: () => void }
}

async function request<T>(
  route: string,
  { data, signal, session }: RequestOptions = {},
): Promise<T> {
  const file = data instanceof File
  const response = await fetch('/api/admin/' + route, {
    method: data ? 'POST' : 'GET',
    headers: data
      ? {
          'Content-Type': file ? data.type : 'application/json',
          'X-CSRF-Token': session?.csrf ?? '',
        }
      : {},
    body: data ? (file ? data : JSON.stringify(data)) : undefined,
    cache: 'no-store',
    signal,
  })
  if (response.status === 401) session?.expire()
  if (!response.ok) {
    const failure = await response.json().catch(() => null)
    throw new RequestError(response.status, failure?.error)
  }
  return response.json()
}

export async function restoreMember(signal: AbortSignal) {
  try {
    return await request<Member>('me', { signal })
  } catch (error) {
    if (error instanceof RequestError && error.status === 401) return undefined
    throw error
  }
}

export function login() {
  return request<{ url: string }>('login', { data: {} })
}

export const previewUrl = (id: string) => '/api/admin/media/' + encodeURIComponent(id)

type FollowUpInput = {
  version: number
  owner: string | null
  status: string
  note: string
  due: number | null
}
type Publication = {
  version: number
  rights: string
  confirm: boolean
} & ({ changes: Manifest; revert?: never } | { revert: number; changes?: never })

export function createAdminApi(
  { name, role, csrf, canMedia, canUpdate }: Member,
  expire: () => void,
) {
  const session = { csrf, expire }
  const inquiryPath = (ref: string) => 'inquiries/' + encodeURIComponent(ref)
  return {
    name,
    role,
    canMedia,
    canUpdate,
    logout: () => request('logout', { session, data: {} }),
    list(view: InquiryView, page: number, filters: string, signal: AbortSignal) {
      const query = new URLSearchParams(filters)
      query.set('view', view)
      query.set('page', String(page))
      return request<InquiryList>('inquiries?' + query, { session, signal })
    },
    detail: (ref: string, signal?: AbortSignal) =>
      request<InquiryDetail>(inquiryPath(ref), { session, signal }),
    followUp: (ref: string, data: FollowUpInput) => request(inquiryPath(ref), { session, data }),
    library: (signal?: AbortSignal) => request<MediaLibrary>('media', { session, signal }),
    upload: (slot: string, data: File) =>
      request<{ id: string }>('media?slot=' + encodeURIComponent(slot), { session, data }),
    publish: (data: Publication) =>
      request<{ version: number }>('media/publish', { session, data }),
  }
}

export type AdminApi = ReturnType<typeof createAdminApi>
