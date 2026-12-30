import { staffName } from '../format'
import type { FormEvent } from 'react'
import type { InquiryList } from '../../../contracts/admin'

type Props = { list?: InquiryList; onApply: (filters: string) => void }

export function InquiryFilters({ list, onApply }: Props) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = new URLSearchParams()
    new FormData(event.currentTarget).forEach((value, name) => {
      if (typeof value === 'string' && value) query.set(name, value)
    })
    onApply(query.toString())
  }

  return (
    <form className="filters" onSubmit={submit} onReset={() => onApply('')}>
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
          <option key={s} value={s}>
            {staffName(s)}
          </option>
        ))}
      </select>
      <input name="department" placeholder="部门 ID" aria-label="按部门筛选" />
      <select name="source" aria-label="来源">
        <option value="">全部来源</option>
        {Object.entries(list?.sources || {}).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <button className="primary">筛选</button>

      <button type="reset">重置</button>
    </form>
  )
}
