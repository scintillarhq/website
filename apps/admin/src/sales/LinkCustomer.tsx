import { useState } from 'react'
import type { InquiryDetail } from '../../../contracts/admin'
import type { AdminApi } from '../api'
import { useSales, field } from './useSales'

export function LinkCustomer({
  api,
  item,
  refresh,
}: {
  api: AdminApi
  item: InquiryDetail
  refresh: () => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState(item.company)
  const [id, select] = useState('')
  const [page, setPage] = useState(1)
  const query = new URLSearchParams({ search, page: String(page), active: '1' }).toString()
  const list = useSales(open ? query : '', (signal) => api.customers(query, signal), api)
  const detail = useSales(id, (signal) => api.customer(id, signal), api)
  const current = detail.result
  const editable = api.canUpdate && api.canEditCustomers
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open && editable)}>
      <summary>关联客户 · {item.link?.name || '无可见关联'}</summary>
      {item.link && (
        <small>
          客户 ID {item.link.customer} {item.link.contact && ' · 已关联联系人'}
        </small>
      )}
      {editable && (
        <>
          <p>请核对同名记录。更改关联会保留原始咨询，联系人须另行取得授权。</p>
          <form
            className="filters"
            onSubmit={(e) => {
              e.preventDefault()
              setSearch(field(new FormData(e.currentTarget), 'query'))
              setPage(1)
              select('')
            }}
          >
            <input name="query" aria-label="查找关联客户" defaultValue={search} />
            <button>查找客户</button>
          </form>
          <p role="alert">{list.error || detail.error}</p>
          {list.result && (
            <>
              {!list.result.rows.length && <p>未找到匹配客户。请先在客户管理中建档。</p>}
              {list.result.rows.map((row) => (
                <button
                  className="record"
                  key={row.id}
                  aria-pressed={row.id === id}
                  onClick={() => select(row.id)}
                >
                  {row.name} · {row.id.slice(0, 8)}
                </button>
              ))}
              {page > 1 && (
                <button
                  onClick={() => {
                    select('')
                    setPage(page - 1)
                  }}
                >
                  上一页客户
                </button>
              )}
              {page * 15 < list.result.total && (
                <button
                  onClick={() => {
                    select('')
                    setPage(page + 1)
                  }}
                >
                  下一页客户
                </button>
              )}
            </>
          )}
          {current && (
            <form
              key={current.id}
              onSubmit={(e) => {
                e.preventDefault()
                const contact = field(new FormData(e.currentTarget), 'contact') || null
                void detail.run(
                  () =>
                    api.link(item.ref, {
                      version: item.version,
                      customer: current.id,
                      customerVersion: current.version,
                      contact,
                    }),
                  refresh,
                )
              }}
            >
              <label>
                关联联系人
                <select name="contact">
                  <option value="">仅关联客户</option>
                  {current.contacts.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} · {person.contact.slice(0, 1)}***
                    </option>
                  ))}
                </select>
              </label>
              <button className="primary" disabled={detail.saving}>
                确认关联
              </button>
            </form>
          )}
          {item.link && (
            <button
              disabled={detail.saving}
              onClick={() =>
                detail.run(
                  () =>
                    api.link(item.ref, { version: item.version, customer: null, contact: null }),
                  refresh,
                )
              }
            >
              解除关联
            </button>
          )}
        </>
      )}
    </details>
  )
}
