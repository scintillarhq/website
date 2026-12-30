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

[公开配置](src/config/public-site.ts)在构建时读取。省略或留空 `PUBLIC_IAM_ORIGIN` 时，导航和服务目录同时省略客户入口。启用时只填可信的 HTTPS 源，可带端口，路径只允许根目录。不要填用户信息、查询、片段或回调地址。非发布预览允许以 `localhost`、`127.0.0.1` 或 `[::1]` 为主机的 HTTP 源。发布构建须使用已核准的非回环 HTTPS 源。修改配置后需重新构建，详见[本机联调](#客户登录与本机联调)。

## 服务发现

匿名 GET `/llms.txt` 可查看公开服务索引，`/openapi.json` 描述本站公开 HTTP 接口，`/.well-known/api-catalog` 提供各服务的绝对文档链接。邮箱版没有站内咨询 API。静态预览只提供文档和页面，站内版表单须与同源服务一起运行。

构建时用 `PUBLIC_SITE_ORIGIN` 指定本站源，独立 Astro 本机默认 `http://localhost:4321`。端口改变需显式指定实际来源并重新构建。正式构建须明确指定公开 HTTPS 源。`PUBLIC_IAM_ORIGIN` 和 `PUBLIC_OBJECTSTORE_ORIGIN` 分别填写 IAM 业务域、数据资产服务的公开源，留空的服务从索引和目录中省略。页面链接和公开目录共用客户登录的源校验规则。所有公开地址均不得使用内部管理地址。

以下命令在独立开发副本的 `apps/inquiry-api` 中运行。两项外部服务须在对应端口提供发现文档。常规演练会清空客户入口，因此最后一步为本机联调单独重建站内版。

```sh
export SITE_ORIGIN=http://localhost:4322 PORT=4322
export PUBLIC_SITE_ORIGIN="$SITE_ORIGIN" PUBLIC_INQUIRY_MODE=onsite
export PUBLIC_IAM_ORIGIN=http://127.0.0.1:8091 PUBLIC_OBJECTSTORE_ORIGIN=http://localhost:8789
npm run build
npm run sites
PUBLIC_RELEASE=no npm --prefix ../web run build -- --outDir ../inquiry-api/release/site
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

按[咨询服务指南](../inquiry-api/README.md)准备三个应用后，在 `apps/inquiry-api` 运行 `npm run sites` 验证站内版、邮箱回退版和独立登录预览的六个页面及发布参数。运行 `npm run release` 可继续检查浏览器流程、敏感材料和打包结果。演练不会批准正式发布。

## 客户登录与本机联调

使用合成账号和专用测试环境。先按 IAM 的 `docs/deployment.md` 和 ObjectStorage 的 `docs/validation/platform.md` 启动两端。IAM 使用 `http://127.0.0.1:8090`，工作台使用 `http://localhost:8788`。官网在 `apps/web` 安装依赖后可用以下命令启动静态预览。

```sh
PUBLIC_IAM_ORIGIN=http://127.0.0.1:8090 npm run build
python3 -m http.server 4321 --bind 127.0.0.1 --directory dist
```

在 PowerShell 中先运行 `$env:PUBLIC_IAM_ORIGIN = 'http://127.0.0.1:8090'` 再执行 `npm run build`，完成后用 `Remove-Item Env:PUBLIC_IAM_ORIGIN` 清除本次设置。打开 `http://127.0.0.1:4321/`，在桌面页头或手机导航菜单按“客户登录”。浏览器直接打开 IAM 业务首页。完成首次改密并重新登录后，核对服务中心的企业、工作台入口和统一退出。

网页只提供链接。请将 IAM 应用客户端配置留在工作台服务端。发布演练通过独立的 `portal-preview` 目录验证入口，默认站内版和邮箱回退版均不带测试地址。

### 同时验证站内咨询

需要提交表单时，使用[咨询服务的本地环境](../inquiry-api/README.md#从空目录运行)。在无母片的独立检出中用演练片和临时数据目录，按该手册构建、运行 `seed` 并配置员工 IAM。不要覆盖已有版本或使用日常账号。

`npm run sites` 会隔离登录预览。要在同一页验证两个入口，在上述独立检出里从 `apps/web` 运行以下命令，单独重建开发服务器使用的站内目录。

```sh
PUBLIC_RELEASE=no PUBLIC_INQUIRY_MODE=onsite PUBLIC_SITE_ORIGIN=http://localhost:4175 \
  PUBLIC_IAM_ORIGIN=http://127.0.0.1:8090 \
  npm run build -- --outDir ../inquiry-api/release/site
cd ../inquiry-api
npm start
```

打开 `http://localhost:4175/products/`，从业务场景进入咨询并提交合成内容，核对回执编号。从页头进入 IAM 后核对服务入口。另开独立的浏览器上下文访问 `http://localhost:4175/admin/`，使用 IAM 员工测试账号确认只收到一条咨询，列表联系方式已脱敏。保存跟进后重新打开记录。客户和员工分别退出会话。

这一步只用于本机开发，和 4321 端口的工作台脚本分开运行。完成后停止进程，再用 `npm run sites` 恢复默认演练目录。交付前须重新执行完整的发布演练。

## 样式

[构建配置](astro.config.mjs)通过 PostCSS 依次加载 Tailwind 3 和 Autoprefixer。[全局样式](src/styles/global.css)统一引入 Tailwind 三层，[主题配置](tailwind.config.mjs)定义扫描范围、颜色和字体。

## 依赖维护

SVGO 4.1.0 声明的选择器依赖仍会触发 npm 安全公告。[依赖配置](package.json)将两个版本覆盖限定在这个版本的 SVGO 下。`npm test` 通过 Astro 的 SVG 优化器检查选择器匹配和样式内联，发布演练也会运行这项测试。

升级 Astro 或 SVGO 时先尝试移除覆盖，刷新锁文件并重跑 `npm ci`、`npm audit`、`npm test` 和发布演练。上游依赖已修复且验证通过时即可删除覆盖。

## 产品与咨询入口

六页共用四个主导航。首页影片下依次展示工业智能体、数据管理平台和能力介绍。[产品与服务](src/pages/products/index.astro)的两个入口分别到 `#industrial-agent` 与 `#data-management`。数据管理平台以原创矢量流程图展示图像归集、缺陷标注、组织数据集和导出。沿用 11 个媒体文件、18 处引用。首页与管理中心只复用可公开交付的 U1 0.3.1 品牌变量。

正式构建两版均需指定 `PUBLIC_INQUIRY_MODE`、`PUBLIC_RELEASE=yes`、`PUBLIC_APPROVED=yes`、已核准备案、告知版本、保留天数和公开源。独立静态预览默认邮箱版。客户登录只向已配置的业务源根路径发起无来源跳转。账号由平台超级管理员开通，后续改密、绑定邮箱及其他登录方式由 IAM 处理。

- `onsite` 以站内链接进入原生表单，六页页头和五处正文来源分别传递，不转发其他查询参数。按来源预选方向，修改方向保留原入口。失败时保留当前输入，超时请勿刷新，原内容重试沿用请求编号。回执只在网页显示。
- `legacy` 仅提供销售邮箱。两版均不接入外部收件表单。正式切换和回退遵循[主机与旧渠道检查表](../../ops/restricted/README.md#官网切换与旧渠道退役)。
