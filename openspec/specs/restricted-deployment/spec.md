# restricted-deployment Specification

## Purpose

为官网主分支提供可复核的受限站点自动交付，隔离公开源码、授权素材与服务器状态，保证交付失败时可以继续使用上一个通过验收的版本。

## Requirements

### Requirement: Verified master release
The system SHALL deploy only the repository's current master push after build, type, application, browser and distribution checks succeed.

#### Scenario: Latest push succeeds
- **WHEN** the latest master commit passes validation
- **THEN** the restricted site reports the deployed commit and serves the validated pages and admin bundle

#### Scenario: Failed or superseded build
- **WHEN** a check fails, another branch is pushed or a stale run attempts delivery
- **THEN** the run cannot replace a newer deployment

### Requirement: Constrained delivery
The system SHALL restrict the SSH credential to a bounded release upload, pin the host identity and reject incompatible packages before switching.

#### Scenario: Untrusted input
- **WHEN** a command, invalid path, damaged file, unauthorized release mode or incompatible dependency set is supplied
- **THEN** delivery fails without running supplied commands or changing the active version

### Requirement: Recoverable isolation
The system SHALL leave public routing, server-owned media and persistent inquiry data outside the automatic release and roll back a failed activation.

#### Scenario: New release is unhealthy
- **WHEN** the readiness or restricted site smoke check fails after activation
- **THEN** the previous version is restored, rechecked and the delivery reports failure

#### Scenario: Release preserves isolation
- **WHEN** delivery succeeds
- **THEN** the public site remains unchanged, administrative routes remain isolated, and the media service still serves the original authorized video or its managed replacement

### Requirement: Protected master changes
The repository SHALL require a pull request with an up-to-date branch and a successful website check from GitHub Actions before merging to master. No actor SHALL have a ruleset bypass.

#### Scenario: Direct changes are rejected
- **WHEN** a contributor or administrator tries to push directly, force push or delete master
- **THEN** the repository rules block the operation

#### Scenario: Checks are pending, failing or out of date
- **WHEN** a pull request lacks the required check, fails validation or falls behind master
- **THEN** the merge remains blocked until the current change passes on the latest base

#### Scenario: Author merges a verified change
- **WHEN** an authorized author merges a conflict-free, current pull request with passing checks
- **THEN** no additional reviewer approval is required and the resulting master commit triggers the verified release

### Requirement: Isolated pull request validation
Pull request validation SHALL exercise the merged tree through the same release and receiver checks used for master without accessing deployment credentials, uploading a release artifact or deploying.

#### Scenario: A pull request targets master
- **WHEN** a mergeable pull request is opened, updated or reopened against master, including a documentation-only change
- **THEN** the website check validates the merge result and reports its outcome without entering the restricted environment

#### Scenario: A pull request is closed without merging
- **WHEN** a pull request is closed and master does not change
- **THEN** no delivery is triggered

### Requirement: 仅接纳官网发现文件

受限交付 SHALL 要求站点的 llms.txt、openapi.json 和 .well-known/api-catalog 三个精确路径，不扩大隐藏路径或任意扩展名范围。接收器 SHALL 保留原有包校验、健康检查与回退约束。

#### Scenario: 缺少或伪造文件
- **WHEN** 发现文件缺失、摘要有误或包引入其他隐藏路径
- **THEN** 在切换前拒绝该包

#### Scenario: 兼容回退
- **WHEN** 新版在预览站的发现正文或媒体类型有误
- **THEN** 健康检查失败，可以回退到尚无发现文件的旧基线

### Requirement: 销售数据升级与发送隔离

交付 SHALL 明确区分新旧数据库结构、依赖和媒体基线。未经主机兼容核验不得自动更新持久结构、替换固定基线或激活不兼容版本。受限站不连接真实短信渠道。旧发送端与新发送端不得同时持有实际投递能力。

#### Scenario: 旧版主机接收新版包
- **WHEN** 存储代码、库结构版本、依赖或媒体清单与已批准基线不符
- **THEN** 激活前明确拒绝，原站维持可用。须先完成隔离迁移、恢复演练和主机侧独立升级，保留兼容回退版本

#### Scenario: 迁移中断或回退
- **WHEN** 迁移、健康检查或上线验收失败
- **THEN** 保持停发，核对迁移记录及已确认收件，使用兼容当前结构的版本恢复或暂停写入并隔离修复，不覆盖现有数据库、媒体、删除日志和投递对账记录

### Requirement: 官网咨询切换与无外部表单回退

自动交付 SHALL 仅作用于受限站，独立正式发布前须确认两种包均不含飞书入口、表单嵌入、机器人或旧投递配置。生产启用站内收件 SHALL 同时验证访客和内部销售流程，切换与回退保留收件库、删除记录、媒体和授权隔离。

#### Scenario: 受限站验证成功
- **WHEN** 受限站部署后检查页面、登录、发现、咨询与后台隔离
- **THEN** 公网仍保持原状。未完成正式配置、隐私版本、保存期限、受保护备份恢复及内部处理演练时不得开放正式收件

#### Scenario: 正式切换
- **WHEN** 经授权切换到正式站内版
- **THEN** 复核原四个主页面八处入口及新增入口、移动菜单、缓存后的实际跳转与公开发现。新咨询仅在官网提交，网页取得编号，员工能在受限入口处理该编号，访客看不到后台

#### Scenario: 彻底停用飞书收件和后端
- **WHEN** 旧记录完成核对并在批准的切换窗口结束旧渠道
- **THEN** 旧表单和分享链接不能再收件，机器人、同步任务、回调、投递队列、服务凭据和运行配置均核实停用或移除。保留必要的只读历史及停用证据，不允许旧书签、后台重试、备份恢复或应急版本重新启用

#### Scenario: 暂停或回退
- **WHEN** 验收失败或需要紧急停收
- **THEN** 暂停写入和内部通知，切到已验证的同版本邮箱站并复核缓存、媒体及发现文档，保留切换窗口内的数据和对账记录，禁止启用旧飞书站点或旧通知
