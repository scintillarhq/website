## Why

员工能在现有后台跟进单条咨询，却难以判断同一客户的多次需求由谁负责，也无法及时获知新询盘。需要把客户、联系人、询盘和跟进串联起来，严格区分销售、媒体、通知权限，让指定内部负责人收到不含客户资料的短信提醒。

## What Changes

- 在现有 React 管理中心扩展轻量销售管理，保留每份原始询盘及编号，支持待核实关联、分配、转交、到期跟进、历史记录、审计和删除。
- **BREAKING** 从单一后台角色扩展为 IAM 动作与本人、部门、全域范围。销售分配、客户管理、媒体管理和通知配置相互独立。客户资料不等同于 IAM 租户、用户或服务授权。
- **BREAKING** 在原先全面停用通知的规则中，单独允许经明确启用、经核验的内部短信。网页提交仅返回编号，不通知访客。旧飞书表单、机器人、历史投递和补发接口继续停用。
- 采用独立的短信任务、模拟器、发送前复核、去重、回执及有限重试。迁移、切换、恢复期间禁止真实发送。按新数据结构校验主机兼容与回退。

## Capabilities

### New Capabilities

- `sales-customers` 规范客户、联系人和多条询盘之间的关系、归属、权限、隐私与审计。
- `staff-sms-alerts` 规范内部接收人、通知条件、异步投递、故障与恢复。

### Modified Capabilities

- `inquiry-management` 调整收件与通知边界、员工范围、跟进及恢复。
- `standalone-inquiry-release` 保留独立收件，限定唯一允许的通知通道。
- `site-media-management` 允许仅具备媒体权限的员工独立访问媒体功能。
- `restricted-deployment` 增加新库结构、受限主机基线和暂停发送的升级验收。

## Impact

涉及 `apps/admin`、`apps/contracts`、`apps/inquiry-api`、`ops/restricted`、运维和恢复手册。依赖 I1 `model-organizations-and-access` 的员工、任职、部门及实时鉴权，复用 U1 `expand-shared-ui-sdk` 的品牌变量。以现有收件协议独立验证，正式开放与 W1 `redesign-site-and-inquiries` 联验。排除自动开户、完整商机合同系统、批量营销、后台整体改写及真实短信发送操作。
