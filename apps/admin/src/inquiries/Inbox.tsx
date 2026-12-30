import { useEffect, useState } from 'react'
import type { InquiryList, InquiryView } from '../../../contracts/admin'
import { type AdminApi, errorMessage } from '../api'
import { InquiryFilters } from './InquiryFilters'
import { InquiryTable } from './InquiryTable'
import { InquiryDialog } from './InquiryDialog'

const views: [InquiryView, string][] = [
  ['total', '全部咨询'],
  ['pending', '待处理'],
  ['assigned', '已分派'],
  ['mine', '我的跟进'],
  ['overdue', '已逾期'],
]

export function Inbox({ api }: { api: AdminApi }) {
  const [list, setList] = useState<InquiryList>()
  const [view, setView] = useState<InquiryView>('total')
  const [filters, setFilters] = useState('')
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [selected, setSelected] = useState(() => new URLSearchParams(location.search).get('ref'))
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setError('')
    api
      .list(view, page, filters, signal)
      .then((result) => {
        if (!signal.aborted) setList(result)
      })
      .catch((error) => {
        if (signal.aborted) return
        setList(undefined)
        setError(errorMessage(error))
      })
    return () => controller.abort()
  }, [api, filters, page, revision, view])

  const refresh = () => setRevision((value) => value + 1)
  function close() {
    setSelected(null)
    history.replaceState({}, '', '/admin/')
    refresh()
  }
  function applyFilters(query: string) {
    setFilters(query)
    setPage(1)
    refresh()
  }

  return (
    <>
      <div className="line">
        <h1>业务咨询</h1>
        <button onClick={refresh}>刷新列表</button>
      </div>
      <div className="stats">
        {views.map(([key, title]) => (
          <button
            key={key}
            onClick={() => {
              setView(key)
              setPage(1)
            }}
            aria-pressed={view === key}
          >
            {title}
            <b>{list?.counts[key] ?? '—'}</b>
          </button>
        ))}
      </div>
      <InquiryFilters list={list} onApply={applyFilters} />
      <p role="alert">{error}</p>
      <InquiryTable list={list} page={page} onOpen={setSelected} onPage={setPage} />
      {selected && list && (
        <InquiryDialog key={selected} id={selected} api={api} list={list} close={close} />
      )}
    </>
  )
}
