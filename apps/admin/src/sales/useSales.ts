import { useState, useEffect } from 'react'
import { errorMessage } from '../http'

export const field = (data: FormData, key: string) => String(data.get(key) ?? '').trim()

// A result belongs only to its original selection. Keep failed edits mounted for correction.
export function useSales<T>(key: string, load: (signal: AbortSignal) => Promise<T>, api: unknown) {
  const [result, set] = useState<{ key: string; data: T }>()
  const [error, setError] = useState('')
  const [revision, refresh] = useState(0)
  const [saving, setSaving] = useState(false)
  const reload = () => refresh((n) => n + 1)
  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    setError('')
    if (key)
      load(signal)
        .then((data) => {
          if (!signal.aborted) set({ key, data })
        })
        .catch((e) => {
          if (!signal.aborted) {
            set(undefined)
            setError(errorMessage(e))
          }
        })
    else set(undefined)
    return () => controller.abort()
  }, [api, key, revision])
  async function run(save: () => Promise<unknown>, success?: () => void) {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await save()
      success?.()
      reload()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }
  return { result: result?.key === key ? result.data : undefined, error, saving, reload, run }
}
