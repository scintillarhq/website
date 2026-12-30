# standalone-inquiry-release Specification

## Purpose

Keep website inquiries available to authorized staff without external delivery dependencies or accidental transmission of customer details.

## Requirements

### Requirement: Independent intake

服务 SHALL 先独立完成合法请求的幂等保存并返回编号，保留来源、同意、权限和分派检查。只允许显式启用的内部短信规则异步处理符合条件的新事件，禁止向咨询人自动回信或发短信，供应商状态不得影响收件。

#### Scenario: A customer resubmits
- **WHEN** 重复提交同一有效请求
- **THEN** 只存在一个编号和一条可跟进记录，禁用通知时无可发送任务，启用时同一事件不得重复提醒

### Requirement: Disabled delivery

发布物 MUST 忽略旧 webhook 和外部表单配置，不得恢复历史渠道、自动补发或将旧任务转换为短信。通知关闭时无重试操作，历史记录按保留规则可查。隐私说明须反映实际处理方式。

#### Scenario: Upgrade with old delivery data
- **WHEN** 数据库保留历史投递或主机仍有旧配置
- **THEN** 升级不触发对外请求，员工可读取并跟进旧询盘，旧通知永不发送

#### Scenario: Visitors review privacy
- **WHEN** 浏览站内版或应急版告知
- **THEN** 清楚说明各自收件方式及网页回执边界，不引导至第三方表单，不承诺向访客发送短信或邮件，客户资料不随员工提醒发送
