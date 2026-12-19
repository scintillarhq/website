import { useState, useEffect, useRef, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { api, date, type Member, type List, type Entry } from './api'
import { Media } from './media'
import './style.css'
function Brand() {
  return (
    <div className="brand">
      <i />
      Scintillar <span>官网管理中心</span>
    </div>
  )
}
function App() {
  const [member, set] = useState<Member>(),
    [busy, wait] = useState(true),
    [error, fail] = useState(''),
    [media, show] = useState(false)
  useEffect(() => {
    const expire = () => {
      set(undefined)
      show(false)
    }
    window.addEventListener('expired', expire)
    api<Member>('me')
      .then(set)
      .catch(() => {})
      .finally(() => wait(false))
    return () => window.removeEventListener('expired', expire)
  }, [])
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    fail('')
    wait(true)
    try {
      set(await api('login', Object.fromEntries(new FormData(e.currentTarget))))
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  if (!member)
    return (
      <main className="entry">
        <form onSubmit={login} className="card login">
          <Brand />
          <h1>登录管理中心</h1>
          <label>
            成员账号
            <input name="name" autoComplete="username" required />
          </label>
          <label>
            密码
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <label>
            动态验证码
            <input
              name="code"
              pattern="[0-9]{6}"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6 位数字"
              required
            />
          </label>
          <p role="alert">{error}</p>
          <button className="primary" disabled={busy}>
            登录 →
          </button>
        </form>
      </main>
    )
  return (
    <>
      <header>
        <Brand />
        <nav>
          <button aria-pressed={!media} onClick={() => show(false)}>
            业务咨询
          </button>
          {member.role === 'admin' && (
            <button aria-pressed={media} onClick={() => show(true)}>
              媒体管理
            </button>
          )}
        </nav>
        <div className="account">
          {member.name}
          <button
            onClick={() =>
              api('logout', {})
                .then(() => {
                  set(undefined)
                  show(false)
                  history.replaceState({}, '', '/admin/')
                })
                .catch(() => fail('退出失败，请重试'))
            }
          >
            退出
          </button>
        </div>
      </header>
      <main>
        <p role="alert">{error}</p>
        {media ? <Media /> : <Inbox member={member} />}
      </main>
    </>
  )
}
const views = { total: '全部咨询', pending: '待处理', mine: '我的跟进', overdue: '已逾期' }
function Inbox({ member }: { member: Member }) {
  const [list, set] = useState<List>(),
    [view, select] = useState('total'),
    [params, filter] = useState(''),
    [page, go] = useState(1),
    [serial, refresh] = useState(0)
  const [ref, open] = useState(new URLSearchParams(location.search).get('ref') || ''),
    [error, fail] = useState('')
  useEffect(() => {
    let ignore = false
    fail('')
    api<List>('inquiries?view=' + view + '&page=' + page + '&' + params)
      .then((result) => {
        if (!ignore) set(result)
      })
      .catch((e) => {
        if (!ignore) {
          set(undefined)
          fail(e.message)
        }
      })
    return () => {
      ignore = true
    }
  }, [params, page, serial, view])
  function close() {
    open('')
    history.replaceState({}, '', '/admin/')
    refresh((x) => x + 1)
  }
  return (
    <>
      <div className="line">
        <h1>业务咨询</h1>
        <button onClick={() => refresh((s) => s + 1)}>刷新列表</button>
      </div>
      <div className="stats">
        {Object.entries(views).map(([key, title]) => (
          <button
            key={key}
            onClick={() => {
              select(key)
              go(1)
            }}
            aria-pressed={view === key}
          >
            {title}
            <b>{list?.counts[key] ?? '—'}</b>
          </button>
        ))}
      </div>
      <form
        className="filters"
        onSubmit={(e) => {
          e.preventDefault()
          filter(new URLSearchParams(new FormData(e.currentTarget) as any).toString())
          go(1)
          refresh((s) => s + 1)
        }}
      >
        <input name="search" placeholder="搜索公司名称" aria-label="公司名称" />
        <select name="status" aria-label="状态">
          <option value="">全部状态</option>
          {list?.states.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select name="owner" aria-label="负责人">
          <option value="">全部负责人</option>
          {list?.owners.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select name="source" aria-label="来源">
          <option value="">全部来源</option>
          {Object.entries(list?.sources || {}).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="primary">筛选</button>
        <button
          type="reset"
          onClick={() => {
            filter('')
            go(1)
          }}
        >
          重置
        </button>
      </form>
      <p role="alert">{error}</p>
      <section className="card table">
        <div className="row labels">
          <span>公司 / 联系方式</span>
          <span>咨询来源</span>
          <span>状态</span>
          <span>负责人</span>
          <span>提交时间 · 北京</span>
          <span>下次跟进</span>
        </div>
        {list?.rows.map((item) => (
          <button className="row" key={item.ref} onClick={() => open(item.ref)}>
            <span>
              <strong>{item.company}</strong>
              <small>{item.masked}</small>
            </span>
            <span>{list.sources[item.source]}</span>
            <span>
              <mark>{item.status}</mark>
              {item.state === 'failed' && <small className="warning">通知失败</small>}
            </span>
            <span>{item.owner || '未分配'}</span>
            <span>{date(item.created)}</span>
            <span
              className={
                item.due && item.due < Date.now() && !['已归档', '无效'].includes(item.status)
                  ? 'warning'
                  : ''
              }
            >
              {date(item.due)} ›
            </span>
          </button>
        ))}
        {list && !list.total && <p className="empty">暂无符合条件的咨询</p>}
        <div className="line pager">
          <span>
            共 {list?.total || 0} 条 · 第 {page} 页
          </span>
          <div>
            <button disabled={page <= 1} onClick={() => go(page - 1)}>
              上一页
            </button>{' '}
            <button disabled={!list || page * 15 >= list.total} onClick={() => go(page + 1)}>
              下一页
            </button>
          </div>
        </div>
      </section>
      {ref && list && <Detail id={ref} member={member} list={list} close={close} />}
    </>
  )
}
function Detail({
  id,
  member,
  list,
  close,
}: {
  id: string
  member: Member
  list: List
  close: () => void
}) {
  const [item, set] = useState<Entry>(),
    [error, fail] = useState(''),
    [saving, busy] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const path = 'inquiries/' + encodeURIComponent(id)
  async function load() {
    try {
      set(await api<Entry>(path))
    } catch (e) {
      set(undefined)
      fail((e as Error).message)
    }
  }
  useEffect(() => {
    dialog.current?.showModal()
    void load()
  }, [id])
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    busy(true)
    fail('')
    try {
      await api(path, {
        ...data,
        version: item?.version,
        owner: data.owner ?? item?.owner,
        due: data.due ? Date.parse(data.due + ':00+08:00') : null,
      })
      await load()
    } catch (e) {
      fail((e as Error).message)
    } finally {
      busy(false)
    }
  }
  return (
    <dialog ref={dialog} onCancel={close}>
      <div className="line">
        <h2>咨询详情</h2>
        <button onClick={close}>关闭</button>
      </div>
      {error && (
        <p role="alert">
          {error}{' '}
          <button
            onClick={() => {
              fail('')
              void load()
            }}
          >
            重新加载
          </button>
        </p>
      )}
      {item && (
        <>
          <h1>{item.company}</h1>
          <strong>
            {item.name} · {item.contact}
          </strong>
          <p>{[item.industry, item.topic, list.sources[item.source]].filter(Boolean).join(' / ')}</p>
          <p className="message">{item.message || '未填写留言'}</p>
          <small>
            {date(item.created)} · {item.ref}
          </small>
          <small>
            {item.original_source && '原始来源 · ' + item.original_source + '　'}
            {item.consent
              ? '隐私告知 ' + item.notice + ' · ' + date(item.consent)
              : '历史记录 · 无可核实的同意时间'}
          </small>
          {item.state && (
            <p>
              群通知 ·{' '}
              {
                (
                  { pending: '待发送', sending: '发送中', failed: '发送失败', sent: '已发送' } as Record<
                    string,
                    string
                  >
                )[item.state]
              }{' '}
              {item.state === 'failed' && member.role === 'admin' && (
                <button
                  onClick={() =>
                    api(path + '/retry', {})
                      .then(load)
                      .catch((e) => fail(e.message))
                  }
                >
                  重新发送
                </button>
              )}
            </p>
          )}
          <form key={item.version} onSubmit={save}>
            <div className="filters">
              <label>
                负责人
                <select name="owner" disabled={member.role !== 'admin'} defaultValue={item.owner || ''}>
                  <option value="">未分配</option>
                  {list.owners.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label>
                状态
                <select name="status" defaultValue={item.status}>
                  {list.states.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              下次跟进（北京时间）
              <input
                name="due"
                type="datetime-local"
                defaultValue={
                  item.due ? new Date(item.due + 8 * 3600000).toISOString().slice(0, 16) : ''
                }
              />
            </label>
            <label>
              跟进备注
              <textarea name="note" rows={3} maxLength={2000} />
            </label>
            <button disabled={saving} className="primary">
              保存跟进
            </button>
          </form>
          <h2>跟进记录</h2>
          {item.history.map((h, i) => (
            <article key={i}>
              <small>
                {date(h.at)} · {h.actor}
              </small>
              <strong>
                {h.status} · {h.owner || '未分配'}
              </strong>
              <p>{h.note}</p>
              {h.due && <small>计划 {date(h.due)}</small>}
            </article>
          ))}
        </>
      )}
    </dialog>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
