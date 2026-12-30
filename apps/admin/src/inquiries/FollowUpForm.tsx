import type { FormEvent } from 'react'
import type { InquiryDetail, InquiryList } from '../../../contracts/admin'
import { dueInput, staffName } from '../format'

type Props = {
  item: InquiryDetail
  list: Pick<InquiryList, 'owners' | 'states'>
  saving: boolean
  canEdit: boolean
  canAssign: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function FollowUpForm({ item, list, saving, canEdit, canAssign, onSubmit }: Props) {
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
          <select disabled={!canEdit} name="status" defaultValue={item.status}>
            {list.states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      {canAssign && (
        <label>
          其他在岗员工 ID（选填）
          <input name="target" placeholder="填写后替代上方选择" />
        </label>
      )}
      {canAssign && (
        <label>
          负责人主部门 ID
          <input name="department" defaultValue={item.department || ''} />
          <small>分派时须填写在职员工的主部门。改派或取消会停止原负责人的待发提醒。</small>
        </label>
      )}
      {canEdit && (
        <>
          <label>
            下次跟进（北京时间）
            <input name="due" type="datetime-local" defaultValue={dueInput(item.due)} />
          </label>
          <label>
            跟进备注
            <textarea name="note" rows={3} maxLength={2000} />
          </label>
        </>
      )}
      <button disabled={saving} className="primary">
        {canEdit ? '保存跟进' : '保存分派'}
      </button>
    </form>
  )
}
