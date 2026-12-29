# Scintillar 官网

官网由 Astro 7 生成静态文件。使用 [CI 固定的 Node.js 版本](../inquiry-api/.nvmrc) 和配套的 npm，以下命令在 `apps/web` 运行。

## 本地开发

```sh
npm ci
npm run dev -- --background
```

打开启动命令打印的本地地址。用 `npm run dev -- status` 查询状态，`npm run dev -- logs` 查看日志，`npm run dev -- stop` 停止服务。

官网页面包括 `/`、`/products/`、`/tech/`、`/about/`、`/inquiry/` 和 `/privacy/`。首屏视频单独交付，需要预览时将已授权的片源放在 `public/videos/hero.mp4`，不要提交到 Git。

## 客户登录

内部超管先在 IAM 开通客户公司、用户和服务权限。官网只提供前往 IAM 业务登录页的链接，没有自助注册。客户登录后在 IAM 选择已获授权的数据资产服务。员工管理中心仍使用原有入口。

在本机启动 IAM 业务服务后，从 `apps/web` 运行以下命令。

```sh
PUBLIC_IAM_ORIGIN=http://127.0.0.1:8090 npm run build
npm run preview -- --background
```

从任意页面点击页头「客户登录」，手机上先展开「导航菜单」。浏览器在当前标签页进入 IAM 根路径。预览结束运行 `npm run preview -- stop`。

`PUBLIC_IAM_ORIGIN` 只填写可信的 IAM 业务源地址，可带端口，禁止携带账号密码、子路径、查询参数或片段。HTTP 仅用于本机回环预览，正式发布（`PUBLIC_RELEASE=yes`）须使用核准的非回环 HTTPS 地址。未设置或留空时不显示入口。更改配置后需重新构建。

## 服务发现

匿名 GET `/llms.txt` 可查看公开服务索引，`/openapi.json` 描述本站公开 HTTP 接口，`/.well-known/api-catalog` 提供各服务的绝对文档链接。邮箱版没有站内咨询 API。静态预览只提供文档和页面，站内版表单须与同源服务一起运行。

构建时用 `PUBLIC_SITE_ORIGIN` 指定本站源，独立 Astro 本机默认 `http://localhost:4321`。端口改变需显式指定实际来源并重新构建。正式构建须明确指定公开 HTTPS 源。`PUBLIC_IAM_ORIGIN` 和 `PUBLIC_OBJECTSTORE_ORIGIN` 分别填写 IAM 业务域、数据资产服务的公开源，留空的服务从索引和目录中省略。三个地址使用与客户登录相同的校验规则，不能填写内部管理地址。

示例从 `apps/inquiry-api` 运行，两项外部服务须在对应本机端口提供发现文档。

```sh
export SITE_ORIGIN=http://localhost:4322 PORT=4322
export PUBLIC_SITE_ORIGIN="$SITE_ORIGIN" PUBLIC_INQUIRY_MODE=onsite
export PUBLIC_IAM_ORIGIN=http://127.0.0.1:8091 PUBLIC_OBJECTSTORE_ORIGIN=http://localhost:8789
npm run build
npm run sites
```

按[咨询服务指南](../inquiry-api/README.md)准备演练数据和独立的服务端配置，保留这些公开环境变量启动同源服务。把 IAM 客户端凭据留在服务进程，避免其进入构建环境。

## 构建和验证

```sh
npm test
npm run build
npm run preview -- --background
```

`npm run build` 输出到 `dist/`，默认使用邮箱联系。预览结束后运行 `npm run preview -- stop`。

设置 `PUBLIC_INQUIRY_MODE=onsite` 可预览站内表单。完整提交需要同源咨询服务。所有 `PUBLIC_` 配置都应视作公开信息，参见[环境变量示例](.env.example)。

按[咨询服务指南](../inquiry-api/README.md)准备三个应用后，在 `apps/inquiry-api` 运行 `npm run sites` 验证站内版和邮箱回退版的六个页面及发布参数检查。运行 `npm run release` 可继续检查浏览器流程、敏感材料和打包结果。演练不会批准正式发布。

## 样式

[构建配置](astro.config.mjs)通过 PostCSS 依次加载 Tailwind 3 和 Autoprefixer。[全局样式](src/styles/global.css)统一引入 Tailwind 三层，[主题配置](tailwind.config.mjs)定义扫描范围、颜色和字体。

## 依赖维护

SVGO 4.1.0 声明的选择器依赖仍会触发 npm 安全公告。[依赖配置](package.json)将两个版本覆盖限定在这个版本的 SVGO 下。`npm test` 通过 Astro 的 SVG 优化器检查选择器匹配和样式内联，发布演练也会运行这项测试。

升级 Astro 或 SVGO 时先尝试移除覆盖，刷新锁文件并重跑 `npm ci`、`npm audit`、`npm test` 和发布演练。上游依赖已修复且验证通过时即可删除覆盖。
