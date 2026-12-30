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
  assignment: '请检查负责人、主部门和当前权限',
  verify: '请先独立核验员工本人及通知号码',
  contact: '请核实联系方式和独立授权',
}

const fallback = '请求失败，请稍后重试'

export class RequestError extends Error {
  readonly status: number

  constructor(status: number, code: unknown) {
    const message =
      typeof code === 'string' && Object.hasOwn(errors, code) ? errors[code] : undefined
    super(
      message ??
        (status === 429 ? '操作过于频繁，请稍后重试' : status === 403 ? '没有权限' : fallback),
    )
    this.status = status
  }
}

export function errorMessage(error: unknown) {
  return error instanceof RequestError ? error.message : fallback
}

type RequestOptions = {
  data?: object
  signal?: AbortSignal
}

type Session = { csrf: string; expire: () => void }

export type Request = <T>(route: string, options?: RequestOptions) => Promise<T>

// A client keeps its own session. Each request owns its cancellation signal.
export function createRequest(session?: Session): Request {
  return async function request<T>(
    route: string,
    { data, signal }: RequestOptions = {},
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
}
