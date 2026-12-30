import { useState, useEffect, useRef, type FormEvent } from 'react'
import type { FollowUp, InquiryDetail, InquiryList } from '../../../contracts/admin'
import { type AdminApi, errorMessage } from '../api'
import { formatDate, parseDue, staffName } from '../format'
import { LinkCustomer } from '../sales/LinkCustomer'
import { FollowUpForm } from './FollowUpForm'

type Props = {
  id: string
  api: AdminApi
  list: InquiryList
  close: () => void
}

export function InquiryDialog({ id, api, list, close }: Props) {
  const [item, setItem] = useState<InquiryDetail>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [revision, setRevision] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const refresh = () => setRevision((current) => current + 1)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setError('')
    api
      .detail(id, signal)
      .then((result) => {
        if (!signal.aborted) setItem(result)
      })
      .catch((error) => {
        if (signal.aborted) return
        setItem(undefined)
        setError(errorMessage(error))
      })
      .finally(() => {
        if (!signal.aborted) setSaving(false)
      })
    return () => controller.abort()
  }, [api, id, revision])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!item || saving) return
    const data = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    try {
      const assignment = {
        version: item.version,
        owner: data.has('owner')
          ? String(data.get('target') || data.get('owner') || '').trim() || null
          : item.owner,
        department: data.has('owner')
          ? String(data.get('department') || '').trim() || null
          : item.department,
      }
      if (!api.canUpdate) await api.assign(id, assignment)
      else
        await api.followUp(id, {
          ...assignment,
          status: String(data.get('status')),
          note: String(data.get('note') ?? ''),
          due: parseDue(String(data.get('due') ?? '')),
        })
      refresh()
    } catch (error) {
      setSaving(false)
      setError(errorMessage(error))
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
          {error} <button onClick={refresh}>重新加载</button>
        </p>
      )}
      {item && (
        <>
          <h1>{item.company}</h1>
          <strong>
            {item.name} · {item.contact}
          </strong>
          <p>
            {[item.industry, item.topic, list.sources[item.source]].filter(Boolean).join(' / ')}
          </p>
          <p className="message">{item.message || '未填写留言'}</p>
          <small>
            {formatDate(item.created)} · {item.ref}
          </small>
          <small>
            {item.original_source && '原始来源 · ' + item.original_source + '　'}
            {item.consent
              ? '隐私告知 ' + item.notice + ' · ' + formatDate(item.consent)
              : '历史记录 · 无可核实的同意时间'}
          </small>
          <p>访客只会看到网页回执。请在后台记录跟进情况。</p>
          {api.canCustomers && (
            <LinkCustomer key={'link-' + item.version} api={api} item={item} refresh={refresh} />
          )}

          {(api.canUpdate || api.role === 'admin') && (
            <FollowUpForm
              key={item.version}
              item={item}
              list={list}
              saving={saving}
              canEdit={api.canUpdate}
              canAssign={api.role === 'admin'}
              onSubmit={save}
            />
          )}
          <FollowUpHistory history={item.history} />
        </>
      )}
    </dialog>
  )
}

function FollowUpHistory({ history }: { history: FollowUp[] }) {
  return (
    <>
      <h2>跟进记录</h2>
      {history.map((event, index) => (
        <article key={index}>
          <small>
            {formatDate(event.at)} · {staffName(event.actor)}
          </small>
          <strong>
            {event.status} · {staffName(event.owner || '未分配')}
          </strong>
          {(event.previous_owner !== event.owner ||
            event.previous_department !== event.department) && (
            <small>
              交接前 {staffName(event.previous_owner || '未分配')} ·{' '}
              {event.previous_department || '无部门'} → {event.department || '无部门'}
            </small>
          )}
          <p>{event.note}</p>
          {event.due && <small>计划 {formatDate(event.due)}</small>}
        </article>
      ))}
    </>
  )
}
