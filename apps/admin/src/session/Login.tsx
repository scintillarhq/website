import type { FormEvent } from 'react'

export function Brand() {
  return (
    <div className="brand">
      <i />
      Scintillar <span>官网管理中心</span>
    </div>
  )
}

type Props = {
  busy: boolean
  error: string
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function Login({ busy, error, onSubmit }: Props) {
  return (
    <main className="entry">
      <form onSubmit={onSubmit} className="card login">
        <Brand />
        <h1>登录管理中心</h1>
        <p>仅限已获授权的内部员工。请前往统一身份服务完成登录和动态验证码验证。</p>
        <p role="alert">{error}</p>
        <button className="primary" disabled={busy}>
          使用 IAM 登录
        </button>
      </form>
    </main>
  )
}
