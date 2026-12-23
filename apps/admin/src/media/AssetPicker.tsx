import type { MediaLibrary } from '../../../contracts/admin'
import { formatDate, formatSize } from '../format'

type Props = {
  library: MediaLibrary
  place: string
  id: string
  companion?: boolean
  onChange: (id: string) => void
  onUpload: (file: File) => void
}

export function AssetPicker({ library, place, id, companion, onChange, onUpload }: Props) {
  const movie = place === library.slots[1][0]
  return (
    <div className="picker">
      <label>
        {!companion ? '选择替换素材' : '选择配套海报'}
        <select required value={id} onChange={(e) => onChange(e.target.value)}>
          <option value="">请选择素材</option>
          {library.assets
            .filter((a) => a.slot === place && (companion || a.id !== library.manifest[place]))
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.id === library.manifest[place]
                  ? '沿用当前'
                  : library.history.some((h) => h.manifest[place] === a.id)
                    ? '历史'
                    : '草稿'}{' '}
                · {formatDate(a.created)} · {formatSize(a.size)}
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
            if (file) onUpload(file)
            e.target.value = ''
          }}
        />
      </label>
      <small>
        {movie
          ? 'H.264 MP4，最多 50 MiB、1080p、60 秒'
          : 'JPG、PNG 或 WebP，最多 10 MiB、2500 万像素'}
      </small>
    </div>
  )
}
