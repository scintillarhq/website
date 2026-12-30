import { useState } from 'react'
import type { AdminApi } from '../api'
import type { Customer, Contact } from '../../../contracts/admin'
import { formatDate, staffName } from '../format'
import { field, useSales } from './useSales'

const owner = (data: FormData) => ({
  owner: field(data, 'target') || field(data, 'owner') || null,
  department: field(data, 'department') || null,
})
function Assignment({ owners, item }: { owners: string[]; item?: Customer }) {
  return (
    <>
      <label>
        负责人
        <select name="owner" defaultValue={item?.owner || ''}>
          <option value="">未分派</option>
          {owners.map((o) => (
            <option key={o} value={o}>
              {staffName(o)} · {o.split(':')[1]?.slice(0, 8)}
            </option>
          ))}
        </select>
      </label>
      <label>
        其他在岗员工 ID（选填）
        <input name="target" placeholder="填写后替代上方选择" />
      </label>
      <label>
        负责人主部门 ID
        <input name="department" defaultValue={item?.department || ''} />
      </label>
      <small>未分派的记录仅全域可见。转交客户不会改变历史询盘的负责人。</small>
    </>
  )
}

export function Customers({ api }: { api: AdminApi }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [id, select] = useState('')
  const query = new URLSearchParams({ search, page: String(page) }).toString()
  const list = useSales(query, (signal) => api.customers(query, signal), api)
  const detail = useSales(id, (signal) => api.customer(id, signal), api)
  const data = list.result
  const current = detail.result
  const [person, edit] = useState<Contact>()
  function show(id: string) {
    edit(undefined)
    select(id)
  }
  const owners = data?.owners ?? []
  return (
    <>
      <div className="line">
        <h1>客户管理</h1>
        <button
          onClick={() => {
            detail.reload()
            list.reload()
          }}
        >
          刷新资料
        </button>
      </div>
      <div className="sales">
        <section className="card">
          <h2>客户目录 · {data?.total ?? '—'}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setPage(1)
              show('')
              setSearch(field(new FormData(e.currentTarget), 'search'))
            }}
          >
            <label>
              客户名称
              <input name="search" placeholder="输入名称，先核对同名客户" />
            </label>
            <button>查询客户</button>
          </form>
          <p role="alert">{list.error}</p>
          {api.canEditCustomers && (
            <details>
              <summary>新建客户</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const form = e.currentTarget,
                    values = new FormData(form)
                  void list.run(async () => {
                    const created = await api.createCustomer({
                      name: field(values, 'name'),
                      ...owner(values),
                    })
                    form.reset()
                    show(created.id)
                  })
                }}
              >
                <label>
                  公司全称
                  <input name="name" required maxLength={120} />
                </label>
                <Assignment owners={api.canAssignCustomers ? owners : [api.name]} />
                <p>同名客户将独立建档，建档不会开通登录账号。</p>
                <button className="primary" disabled={list.saving}>
                  确认建档
                </button>
              </form>
            </details>
          )}
          {data?.rows.map((c) => (
            <button
              key={c.id}
              onClick={() => show(c.id)}
              className="record"
              aria-pressed={c.id === id}
            >
              {c.name} {c.archived ? '· 已归档' : ''}
              <small>
                {staffName(c.owner || '未分派')} · {c.id.slice(0, 8)}
              </small>
            </button>
          ))}
          {data && !data.rows.length && <p>没有可见客户</p>}
          <div className="line">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              上一页
            </button>
            <button disabled={!data || page * 15 >= data.total} onClick={() => setPage(page + 1)}>
              下一页
            </button>
          </div>
        </section>
        <section className="card">
          <p role="alert">{detail.error}</p>
          {!id && <p className="empty">选择一位客户，查看联系人与历次咨询。</p>}
          {current && (
            <fieldset key={current.id + current.version} disabled={detail.saving}>
              <h2>{current.name}</h2>
              <small>客户 ID {current.id}</small>
              <p>
                {staffName(current.owner || '未分派')} · {current.department || '无部门'}
              </p>
              <small>
                保存至 {formatDate(current.expires)} · {current.archived ? '已归档' : '在用'}
              </small>
              {api.canEditCustomers && (
                <details>
                  <summary>更正名称或归档</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const values = new FormData(e.currentTarget)
                      void detail.run(
                        () =>
                          api.editCustomer(id, {
                            version: current.version,
                            name: field(values, 'name'),
                            archived: values.has('archived'),
                          }),
                        list.reload,
                      )
                    }}
                  >
                    <label>
                      更正名称
                      <input name="name" defaultValue={current.name} required maxLength={120} />
                    </label>
                    <label className="confirm">
                      <input type="checkbox" name="archived" defaultChecked={!!current.archived} />
                      归档后停止新建关联和编辑联系人
                    </label>
                    <button>保存客户资料</button>
                  </form>
                </details>
              )}
              {api.canAssignCustomers && (
                <details>
                  <summary>转交或取消分派</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const values = new FormData(e.currentTarget)
                      void detail.run(
                        () => api.editCustomer(id, { version: current.version, ...owner(values) }),
                        () => {
                          show('')
                          list.reload()
                        },
                      )
                    }}
                  >
                    <Assignment owners={owners} item={current} />
                    <button>确认变更归属</button>
                  </form>
                </details>
              )}
              <small>
                归档、解除关联不删除资料。需要删除时请联系获授权的运维人员按核准流程处理。
              </small>
              <h3>联系人 · {current.contacts.length}</h3>
              {current.contacts.map((c) => (
                <article key={c.id}>
                  <div className="line">
                    <strong>
                      {c.name} · {c.contact}
                    </strong>
                    {api.canEditCustomers && !current.archived && (
                      <button onClick={() => edit(c)}>更正联系人</button>
                    )}
                  </div>
                  <small>
                    {c.source} · {c.basis} · 保存至 {formatDate(c.expires)}
                  </small>
                </article>
              ))}
              {api.canEditCustomers && !current.archived && (
                <form
                  key={person?.id || 'new'}
                  onSubmit={(e) => {
                    e.preventDefault()
                    const data = new FormData(e.currentTarget)
                    void detail.run(
                      () =>
                        api.saveContact(id, {
                          version: current.version,
                          id: person?.id,
                          contactVersion: person?.version,
                          name: field(data, 'name'),
                          contact: field(data, 'contact'),
                        }),
                      () => edit(undefined),
                    )
                  }}
                >
                  <div className="filters">
                    <label>
                      联系人姓名
                      <input required name="name" defaultValue={person?.name} maxLength={60} />
                    </label>
                    <label>
                      电话或邮箱
                      <input
                        required
                        name="contact"
                        defaultValue={person?.contact}
                        maxLength={160}
                      />
                    </label>
                  </div>
                  <label className="confirm">
                    <input required type="checkbox" />
                    已向本人确认并取得独立授权
                  </label>
                  <button className="primary">{person ? '保存更正' : '添加联系人'}</button>
                  {person && (
                    <button type="button" onClick={() => edit(undefined)}>
                      取消更正
                    </button>
                  )}
                </form>
              )}
              {current.inquiries && (
                <>
                  <h3>关联咨询 · {current.inquiries.length}</h3>
                  {current.inquiries.map((item) => (
                    <article key={item.ref}>
                      <strong>
                        {item.topic} · {item.status}
                      </strong>
                      <small>
                        {formatDate(item.created)} · {item.ref}
                      </small>
                      {item.due && <p>下次跟进 {formatDate(item.due)}</p>}
                    </article>
                  ))}
                </>
              )}
            </fieldset>
          )}
        </section>
      </div>
    </>
  )
}
