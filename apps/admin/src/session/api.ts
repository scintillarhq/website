import type { Member } from '../../../contracts/admin'
import { createRequest, RequestError } from '../http.ts'

const request = createRequest()

export async function restoreMember(signal: AbortSignal) {
  try {
    return await request<Member>('me', { signal })
  } catch (error) {
    if (error instanceof RequestError && error.status === 401) return undefined
    throw error
  }
}

export function login(form: HTMLFormElement) {
  return request<Member>('login', { data: Object.fromEntries(new FormData(form)) })
}
