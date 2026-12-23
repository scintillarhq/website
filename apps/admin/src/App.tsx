import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Member } from '../../contracts/admin'
import { createAdminApi, errorMessage, login, restoreMember, type AdminApi } from './api'
import { Brand, Login } from './session/Login'
import { Inbox } from './inquiries/Inbox'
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
    setError('')
    setBusy(true)
    try {
      setMember(await login(event.currentTarget))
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

  return api ? (
    <Dashboard api={api} onLogout={() => setMember(undefined)} />
  ) : (
    <Login onSubmit={signIn} busy={busy} error={error} />
  )
}

function Dashboard({ api, onLogout }: { api: AdminApi; onLogout: () => void }) {
  const [media, setMedia] = useState(false)
  const [error, setError] = useState('')

  async function signOut() {
    try {
      await api.logout()
      history.replaceState({}, '', '/admin/')
      onLogout()
    } catch {
      setError('退出失败，请重试')
    }
  }

  return (
    <>
      <header>
        <Brand />
        <nav>
          <button aria-pressed={!media} onClick={() => setMedia(false)}>
            业务咨询
          </button>
          {api.role === 'admin' && (
            <button aria-pressed={media} onClick={() => setMedia(true)}>
              媒体管理
            </button>
          )}
        </nav>
        <div className="account">
          {api.name}
          <button onClick={signOut}>退出</button>
        </div>
      </header>
      <main>
        <p role="alert">{error}</p>
        {media ? <Media api={api} /> : <Inbox api={api} />}
      </main>
    </>
  )
}
