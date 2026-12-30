import type { InquiryList, InquirySummary } from '../../../contracts/admin'
import { formatDate, staffName } from '../format'

const pageSize = 15

type Props = {
  list?: InquiryList
  page: number
  onOpen: (ref: string) => void
  onPage: (page: number) => void
}

function isOverdue(item: InquirySummary) {
  return item.due !== null && item.due < Date.now() && !['已归档', '无效'].includes(item.status)
}

export function InquiryTable({ list, page, onOpen, onPage }: Props) {
  return (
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
        <button className="row" key={item.ref} onClick={() => onOpen(item.ref)}>
          <span>
            <strong>{item.company}</strong>
            <small>{item.masked}</small>
          </span>
          <span>{list.sources[item.source]}</span>
          <span>
            <mark>{item.status}</mark>
          </span>
          <span>{staffName(item.owner || '未分配')}</span>
          <span>{formatDate(item.created)}</span>
          <span className={isOverdue(item) ? 'warning' : ''}>{formatDate(item.due)} ›</span>
        </button>
      ))}
      {list && !list.total && <p className="empty">暂无符合条件的咨询</p>}
      <div className="line pager">
        <span>
          共 {list?.total || 0} 条 · 第 {page} 页
        </span>
        <div>
          <button disabled={page <= 1} onClick={() => onPage(page - 1)}>
            上一页
          </button>{' '}
          <button
            disabled={!list || page * pageSize >= list.total}
            onClick={() => onPage(page + 1)}
          >
            下一页
          </button>
        </div>
      </div>
    </section>
  )
}
