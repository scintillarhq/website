const beijingTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  hour12: false,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
})

export const formatDate = (timestamp: number | null) =>
  timestamp ? beijingTime.format(timestamp) : '—'
export const formatSize = (bytes: number) => (bytes / 1048576).toFixed(2) + ' MiB'

export function dueInput(timestamp: number | null) {
  return timestamp ? new Date(timestamp + 8 * 3600000).toISOString().slice(0, 16) : ''
}

export function parseDue(value: string) {
  return value ? Date.parse(value + '+08:00') : null
}

export function staffName(name: string) {
  return name.replace(/^iam:[0-9a-f-]{36}:/i, '')
}
