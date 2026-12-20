## Why

每次合并后手工传包和切换，容易造成主分支与受限站点不一致。备案审核期间需要一条无需开放公网回调的可验证路径。

## What Changes

- GitHub Actions 接收 master 的推送事件，执行干净构建、自动测试与受限站点部署。
- 仅允许专用密钥投递受限包。真实视频沿用服务器授权文件，保留独立数据、原站与回退能力。
- 实测成功推送与失败保护，记录原生 Webhook 后续接入条件，防止双重触发。

## Capabilities

### New Capabilities

- `restricted-deployment` 约束主分支自动交付的触发、权限、校验、切换与失败行为。

### Modified Capabilities

无。

## Impact

GitHub Actions、仓库密钥、阿里云既有 SSH 入口、受限站点的隔离服务及运维记录。无新增云产品，不改正式域名、生产库、公网 Nginx 或业务接口。
