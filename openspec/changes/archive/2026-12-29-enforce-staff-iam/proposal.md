## Why

官网内部人员仍可通过本地密码和角色访问咨询和媒体，IAM 停用账号或撤权无法阻止该路径。需要把员工服务迁移到统一身份和逐次授权。

## What Changes

- **BREAKING** 管理中心仅接入 IAM 内部员工的业务域授权码登录，停止接受旧账号、会话和本地开户。
- 所有咨询管理、媒体、会话业务仅使用一个 HttpOnly 会话 Cookie，服务端在线检查 IAM 主体、租户、应用、资源与动作。官网无现有机机业务接口。
- 明确公开咨询、静态材料、登录回调与健康检查的边界，保留客户入口和员工操作隔离。

## Capabilities

### New Capabilities

### Modified Capabilities

- `inquiry-management` 统一员工会话、在线授权、咨询归属及公开例外。
- `site-media-management` 按媒体操作校验，并在长上传落库前复核。

## Impact

涉及官网咨询服务、管理中心、测试与运维说明。依赖部署方配置 IAM 业务客户端并为员工授予平台权限。保留 SQLite 结构与旧业务数据。
