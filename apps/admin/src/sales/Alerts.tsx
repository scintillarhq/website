import { useState } from 'react'
import type { AdminApi } from '../api'
import type { AlertKind } from '../../../contracts/admin'
import { formatDate } from '../format'
import { useSales, field } from './useSales'
const modes = { off: '关闭', simulate: '模拟', live: '正式' }
const kinds = { new_inquiry: '新咨询', follow_up: '到期跟进' }
const states: Record<string, string> = {
  pending: '待处理',
  checking: '核验中',
  paused: '暂存',
  sending: '处理中',
  accepted: '已受理',
  delivered: '已送达',
  unknown: '需对账',
  cancelled: '已取消',
  failed: '已失败',
  expired: '已过期',
}
const reasons: Record<string, string> = {
  unresolved: '接收人或规则不唯一',
  maintenance: '维护中',
  quota: '已达限额',
  recipient: '号码已变化',
  rule: '规则已变更',
  policy: '策略变更',
  changed: '记录已更新',
  authority: '授权不可用',
  expired: '已过期',
}

export function Alerts({ api }: { api: AdminApi }) {
  const model = useSales('alerts', (signal) => api.alerts(signal), api)
  const data = model.result
  const [kind, setKind] = useState<AlertKind>('new_inquiry')
  const [id, select] = useState('')
  const recipient = data?.recipients.find((r) => r.principal === id)
  return (
    <>
      <div className="line">
        <h1>内部提醒</h1>
        <button onClick={model.reload}>刷新状态</button>
      </div>
      <p role="alert">{model.error}</p>
      {data && (
        <>
          <p role="status">
            {modes[data.mode]} · {data.paused ? '已暂停' : '已运行'} · 第 {data.generation} 版
          </p>
          <p>仅向指定在职员工发送固定待办提示。开关由运维独立控制，受理后需另查送达结果。</p>
          <div className="sales">
            <section className="card">
              <h2>员工通知号码</h2>
              {!data.configured && <p>尚未配置号码保护密钥，暂不能登记。</p>}
              {data.recipients.map((r) => (
                <button
                  key={r.principal}
                  className="record"
                  aria-pressed={id === r.principal}
                  onClick={() => select(r.principal)}
                >
                  {r.principal}
                  <small>
                    {r.verified ? '已核验' : '待核验'} · 保存至 {formatDate(r.expires)}
                  </small>
                </button>
              ))}
              <form
                autoComplete="off"
                key={id + ':' + recipient?.version}
                onSubmit={(e) => {
                  e.preventDefault()
                  const form = e.currentTarget,
                    values = new FormData(form)
                  const verify = values.has('verify')
                  const principal = field(values, 'principal')
                  void model.run(
                    () =>
                      api.recipient({
                        principal,
                        phone: field(values, 'phone'),
                        verify,
                        confirmed: verify,
                        version: recipient?.version ?? 0,
                      }),
                    () => {
                      form.reset()
                      select(principal)
                    },
                  )
                }}
              >
                <fieldset disabled={model.saving || !data.configured}>
                  <label>
                    员工 ID
                    <input required name="principal" readOnly={!!id} defaultValue={id} />
                  </label>
                  <label>
                    独立通知号码
                    <input
                      required
                      type="tel"
                      name="phone"
                      placeholder="国际区号以 + 开头"
                      maxLength={16}
                    />
                  </label>
                  <small>登记或换号后须线下核验，再次输入号码。更换号码会取消旧提醒。</small>
                  {recipient && (
                    <label className="confirm">
                      <input type="checkbox" name="verify" />
                      已与员工独立核实，确认上述号码
                    </label>
                  )}
                  <button className="primary">{id ? '保存核验或换号' : '登记号码'}</button>
                  {id && (
                    <button type="button" onClick={() => select('')}>
                      新增员工
                    </button>
                  )}
                </fieldset>
              </form>
            </section>
            <section className="card">
              <h2>值班与到期规则</h2>
              <p>
                每个来源只能匹配一条启用的规则。无匹配、多个匹配或授权不明时均停发。变更或停用规则会取消受影响的待发任务。
              </p>
              {data.rules.map((rule) => (
                <article key={rule.id}>
                  <div className="line">
                    <strong>
                      {kinds[rule.kind]} · {data.sources[rule.source] || '所有来源'}
                    </strong>
                    <button
                      disabled={model.saving}
                      onClick={() => model.run(() => api.rule({ ...rule, enabled: !rule.enabled }))}
                    >
                      {rule.enabled ? '停用规则' : '启用规则'}
                    </button>
                  </div>
                  <small>
                    {rule.principal || '按当前负责人'} · 版本 {rule.version}
                  </small>
                </article>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const form = e.currentTarget,
                    values = new FormData(form)
                  void model.run(
                    () =>
                      api.rule({
                        kind,
                        source: field(values, 'source'),
                        principal: field(values, 'principal') || null,
                        enabled: true,
                        version: 0,
                      }),
                    () => {
                      form.reset()
                      setKind('new_inquiry')
                    },
                  )
                }}
              >
                <div className="filters">
                  <label>
                    提醒类型
                    <select value={kind} onChange={(e) => setKind(e.target.value as AlertKind)}>
                      <option value="new_inquiry">新咨询</option>
                      <option value="follow_up">到期跟进</option>
                    </select>
                  </label>
                  <label>
                    适用来源
                    <select name="source">
                      <option value="*">所有来源</option>
                      {Object.entries(data.sources).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {kind === 'new_inquiry' ? (
                  <label>
                    值班员工
                    <select required name="principal">
                      <option value="">请选择已核验员工</option>
                      {data.recipients
                        .filter((r) => r.verified)
                        .map((r) => (
                          <option key={r.principal}>{r.principal}</option>
                        ))}
                    </select>
                  </label>
                ) : (
                  <p>跟进到期仅提醒当前已分派且已核验的负责人。</p>
                )}
                <button className="primary" disabled={model.saving}>
                  添加并启用规则
                </button>
              </form>
              <h2>最近提醒</h2>
              {!data.events.length && <p>暂无提醒记录</p>}
              {data.events.map((event) => (
                <article key={event.id}>
                  <strong>
                    {kinds[event.kind]} · {states[event.state] || '待核对'} {reasons[event.reason]}
                  </strong>
                  <small>
                    {event.mode === 'simulate' ? '模拟' : '正式'} · {formatDate(event.due)} · 尝试{' '}
                    {event.attempt} 次
                  </small>
                </article>
              ))}
            </section>
          </div>
        </>
      )}
    </>
  )
}
