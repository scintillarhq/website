import type { FormEvent } from 'react'
import type { InquiryDetail, InquiryList } from '../../../contracts/admin'
import { dueInput, staffName } from '../format'

type Props = {
  item: InquiryDetail
  list: Pick<InquiryList, 'owners' | 'states'>
  saving: boolean
  canAssign: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function FollowUpForm({ item, list, saving, canAssign, onSubmit }: Props) {
  return (
    <form onSubmit={onSubmit}>
      <div className="filters">
        <label>
          负责人
          <select name="owner" disabled={!canAssign} defaultValue={item.owner || ''}>
            <option value="">未分配</option>
            {list.owners.map((o) => (
              <option key={o} value={o}>
                {staffName(o)}
              </option>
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
        <input name="due" type="datetime-local" defaultValue={dueInput(item.due)} />
      </label>
      <label>
        跟进备注
        <textarea name="note" rows={3} maxLength={2000} />
      </label>
      <button disabled={saving} className="primary">
        保存跟进
      </button>
    </form>
  )
}
