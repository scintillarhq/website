import { useState, type FormEvent } from 'react'
import type { MediaLibrary } from '../../../contracts/admin'
import { AssetPreview } from './AssetPreview'
import { AssetPicker } from './AssetPicker'

type Props = {
  library: MediaLibrary
  slot: string
  phone: boolean
  busy: boolean
  revert: number
  error: string
  message: string
  onUpload: (place: string, file: File) => Promise<string | undefined>
  onPublish: (rights: string, confirmed: boolean, changes: Record<string, string>) => void
}

export function PublicationForm({
  library,
  slot,
  phone,
  busy,
  revert,
  error,
  message,
  onUpload,
  onPublish,
}: Props) {
  const [draft, setDraft] = useState('')
  const [cover, setCover] = useState('')
  const poster = library.slots[0][0]
  const video = slot === library.slots[1][0]
  const current = library.manifest[slot]
  const previous = library.history.find((edition) => edition.id === revert)
  const choice = previous?.manifest[slot] || draft
  const affected = previous
    ? library.slots.filter(([key]) => previous.manifest[key] !== library.manifest[key])
    : library.slots.filter(([key]) => key === slot || (video && key === poster))
  const ready = Boolean(choice && affected.length && (previous || !video || cover))
  const assets = new Map(library.assets.map((asset) => [asset.id, asset]))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || busy) return
    const data = new FormData(event.currentTarget)
    const changes = video ? { [slot]: draft, [poster]: cover } : { [slot]: draft }
    onPublish(String(data.get('rights') ?? ''), data.has('confirm'), changes)
  }

  async function upload(place: string, file: File) {
    const id = await onUpload(place, file)
    if (!id) return
    if (place === slot) setDraft(id)
    else setCover(id)
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        {!previous && (
          <>
            <AssetPicker
              library={library}
              place={slot}
              id={draft}
              onChange={setDraft}
              onUpload={(file) => upload(slot, file)}
            />
            {video && (
              <AssetPicker
                library={library}
                place={poster}
                id={cover}
                companion
                onChange={setCover}
                onUpload={(file) => upload(poster, file)}
              />
            )}
          </>
        )}
        <div className="compare">
          <AssetPreview asset={assets.get(current)} phone={phone} title="当前展示" />
          {choice && <AssetPreview asset={assets.get(choice)} phone={phone} title="替换预览" />}
          {video && cover && (
            <AssetPreview asset={assets.get(cover)} phone={phone} title="配套海报" />
          )}
        </div>
        <h3>受影响的展示位置</h3>
        {affected.map(([key, name, ...refs]) => (
          <p key={key}>
            <strong>{name}</strong>　{refs.join('、')}
          </p>
        ))}
        <Confirmation
          key={[slot, choice, cover, revert, library.version].join(':')}
          ready={ready}
          reverting={Boolean(previous)}
        />
      </fieldset>
      <p role="status">{busy ? '处理中…' : message}</p>
      <p role="alert">{error}</p>
    </form>
  )
}

function Confirmation({ ready, reverting }: { ready: boolean; reverting: boolean }) {
  return (
    <div>
      <label>
        署名与授权依据
        <input name="rights" required maxLength={240} placeholder="填写授权文件编号或内部出处" />
      </label>
      <label className="confirm">
        <input name="confirm" type="checkbox" required />
        已核对使用权、内容及全部受影响位置
      </label>
      <button className="primary" disabled={!ready}>
        {reverting ? '确认整站媒体回退' : '确认发布'}
      </button>
    </div>
  )
}
