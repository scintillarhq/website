import { staffName } from './format'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Member } from '../../contracts/admin'
import { createAdminApi, errorMessage, login, restoreMember, type AdminApi } from './api'
import { Brand, Login } from './session/Login'
import { Inbox } from './inquiries/Inbox'
import { Customers } from './sales/Customers'
import { Alerts } from './sales/Alerts'
import { Media } from './media/Media'

export function App() {
  const [member, setMember] = useState<Member>()
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    restoreMember(signal)
      .then((result) => {
        if (!signal.aborted) setMember(result)
      })
      .catch((error) => {
        if (!signal.aborted) setError(errorMessage(error))
      })
      .finally(() => {
        if (!signal.aborted) setBusy(false)
      })
    return () => controller.abort()
  }, [])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      location.assign((await login()).url)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  // A late response from a previous session must not sign out a new member.
  const api = useMemo(
    () =>
      member &&
      createAdminApi(member, () => {
        setMember((current) => (current === member ? undefined : current))
      }),
    [member],
  )

  // A concurrent 401 can unmount Dashboard before logout clears the session cookie.
  async function signOut() {
    if (!api || busy) return
    setError('')
    setBusy(true)
    try {
      await api.logout()
      history.replaceState({}, '', '/admin/')
      setMember(undefined)
    } catch {
      setError('退出失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  return api ? (
    <Dashboard api={api} onLogout={signOut} busy={busy} error={error} />
  ) : (
    <Login onSubmit={signIn} busy={busy} error={error} />
  )
}

type DashboardProps = {
  api: AdminApi
  onLogout: () => void
  busy: boolean
  error: string
}

function Dashboard({ api, onLogout, busy, error }: DashboardProps) {
  const tabs = [
    ['业务咨询', api.canRead],
    ['客户管理', api.canCustomers],
    ['内部提醒', api.canAlerts],
    ['媒体管理', api.canMedia],
  ] as const
  const [tab, setTab] = useState<string | undefined>(() => tabs.find((t) => t[1])?.[0])

  return (
    <>
      <header>
        <Brand />
        <nav>
          {tabs.map(
            ([name, show]) =>
              show && (
                <button key={name} aria-pressed={name === tab} onClick={() => setTab(name)}>
                  {name}
                </button>
              ),
          )}
        </nav>
        <div className="account">
          {staffName(api.name)}
          <button onClick={onLogout} disabled={busy}>
            退出
          </button>
        </div>
      </header>
      <main>
        <p role="alert">{error}</p>
        {tab === '业务咨询' && api.canRead && <Inbox api={api} />}
        {tab === '媒体管理' && api.canMedia && <Media api={api} />}
        {tab === '客户管理' && api.canCustomers && <Customers api={api} />}
        {tab === '内部提醒' && api.canAlerts && <Alerts api={api} />}
      </main>
    </>
  )
}
