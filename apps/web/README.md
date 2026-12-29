# Scintillar 官网

官网由 Astro 7 生成静态文件。使用 [CI 固定的 Node.js 版本](../inquiry-api/.nvmrc) 和配套的 npm，以下命令在 `apps/web` 运行。

## 本地开发

```sh
npm ci
npm run dev -- --background
```

打开启动命令打印的本地地址。用 `npm run dev -- status` 查询状态，`npm run dev -- logs` 查看日志，`npm run dev -- stop` 停止服务。

站点有六个路由，分别是 `/`、`/products/`、`/tech/`、`/about/`、`/inquiry/` 和 `/privacy/`。首屏视频单独交付，需要预览时将已授权的片源放在 `public/videos/hero.mp4`，不要提交到 Git。

## 构建和验证

```sh
npm test
npm run build
npm run preview -- --background
```

`npm run build` 输出到 `dist/`，默认使用邮箱联系。预览结束后运行 `npm run preview -- stop`。

设置 `PUBLIC_INQUIRY_MODE=onsite` 可预览站内表单。完整提交需要同源咨询服务。所有 `PUBLIC_` 配置都应视作公开信息，参见[环境变量示例](.env.example)。

按[咨询服务指南](../inquiry-api/README.md)准备三个应用后，在 `apps/inquiry-api` 运行 `npm run sites` 验证站内版、邮箱回退版和独立登录预览的六个页面及发布参数。运行 `npm run release` 可继续检查浏览器流程、敏感材料和打包结果。演练不会批准正式发布。

## 客户登录与本机联调

[公开配置](src/config/public-site.ts)只在构建时解析。省略 `PUBLIC_IAM_ORIGIN` 或留空时隐藏“客户登录”。启用时填完整 HTTPS 源，可带端口，路径只允许根目录。不要填用户信息、查询串、片段或登录回调。非发布预览也支持以 `localhost`、`127.0.0.1` 或 `[::1]` 为主机的 HTTP 源。更换或撤销入口后重新构建。

使用合成账号和专用测试环境。先按 IAM 的 `docs/deployment.md` 和 ObjectStorage 的 `docs/validation/platform.md` 启动两端。IAM 使用 `http://127.0.0.1:8090`，工作台使用 `http://localhost:8788`。官网在 `apps/web` 安装依赖后可用以下命令启动静态预览。

```sh
PUBLIC_IAM_ORIGIN=http://127.0.0.1:8090 npm run build
python3 -m http.server 4321 --bind 127.0.0.1 --directory dist
```

在 PowerShell 中先运行 `$env:PUBLIC_IAM_ORIGIN = 'http://127.0.0.1:8090'` 再执行 `npm run build`，完成后用 `Remove-Item Env:PUBLIC_IAM_ORIGIN` 清除本次设置。打开 `http://127.0.0.1:4321/`，在桌面页头或手机导航菜单按“客户登录”。浏览器直接打开 IAM 业务首页。完成首次改密并重新登录后，核对服务中心的企业、工作台入口和统一退出。

网页只提供链接。请将 IAM 应用客户端配置留在工作台服务端。发布演练通过独立的 `portal-preview` 目录验证入口，默认站内版和邮箱回退版均不带测试地址。

## 样式

[构建配置](astro.config.mjs)通过 PostCSS 依次加载 Tailwind 3 和 Autoprefixer。[全局样式](src/styles/global.css)统一引入 Tailwind 三层，[主题配置](tailwind.config.mjs)定义扫描范围、颜色和字体。

## 依赖维护

SVGO 4.1.0 声明的选择器依赖仍会触发 npm 安全公告。[依赖配置](package.json)将两个版本覆盖限定在这个版本的 SVGO 下。`npm test` 通过 Astro 的 SVG 优化器检查选择器匹配和样式内联，发布演练也会运行这项测试。

升级 Astro 或 SVGO 时先尝试移除覆盖，刷新锁文件并重跑 `npm ci`、`npm audit`、`npm test` 和发布演练。上游依赖已修复且验证通过时即可删除覆盖。

### 同时验证站内咨询

需要提交表单时，使用[咨询服务的本地环境](../inquiry-api/README.md#从空目录运行)。在无母片的独立检出中用演练片和临时数据目录，按该手册执行构建、`seed` 和 `add`。不要覆盖已有版本或使用日常账号。

`npm run sites` 会隔离登录预览。要在同一页验证两个入口，在上述独立检出里从 `apps/web` 运行以下命令，单独重建开发服务器使用的站内目录。

```sh
PUBLIC_RELEASE=no PUBLIC_INQUIRY_MODE=onsite \
  PUBLIC_IAM_ORIGIN=http://127.0.0.1:8090 \
  npm run build -- --outDir ../inquiry-api/release/site
cd ../inquiry-api
npm start
```

打开 `http://localhost:4175/products/`，从业务场景进入咨询并提交合成内容，核对回执编号。从页头进入 IAM 后核对服务入口。另开独立的浏览器上下文访问 `http://localhost:4175/admin/`，使用本地后台账号确认只收到一条咨询，列表联系方式已脱敏。保存跟进后重新打开记录。客户登录和后台登录分别退出。

这一步只用于本机开发，和 4321 端口的工作台脚本分开运行。完成后停止进程，再用 `npm run sites` 恢复默认演练目录。交付前须重新执行完整的发布演练。
