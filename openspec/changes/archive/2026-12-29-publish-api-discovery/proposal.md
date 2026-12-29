## Why

官网应提供可公开读取、可验证的服务索引，方便用户找到当前环境的 IAM、数据资产服务及本站可用的接口，并避免泄露员工或运维能力。

## What Changes

- 官网和独立服务提供 Markdown 索引、OpenAPI 描述与 RFC 9727 目录，按站点模式与可信源配置生成。
- 验证路由与文档覆盖、访问范围、响应、链接与防泄露规则，写入协作约定和发布检查。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `company-site` 提供公开发现，旧版关闭站内咨询描述，持续核查访问边界。
- `restricted-deployment` 仅接纳并校验指定的三份公开发现文件。

## Impact

影响 Astro 构建、Fastify 路由、受限发布检查和文档。无数据库或运行时依赖变化。上线前需另行更新接收器和静态站点媒体类型。本次仅本地验证。
