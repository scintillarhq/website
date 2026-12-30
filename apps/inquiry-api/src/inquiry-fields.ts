import type { InquiryStatus } from '../../contracts/admin.js'
import { requireThat, str } from './store.js'

export const states: InquiryStatus[] = ['待处理', '已联系', '跟进中', '已归档', '无效']

export function validContact(value: string) {
  return (
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) || /^\+?\d{7,15}$/.test(value.replace(/[ -]/g, ''))
  )
}

export function inquiryFields(input: Record<string, unknown>, channel: 'website' | 'import') {
  const name = str(input.name, 60)
  const company = str(input.company, 120)
  const contact = str(input.contact, 160)
  const industry = str(input.industry, 60, true)
  const topic = str(input.topic, 60, true)
  const message = str(input.message, 2000, true)
  requireThat(validContact(contact))
  if (channel === 'website') {
    requireThat(
      ['', '工业智能体', '手机中框外观缺陷检测', '数据管理平台', '商务合作', '其他'].includes(
        topic,
      ),
    )
  }
  // Order is part of both the stored fingerprint and the insert parameter list.
  return [name, company, contact, industry, topic, message] as const
}
