## Why

官网锁定的 Astro 5 构建依赖在 npm 审计中有严重和高危项，原 Tailwind 集成的兼容范围止于 Astro 5。需在不改变站点外观和受限站运行时的前提下升级构建工具。

## What Changes

- 在独立分支更新 Astro 和官网锁文件，用 PostCSS 加载原 Tailwind 3 和 Autoprefixer。
- 验证两种发布模式、六个路由的布局、浏览器交互、构建安全检查和受限站传输包。
- 记录干净安装、版本条件和升级验证方式。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

无。工具链变化沿用现有站点、品牌、媒体、动效与交付要求，设置 `skip_specs: true`。

## Non-goals

不更改品牌、文案、媒体、业务接口、服务端依赖、Node 版本、受限站接收器或部署权限。

## Impact

仅官网构建依赖、构建配置及对应演练和文档。依然生成静态站。跨主版本升级已获授权，独立 PR 验证。
