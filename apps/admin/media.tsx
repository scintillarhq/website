import { useState, useEffect, type FormEvent } from 'react'
import { api, date, preview, size, type Library, type Asset } from './api'

function Frame({ asset, phone, title }: { asset: Asset; phone: boolean; title: string }) {
  const ratio = asset.slot.startsWith('team/') ? '4/5' : phone ? '4/5' : '16/9'
  return (
    <div>
      <h3>{title}</h3>
      <div
        className="frame"
        data-slot={asset.slot}
        style={{ aspectRatio: ratio, maxWidth: phone ? 260 : undefined }}
      >
        {asset.duration > 0 ? (
          <video controls muted playsInline preload="metadata" src={preview(asset.id)} />
        ) : (
          <img alt={title} src={preview(asset.id)} />
        )}
      </div>
      <small>
        {asset.width} × {asset.height} · {size(asset.size)}{' '}
        {asset.duration > 0 && ' · ' + asset.duration.toFixed(1) + ' 秒'}
      </small>
      <small>{date(asset.created)}</small>
    </div>
  )
}

export function Media() {
  const [lib, set] = useState<Library>(),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [msg, say] = useState('')
  const [slot, select] = useState(''),
    [phone, toggle] = useState(false),
    [draft, pick] = useState(''),
    [cover, pair] = useState(''),
    [revert, undo] = useState(0)
  function reset() {
    pick('')
    pair('')
    undo(0)
    fail('')
    say('')
  }
  async function reload() {
    const data = await api<Library>('media')
    set(data)
    select((v) => v || data.slots[0][0])
  }
  useEffect(() => {
    reload().catch((e) => fail(e.message))
  }, [])
  if (!lib || !slot) return <p role="alert">{error || '正在加载媒体库…'}</p>
  const asset = (id: string) => lib.assets.find((a) => a.id === id)!
  const poster = lib.slots[0][0],
    video = slot === lib.slots[1][0],
    current = lib.manifest[slot]
  const old = lib.history.find((v) => v.id === revert)
  const choice = old?.manifest[slot] || draft
  const affected = old
    ? lib.slots.filter(([key]) => old.manifest[key] !== lib.manifest[key])
    : lib.slots.filter(([key]) => key === slot || (video && key === poster))
  const used = Array.from(new Map(lib.assets.map((a) => [a.digest, a.size])).values()).reduce(
    (n, v) => n + v,
    0,
  )
  async function upload(file: File, place: string) {
    fail('')
    wait(true)
    say('')
    try {
      const result = await api<{ id: string }>('media?slot=' + encodeURIComponent(place), file)
      await reload()
      if (place === slot) pick(result.id)
      else pair(result.id)
      say('已存入私有草稿，官网尚未变化')
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  function picker(place: string, id: string, choose: (id: string) => void) {
    const movie = place === lib!.slots[1][0]
    return (
      <div className="picker">
        <label>
          {place === slot ? '选择替换素材' : '选择配套海报'}
          <select required value={id} onChange={(e) => choose(e.target.value)}>
            <option value="">请选择素材</option>
            {lib!.assets
              .filter((a) => a.slot === place && (place !== slot || a.id !== current))
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id === lib!.manifest[place]
                    ? '沿用当前'
                    : lib!.history.some((h) => h.manifest[place] === a.id)
                      ? '历史'
                      : '草稿'}{' '}
                  · {date(a.created)} · {size(a.size)}
                </option>
              ))}
          </select>
        </label>
        <label>
          上传{movie ? '视频' : '图片'}
          <input
            type="file"
            accept={movie ? 'video/mp4' : 'image/jpeg,image/png,image/webp'}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void upload(file, place)
              e.target.value = ''
            }}
          />
        </label>
        <small>
          {movie ? 'H.264 MP4，最多 50 MiB、1080p、60 秒' : 'JPG、PNG 或 WebP，最多 10 MiB、2500 万像素'}
        </small>
      </div>
    )
  }
  async function publish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const changes = video ? { [slot]: draft, [poster]: cover } : { [slot]: draft }
    wait(true)
    fail('')
    say('')
    try {
      const result = await api<{ version: number }>('media/publish', {
        version: lib!.version,
        rights: data.get('rights'),
        confirm: data.has('confirm'),
        ...(revert ? { revert } : { changes }),
      })
      await reload()
      reset()
      say('官网已更新至版本 ' + result.version)
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <div className="line">
        <h1>媒体管理</h1>
        <button
          disabled={busy}
          onClick={() => {
            reset()
            reload().catch((e) => fail(e.message))
          }}
        >
          刷新版本
        </button>
      </div>
      <p>
        当前版本 {lib.version}　已用 {size(used)} / {size(lib.quota)} ·{' '}
        {((100 * used) / lib.quota).toFixed(1)}%
      </p>
      <div className="media">
        <aside className="card">
          {lib.slots.map(([key, title, ...refs]) => (
            <button
              disabled={busy}
              key={key}
              aria-pressed={slot === key}
              onClick={() => {
                select(key)
                reset()
              }}
            >
              <img
                alt=""
                loading="lazy"
                src={preview(lib.manifest[key === lib.slots[1][0] ? poster : key])}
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
            <h2>{lib.slots.find(([k]) => k === slot)![1]}</h2>
            <div>
              <button aria-pressed={!phone} onClick={() => toggle(false)}>
                桌面
              </button>
              <button aria-pressed={phone} onClick={() => toggle(true)}>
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
              onChange={(e) => {
                reset()
                undo(Number(e.target.value))
              }}
            >
              <option value="0">替换当前位置</option>
              {lib.history.slice(1).map((h) => (
                <option key={h.id} value={h.id}>
                  整站回退到版本 {h.id} · {date(h.created)} · {h.actor}
                </option>
              ))}
            </select>
          </label>
          <p>授权依据 · {(old || lib.history[0]).rights}</p>
          <form onSubmit={publish}>
            <fieldset disabled={busy}>
              {!old && (
                <>
                  {picker(slot, draft, pick)}
                  {video && picker(poster, cover, pair)}
                </>
              )}
              <div className="compare">
                <Frame asset={asset(current)} phone={phone} title="当前展示" />
                {choice && <Frame asset={asset(choice)} phone={phone} title="替换预览" />}
                {video && cover && <Frame asset={asset(cover)} phone={phone} title="配套海报" />}
              </div>
              <h3>受影响的展示位置</h3>
              {affected.map(([key, name, ...refs]) => (
                <p key={key}>
                  <strong>{name}</strong>　{refs.join('、')}
                </p>
              ))}
              <div key={[slot, choice, cover, revert, lib.version].join(':')}>
                <label>
                  署名与授权依据
                  <input
                    name="rights"
                    required
                    maxLength={240}
                    placeholder="填写授权文件编号或内部出处"
                  />
                </label>
                <label className="confirm">
                  <input name="confirm" type="checkbox" required />
                  已核对使用权、内容及全部受影响位置
                </label>
                <button
                  className="primary"
                  disabled={!choice || !affected.length || (!old && video && !cover)}
                >
                  {old ? '确认整站媒体回退' : '确认发布'}
                </button>
              </div>
            </fieldset>
            <p role="status">{busy ? '处理中…' : msg}</p>
            <p role="alert">{error}</p>
          </form>
        </section>
      </div>
    </>
  )
}
