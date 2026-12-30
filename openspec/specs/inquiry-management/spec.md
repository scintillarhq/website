# inquiry-management Specification

## Purpose

Preserve website inquiries for authorized staff, support accountable follow-up and keep customer details out of notification channels and public responses.

## Requirements

### Requirement: Durable and repeatable acceptance

服务 SHALL 校验并保存原始咨询、来源、提交时间、主动确认时间及告知版本，每个请求标识只成功提交一次。成功提交才返回编号。匿名访客不得读取历史资料。仅允许对新提交生成一个符合内部短信规则的处理事件，禁用状态不产生可发送任务。访客不收自动消息。

#### Scenario: A visitor retries after losing a response
- **WHEN** 并发或重复提交相同标识和内容
- **THEN** 始终返回同一编号，仅一条询盘，内部提醒不重复。相同标识不同内容返回冲突且不改原记录

#### Scenario: Invalid, abusive or uncommitted submission
- **WHEN** 缺少字段或有效同意、来源不符、超限或保存失败
- **THEN** 不返回成功编号，不留部分记录或提醒，不在响应或普通日志披露联系方式、正文或凭据

### Requirement: Independent notification delivery

咨询受理和人工跟进 SHALL 与外部投递解耦。管理员可看到内部短信是否启用及授权范围内的处理结果。禁用时不提供发送操作。历史通知保留在原受控范围内，不能调用旧渠道重试。

#### Scenario: A previous delivery failed
- **WHEN** 获准管理员查看旧版失败消息或调用原重试入口
- **THEN** 可继续跟进询盘并保留旧状态，旧补发请求返回冲突，不发消息、不生成新询盘或短信

### Requirement: Staff authentication and record-level access

后台 SHALL 要求具名内部员工完成 IAM 密码与第二因子认证，限制登录失败、拒绝跨站写入，过期、退出或停用后禁止访问。员工按有效动作及本人、部门、全域范围访问和分派记录。列表联系方式脱敏，敏感读取、改动及拒绝须留受限且无原始个人资料的审计。

#### Scenario: A member requests another owner's data
- **WHEN** 本人范围员工更换记录号、搜索、统计、尝试转派他人记录
- **THEN** 后端不返回越权详情、计数或联系方式，不改变分派

#### Scenario: Authentication is missing or has expired
- **WHEN** 仅完成一个因子、会话失效或受保护写入缺少防伪凭据
- **THEN** 拒绝操作且不返回业务数据

### Requirement: Actionable inquiry history

后台 SHALL 提供待处理、已分派和逾期待办，分页、公司搜索、状态、负责人、来源与部门筛选，展示原始询盘、关联关系及时间线。跟进包括时间、经办人、结果和下次行动，支持待处理、已联系、跟进中、归档、无效及重新打开。

#### Scenario: Reassigning and following up
- **WHEN** 有权员工分派或交接询盘，经办人设置到期时间、归档后重新打开
- **THEN** 状态、筛选、计数、时序及处理人一致。旧负责人仅凭原分派不能继续访问，过时提醒取消

#### Scenario: Simultaneous editing or unsafe content
- **WHEN** 并发提交旧版本，或客户输入和员工备注含标记
- **THEN** 拒绝覆盖较新修改，原留言和备注按文本显示，不执行脚本

### Requirement: Reconciled historical intake
The system SHALL support read-only preview, full and incremental imports of authorized historical CSV exports. It MUST preserve available original timestamps, sources and content, distinguish unknown historic consent from new consent and suppress historic notifications.

#### Scenario: Replaying a partially imported file
- **WHEN** the operator imports a batch containing new rows, identical source IDs, changed contents, missing stable IDs or invalid values
- **THEN** new rows import once, identical rows are skipped, ambiguous rows are isolated, and the three counts reconcile to the input total
- **AND** preview writes nothing and repeated runs preserve staff updates without merging distinct inquiries from the same person

### Requirement: Recoverable and limited retention

服务 SHALL 在线生成可核验的一致备份，在隔离目录恢复询盘、客户、联系人、关系、备注、任务和媒体。删除与到期适用于所有受影响副本。恢复不得自动重新启用旧身份、已删除数据或外部发送。

#### Scenario: Validating an isolated recovery
- **WHEN** 删除或投递异常后恢复备份
- **THEN** 核验备份时点的完整性、数量和关联，重放最新删除决定和到期规则，清除会话并保持停发

#### Scenario: Retention expires
- **WHEN** 批准删除或到达保留期限
- **THEN** 删除相应个人资料及衍生副本、停止待办提醒，仅留必要无正文审计，避免影响其他有独立保留依据的记录

### Requirement: IAM staff sessions and inquiry permissions

后台 SHALL 使用授权码、PKCE 和 MFA，仅允许网站平台租户内具名内部员工。每个业务请求只接受唯一应用 HttpOnly 会话，逐次在线校验员工、租户、应用、真实资源、动作及范围。机器或本地凭据不得代替人员访问。

#### Scenario: Sign in and sign out
- **WHEN** 员工完成一次性 state 绑定回调并以有效 Origin、CSRF 退出
- **THEN** 浏览器只获得不透明会话句柄，退出撤销上游会话及本地句柄

#### Scenario: Mixed or unavailable authority
- **WHEN** 身份重复或混用，会话、授权或 IAM 主服务不可用、过期或无效
- **THEN** 拒绝操作且无本地放行或信息泄露

#### Scenario: Read, update and assignment are distinct
- **WHEN** 查看列表、详情、修改内容或分派
- **THEN** 逐动作核对读取、更新、分派范围。本人按稳定员工标识匹配，部门按有效范围过滤，分派需额外授权，读取与分派互不推导

#### Scenario: Explicit public routes
- **WHEN** 匿名访问已发布内容或提交官网咨询
- **THEN** 公开静态资源仍可用，提交保留来源、限流、同意和内容校验。健康仅回环可用，未声明业务路径默认拒绝
