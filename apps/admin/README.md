# 官网管理中心

[代码导航](../../README.md#代码导航) · [服务启动与联调](../inquiry-api/README.md#从空目录运行) · [架构与接口](../../docs/website-architecture.md)

React 管理中心使用同源的 `/api/admin/`。开发时从咨询服务的 `/admin/` 打开，独立构建的静态文件需要同源服务提供会话和业务接口。

## 目录分工

| 入口 | 职责 |
| --- | --- |
| [App.tsx](src/App.tsx) | 恢复会话、切换页面和处理退出 |
| [api.ts](src/api.ts) | 为当前成员组装请求方法，提供稳定的组件导入入口 |
| [http.ts](src/http.ts) | 请求编码、取消信号、会话过期和面向用户的错误文案 |
| [session](src/session/) | 登录、恢复当前成员 |
| [inquiries](src/inquiries/) | 列表筛选、分页、咨询详情与跟进 |
| [media](src/media/) | 素材预览、上传、发布与回退 |
| [接口声明](../contracts/admin.d.ts) | 服务和管理端共用的编译期契约 |
| [请求测试](test/api.test.mjs) | 用合成响应验证请求参数、会话隔离和错误处理 |

## 本地验证

从 `apps/admin` 运行以下命令。Node.js 版本与[咨询服务](../inquiry-api/.nvmrc)相同。

```sh
npm ci
npm run check
npm run build
```

检查先运行 TypeScript，再由 Node.js 直接执行请求测试。仅复测请求时运行 `npm test`。构建只生成 `dist/index.html`、`dist/main.js` 和 `dist/main.css`。制作交付包前，在干净检出中执行[完整浏览器和发布演练](../inquiry-api/README.md#从空目录运行)。

新增操作时，先在对应业务目录定义参数和请求，再由 `createAdminApi` 绑定同一个成员会话。保留服务端的权限、字段与版本检查，页面只显示可公开的错误提示。
