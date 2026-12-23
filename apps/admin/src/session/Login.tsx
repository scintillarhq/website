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
        <label>
          成员账号
          <input name="name" autoComplete="username" required />
        </label>
        <label>
          密码
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <label>
          动态验证码
          <input
            name="code"
            pattern="[0-9]{6}"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6 位数字"
            required
          />
        </label>
        <p role="alert">{error}</p>
        <button className="primary" disabled={busy}>
          登录 →
        </button>
      </form>
    </main>
  )
}
