import type { Asset } from '../../../contracts/admin'
import { previewUrl } from '../api'
import { formatDate, formatSize } from '../format'

export function AssetPreview({
  asset,
  phone,
  title,
}: {
  asset?: Asset
  phone: boolean
  title: string
}) {
  if (!asset) return null
  const ratio = asset.slot.startsWith('team/') || phone ? '4/5' : '16/9'
  return (
    <div>
      <h3>{title}</h3>
      <div
        className="frame"
        data-slot={asset.slot}
        style={{ aspectRatio: ratio, maxWidth: phone ? 260 : undefined }}
      >
        {asset.duration > 0 ? (
          <video controls muted playsInline preload="metadata" src={previewUrl(asset.id)} />
        ) : (
          <img alt={title} src={previewUrl(asset.id)} />
        )}
      </div>
      <small>
        {asset.width} × {asset.height} · {formatSize(asset.size)}{' '}
        {asset.duration > 0 && ' · ' + asset.duration.toFixed(1) + ' 秒'}
      </small>
      <small>{formatDate(asset.created)}</small>
    </div>
  )
}
