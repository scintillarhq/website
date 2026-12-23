## Why

管理中心的入口同时承担会话、列表、详情和跟进编辑。列表类型还包含只在详情中出现的联系方式。服务端的路由、业务操作、媒体解析和启动配置相互依赖，部分响应又会随数据库列变化而变化。维护者很难凭局部改动判断影响范围。

## What Changes

- 按会话、咨询和媒体组织后台源码，分开 HTTP 请求、展示和状态管理。区分脱敏列表、授权详情和媒体版本的类型。
- 提取服务和运维命令共用的配置，分离 HTTP 适配、咨询读写、媒体处理与持久化。明确列出返回字段，保留现有角色、来源、会话、事务和审计规则。
- 在隔离测试中验证接口字段、错误处理、权限、操作顺序和交付边界。更新干净构建和目录导航。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

无。保持 inquiry-management、site-media-management、standalone-inquiry-release 和 restricted-deployment 的行为要求。本次为内部重构和回归验证，使用 `skip_specs: true`。

## Non-goals

不迁移生产数据，不变更身份策略、公开 API、页面文案、运行时依赖、受限站接收规则或部署权限。官网框架跨版本升级单独评估。

## Impact

涉及 apps/admin、apps/inquiry-api、仅编译期共享的接口声明和开发文档。前端静态入口、服务启动和运维命令保持兼容。通过现有 PR 检查交付，合并和部署另需授权。
