import { useEffect, useState } from 'react'
import type { MediaLibrary, Manifest } from '../../../contracts/admin'
import { type AdminApi, errorMessage, previewUrl } from '../api'
import { formatDate, formatSize, staffName } from '../format'
import { PublicationForm } from './PublicationForm'

function usedBytes(library: MediaLibrary) {
  const unique = new Map(library.assets.map((asset) => [asset.digest, asset.size]))
  return Array.from(unique.values()).reduce((sum, bytes) => sum + bytes, 0)
}

export function Media({ api }: { api: AdminApi }) {
  const [library, setLibrary] = useState<MediaLibrary>()
  const [selected, setSelected] = useState('')
  const [phone, setPhone] = useState(false)
  const [revert, setRevert] = useState(0)
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    api
      .library(signal)
      .then((result) => {
        if (!signal.aborted) setLibrary(result)
      })
      .catch((error) => {
        if (!signal.aborted) setError(errorMessage(error))
      })
    return () => controller.abort()
  }, [api])

  function resetSelection(version = 0) {
    setRevert(version)
    setRevision((value) => value + 1)
    setError('')
    setMessage('')
  }

  async function reload() {
    setBusy(true)
    resetSelection()
    try {
      setLibrary(await api.library())
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function upload(place: string, file: File) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await api.upload(place, file)
      setLibrary(await api.library())
      setMessage('已存入私有草稿，官网尚未变化')
      return result.id
    } catch (error) {
      setError(errorMessage(error))
      return undefined
    } finally {
      setBusy(false)
    }
  }

  async function publish(rights: string, confirm: boolean, changes: Manifest) {
    if (!library) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await api.publish({
        version: library.version,
        rights,
        confirm,
        ...(revert ? { revert } : { changes }),
      })
      setLibrary(await api.library())
      resetSelection()
      setMessage('官网已更新至版本 ' + result.version)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  if (!library) return <p role="alert">{error || '正在加载媒体库…'}</p>
  const used = usedBytes(library)
  const poster = library.slots[0][0]
  const slot = selected || poster
  const previous = library.history.find((edition) => edition.id === revert)
  return (
    <>
      <div className="line">
        <h1>媒体管理</h1>
        <button disabled={busy} onClick={reload}>
          刷新版本
        </button>
      </div>
      <p>
        当前版本 {library.version}　已用 {formatSize(used)} / {formatSize(library.quota)} ·{' '}
        {((100 * used) / library.quota).toFixed(1)}%
      </p>
      <div className="media">
        <aside className="card">
          {library.slots.map(([key, title, ...refs]) => (
            <button
              disabled={busy}
              key={key}
              aria-pressed={slot === key}
              onClick={() => {
                setSelected(key)
                resetSelection()
              }}
            >
              <img
                alt=""
                loading="lazy"
                src={previewUrl(library.manifest[key === library.slots[1][0] ? poster : key])}
              />
              <span>
                {title}
                <small>{refs.length} 处引用</small>
              </span>
            </button>
          ))}
        </aside>
        <section className="card workspace">
          <div className="line">
            <h2>{library.slots.find(([key]) => key === slot)?.[1]}</h2>
            <div>
              <button aria-pressed={!phone} onClick={() => setPhone(false)}>
                桌面
              </button>
              <button aria-pressed={phone} onClick={() => setPhone(true)}>
                手机
              </button>
            </div>
          </div>
          <p>{slot}</p>
          <label>
            版本记录
            <select
              disabled={busy}
              value={revert}
              onChange={(event) => resetSelection(Number(event.target.value))}
            >
              <option value="0">替换当前位置</option>
              {library.history.slice(1).map((edition) => (
                <option key={edition.id} value={edition.id}>
                  整站回退到版本 {edition.id} · {formatDate(edition.created)} ·{' '}
                  {staffName(edition.actor)}
                </option>
              ))}
            </select>
          </label>
          <p>授权依据 · {(previous ?? library.history[0]).rights}</p>
          <PublicationForm
            key={revision}
            library={library}
            slot={slot}
            phone={phone}
            busy={busy}
            revert={revert}
            error={error}
            message={message}
            onUpload={upload}
            onPublish={publish}
          />
        </section>
      </div>
    </>
  )
}
