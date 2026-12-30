# 官网咨询服务与管理中心

本目录是命令的工作目录。咨询和媒体管理对应 OpenSpec 规格 `inquiry-management` 和 `site-media-management`。生产上线需单独验收。首版单机、单服务进程，使用 SQLite WAL 和本机文件系统。开发、演练都不需要云账号。

## 模块导航

| 改动目标 | 入口与边界 |
| --- | --- |
| 进程与配置 | [server.ts](src/server.ts) 和 [ops.ts](src/ops.ts) 共用 [config.ts](src/config.ts)。只有本地预览注册 [preview.ts](src/preview.ts) |
| 登录和权限 | [app.ts](src/app.ts) 注册错误处理、会话检查和路由。[auth.ts](src/auth.ts) 处理来源、限流、Cookie 和 CSRF，[accounts.ts](src/accounts.ts) 负责 IAM 授权码、在线鉴权和退出 |
| 咨询收件与导入 | [inbox.ts](src/inbox.ts) 与 [import.ts](src/import.ts) 共用 [inquiry-fields.ts](src/inquiry-fields.ts) 中的输入规则。字段顺序参与历史去重，修改前需验证旧记录重试 |
| 咨询跟进 | [inquiry-routes.ts](src/inquiry-routes.ts) 适配 HTTP。[inquiry-list.ts](src/inquiry-list.ts) 先限定可见范围再统计和筛选。[inquiry-record.ts](src/inquiry-record.ts) 核对归属、详情字段和写入版本 |
| 媒体 | [media-routes.ts](src/media-routes.ts) 负责 HTTP，[media.ts](src/media.ts) 管理上传临时目录和会话复核，[media-processing.ts](src/media-processing.ts) 解析与转换文件，[assets.ts](src/assets.ts) 保存私有资源，[library.ts](src/library.ts) 管理版本和发布指针 |
| [管理中心](../admin/README.md) | [App.tsx](../admin/src/App.tsx) 管理页面和会话。[api.ts](../admin/src/api.ts) 组装分业务的操作，[http.ts](../admin/src/http.ts) 负责同源请求、取消和错误提示 |
| 数据与恢复 | [store.ts](src/store.ts) 管理 SQLite 连接和事务，[recovery.ts](src/recovery.ts) 管理删除日志、备份与隔离恢复 |

新增响应字段时，同步核对明确列出的查询字段、[共享声明](../contracts/admin.d.ts)和[接口测试](test/contracts.test.mjs)。声明只用 `import type` 引入。服务端仍须验证外部输入、权限和数据范围，后台列表只能使用脱敏摘要。不要从后台导入服务端运行代码。

服务端源码采用单层目录，以匹配[受限站接收器](../../ops/restricted/receiver.py)的脚本路径约束。修改 store.ts 或 slots.ts 时，对照已接受版本检查编译产物。固定文件有差异需按[交付指南](../../ops/restricted/README.md)复核主机兼容性。

## 从空目录运行

使用 .nvmrc 固定的 Node.js 22.23.5 与随附 npm，本机通过 `CHROME_HEADLESS_SHELL` 指定独立 Chrome Headless Shell。macOS 未设置时使用 `$HOME/.local/share/codex-web-tests/current/chrome-headless-shell`，缺失时先修复路径。按原项目交接方式，将已授权的首屏视频单独放入 `../web/public/videos/hero.mp4`，核对同目录树下的海报与十张图片。片源与运行数据不进 Git。不要在源码目录存放真实导出。

```sh
npm ci --prefix ../web
npm ci --prefix ../admin
npm ci
npm run check
npm test
npm run sites
npm run browser
```

- `npm run build` 生成服务端 dist 和独立的 ../admin/dist。测试使用开发依赖提供的 FFmpeg、FFprobe 和本地隔离库。浏览器测试使用临时库和合成成员。
- `npm run clean-test` 在新的系统临时目录复刻三套源码与锁文件，安装、检查、测试并销毁临时目录。需 npm 仓库可用或已有缓存。非 macOS 环境未设置独立浏览器路径时，使用 `BROWSER_CHANNEL` 指定的通道，默认是云端使用的 `chrome`。
- `npm run check` 检查服务和管理端的类型，并运行[管理端请求测试](../admin/test/api.test.mjs)。
- `npm run sites` 使用隔离的演练配置构建站内预览、邮箱回退站及单独的客户登录测试页。浏览器用例仅在测试时模拟登录落点，正式交付清单排除 `portal-preview`。需要从同一站内版提交表单并跳转至本机 IAM 时，按[同步验证两个入口](../web/README.md#同时验证站内咨询)单独构建开发目录。
- 本地预览先按下方的 seed 初始化，并配置 IAM，然后 `npm start`，打开 http://localhost:4175/ 和 http://localhost:4175/admin/。默认 ffmpeg 与 ffprobe 须可从 PATH 运行，或将 FFMPEG 和 FFPROBE 设置为对应可执行文件的绝对路径。浏览器和服务端必须使用同一个来源。

[子项目脚本入口](scripts/npm.mjs)复用当前 Node 和 npm CLI。Windows 的嵌套命令会先从子进程环境里移除本次 npm 将再次添加的项目 `node_modules/.bin` 路径，避免重复叠加。若深目录下提示找不到 `node` 或 `esbuild`，先核对 Node 版本和三份锁文件安装结果，再用较短的检出路径复核。单独验证路径处理可运行 `node --test test/npm.test.mjs`。

在无母片的临时检出中，安装依赖后可执行 `node ../../ops/restricted/fixture.cjs` 生成演练片。发布演练会检查服务端编译文件与源码一一对应，管理中心产物只允许 index.html、main.js 和 main.css。遇到 `unexpected build output` 时，在干净检出中重建并核实来源。保留 state、备份和单独交付的素材。

## 本地测试报告

准备好依赖和演练素材后，运行 `npm run release` 生成整套本地验收材料。下表路径相对于仓库根目录的 `docs/reports/`。没有运行对应任务时，无需预先创建目录或空文件。

| 路径 | 生成方式和内容 |
| --- | --- |
| `tests/inquiry-api/results.txt`、`tests/inquiry-api/browser.txt` | 发布演练保存的服务与浏览器测试文本。扫描时若另有 `tests/inquiry-api/clean.txt` 也会检查 |
| `tests/inquiry-api/playwright/` | 浏览器测试运行目录，Playwright 在下一次启动时清理 |
| `screenshots/inquiry-api/` | 浏览器用例生成表单、窄屏、管理中心和媒体截图 |
| `benchmarks/inquiry-api/rss.json` | 浏览器测试进程峰值 RSS，单位 KiB。口径见[离线验收记录](VERIFICATION.md) |
| `coverage/inquiry-api/` | 按需保存覆盖率原件，常规演练不生成 |

单独运行 `npm run browser` 也会更新截图、运行目录和峰值。再次运行会覆盖同名结果，需保留的历史原件请在相应分类下另存。干净演练的原件随临时副本一起清理。静态预览、媒体位置清单、版本摘要与交付包仍保留在 `release/`。

## 配置

服务端从进程环境读取配置，样例见 .env.example。若本机使用文件，直接运行 `node --env-file=.env dist/server.js`，运维命令使用同一环境。前端按 ../web/.env.example 构建。仅 PUBLIC_ 开头的公开字段可进入官网构建，切勿填入任何凭据。

| 名称 | 用途 |
| --- | --- |
| SITE_ORIGIN、PORT | 正式环境用带 HTTPS 的完整来源，不加结尾斜杠。进程只监听 127.0.0.1，默认端口 4175 |
| DATA_DIR | 开发默认为 state。正式环境要求独立绝对路径，位于静态根和版本目录之外 |
| INQUIRY_WRITES | on 开放站内收件，off 在落库前返回 503。变更环境后重启 |
| FFMPEG、FFPROBE | 生产使用已更新的系统版本，低权限用户、限制资源、禁止媒体工具出网 |
| PUBLIC_NOTICE_VERSION、PUBLIC_RETENTION_DAYS | 前后端必须一致。preview 和 180 天仅供预览，生产由负责人核准 |
| PUBLIC_RELEASE、PUBLIC_APPROVED、PUBLIC_ICP、PUBLIC_POLICE_ID | 正式包要求发布与告知核准均为 yes，填入已核准 ICP 展示号。公安备案编号获批后填数字 |
| PUBLIC_INQUIRY_MODE | onsite 使用站内表单，legacy 只使用公司邮箱，旧外部表单地址不会生效 |
| PUBLIC_SITE_ORIGIN | 正式站构建必填。与 SITE_ORIGIN 保持一致。整站演练默认 http://localhost:4175 |
| PUBLIC_IAM_ORIGIN | 可选的 [IAM 客户入口](../web/README.md#客户登录与本机联调)和公开服务源。发布时必须使用非回环 HTTPS 源。留空时导航和公开目录均省略 IAM |
| PUBLIC_OBJECTSTORE_ORIGIN | 数据资产服务的公开源。留空时省略该服务，不从私有配置推断 |

## 公开发现

Fastify 和 Astro 共用[发现文档生成器](src/discovery.ts)。服务进程默认采用 onsite，legacy 关闭咨询提交并切换到邮箱版预览。启动服务时使用[与构建一致的配置](../web/README.md#服务发现)。所有路径均允许匿名 GET，不创建会话。

| 路径 | 响应类型与用途 |
| --- | --- |
| `/llms.txt` | `text/plain`，[Markdown 索引](https://llmstxt.org/)说明访客、人员与机器访问边界 |
| `/openapi.json` | `application/json`，[OpenAPI](https://spec.openapis.org/oas/latest.html) 3.1 描述发现路径，站内版另含同源咨询 |
| `/.well-known/api-catalog` | `application/linkset+json`，[RFC 9727](https://www.rfc-editor.org/rfc/rfc9727.html#appendix-A.1) 的 service-desc 指向 OpenAPI，service-doc 指向服务索引 |

运行 `npm test` 可对照实际 HTTP 注册表、访问范围、字段、状态、引用和文档类型。运行 `npm run sites` 比对两种模式的页面和文档。通过外层代理访问三个路径时，核对返回 200、响应类型、站点源和各服务的链接。管理入口应保持独立访问限制。

## 员工登录与权限

由内部超管在 IAM 业务域开通平台员工，绑定第二因子并授予 `website` 应用的全范围角色。业务成员使用 `website.operator`，管理员使用 `website.manager`。原有只读角色没有跟进权限。需要完整管理能力时在 IAM 核准相应新角色。客户入口仍只指向业务登录根页，官网没有公开注册或机机业务接口。

仅在服务端设置以下参数，禁止将客户端凭据写入网页、构建环境和访问日志。注册的精确回调为 `SITE_ORIGIN/api/admin/callback`，代理须保护管理入口、转发 Origin 和原始请求头，并隐藏回调查询串。正式站使用独立 HTTPS 管理来源。

| 参数 | 用途 |
| --- | --- |
| IAM_ISSUER | IAM 业务域 HTTPS 源，不带路径。本机 localhost 预览可用 HTTP 回环地址 |
| IAM_CLIENT_ID、IAM_CLIENT_SECRET | IAM 为 website 签发的业务客户端和密钥 |
| IAM_PLATFORM_TENANT_ID | IAM 平台企业 UUID，不能由浏览器选择 |

四项都留空时员工登录不可用。配置不完整则拒绝启动。应用使用授权码、S256 PKCE 与十分钟一次性登录记录。IAM 校验密码和第二因子。浏览器只保存当前应用的 HttpOnly 会话标识。服务进程保存对应的 IAM web_session、context_id、主体与 CSRF。重启后需重新登录。退出须完成 IAM 会话撤销，失败时重试。不要从旧库恢复登录能力。

所有后台业务请求在线核验平台、内部主体、website 应用、当前授权、资源和动作，拒绝重复凭据、Authorization、AK/SK 和身份令牌参数。IAM 或主库不可用时拒绝操作。每个员工首次登录后生成带主体 ID 的负责人标识，供原有 SQLite 外键引用，禁止本地登录。历史数据保留，旧记录须核实后重新分派，同名账号不会继承。已在本机留过负责人记录不代表当前仍有访问权限。回退时关闭管理入口，保留访客服务，不恢复旧本地认证。

| 业务 | IAM 动作及约束 |
| --- | --- |
| 会话与咨询 | `website.inquiry.read`。列表和会话使用 inquiries，详情使用 inquiry-{ref}。无 `website.inquiry.assign` 时只允许本人负责的记录。历史 retry 还须校验 assign，仍拒绝发送 |
| 跟进和分派 | 写入另需 `website.inquiry.update`，改负责人还需 `website.inquiry.assign` |
| 媒体 | `website.media.read`，按 media-library 或 media-{id} 核验。上传按 slot-{slot} 另查 `website.media.upload`，解码后再次核验。发布与整站回退另需 `website.media.publish` |

## 同源接口

JSON 请求体上限 16 KiB。所有写入都要求匹配 Origin，管理写入还需会话返回的 X-CSRF-Token，开始登录除外。正式会话为 Secure、HttpOnly、SameSite=Strict，8 小时到期，登录后轮换。服务器端验证角色和每条咨询归属。后台及 API 禁止缓存，日志不能收录请求体、查询串、Cookie、群消息响应或服务端配置。

| 接口 | 输入与结果 |
| --- | --- |
| POST /api/inquiries | id 为随机 UUID，source 取 src/slots.ts 的入口键，name、company、contact、consent=true、version 必填，industry、topic、message 可选。相同 id 和内容重试返回同一 reference。变更内容使用新 id |
| POST /api/admin/login | 仅接收空 JSON 对象和同源 Origin，限速后返回固定 IAM 登录地址及一次性绑定 Cookie |
| GET /api/admin/callback | 必须带匹配的登录 Cookie、唯一的 code 和 state，服务端换取会话后跳回管理首页 |
| GET /api/admin/me，POST /api/admin/logout | 前者返回 name、role、csrf、canUpdate 和 canMedia，后者带 Origin 和 CSRF 退出当前 IAM 登录 |
| GET /api/admin/inquiries | view 可为 total、pending、mine、overdue。search 查公司，支持 status、owner、source 与从 1 开始的 page，每页 15 条。返回权限范围内的 counts、rows、total 与选项 |
| GET 或 POST /api/admin/inquiries/{ref} | 读取详情与跟进历史。写入 version、status、owner、due、note，due 为 UTC 毫秒或 null。只有管理员可以改负责人。旧 /retry 接口对有权限的管理员返回 409，不会补发消息 |
| GET /api/admin/media，GET /api/admin/media/{id} | 仅管理员可读清单、资源详情、授权记录与私有预览。支持分段读取 |
| POST /api/admin/media?slot=... | 仅管理员，slot 需 URL 编码。二进制正文，要求 Content-Length 和实际 MIME。成功返回草稿 id。拒绝 multipart、SVG、外部链接和任意路径 |
| POST /api/admin/media/publish | version 为当前版本号，confirm=true，rights 填署名与授权记录索引。changes 为位置到草稿 ID 的映射，更换视频要同时提供海报。整站媒体回退改传 revert 历史版本号并重新核验授权 |
| GET /ready | 仅本机检查库版本和可写状态，成功返回 ok=true，禁止外部代理 |

错误体为 JSON 的 error 字段。400 invalid、format、pair 或 slot 表示检查参数、真实格式和配对。401 重新登录，403 检查权限、来源和令牌，404 记录不在可见范围内。409 notice 需刷新告知并重新确认，conflict 需核对当前版本或提交标识。413 与 415 检查尺寸和格式，429 等待后重试，503 检查收件开关与库状态，507 暂停上传核实磁盘。提交失败保留页面输入，可改用销售邮箱。咨询保存后由授权人员在后台查看和跟进。自动通知未启用，新咨询不生成发送记录，旧记录不会自动补发。

公开的六个页面及已发布媒体仅提供静态读取。管理应用静态文件只由受限入口提供，不包含员工资料。站内咨询只受理匿名提交，校验 Origin、限速、字段、同意与请求标识，无公开查询。GET 对应的 HEAD 使用同等访问控制，登录回调仅 GET。IAM 后端调用只用于换码、决策和会话撤销。主机运维命令不接受网络请求，原 add、disable 已移除。

## 运维命令

以下参数名均为占位符。使用受控系统账号和受限目录。所有命令与服务应指向同一个 DATA_DIR，恢复目标例外。

| 命令 | 约定 |
| --- | --- |
| `npm run ops -- seed ../web/public "授权记录编号"` | 从素材根初始化 11 个位置与删除日志，重复执行只验证已有活动版本，不能用来覆盖已发布内容 |
| `npm run ops -- preview-import TABLE_ID CSV_FILE` | 以只读方式预检 UTF-8 CSV。必需列为 record_id、提交时间、姓名、公司、联系方式、留言。可选来源、所属行业、咨询方向。时间用带时区的 ISO 时间或北京时间 YYYY-MM-DD HH:mm:ss |
| `npm run ops -- import TABLE_ID CSV_FILE` | 使用同一来源表稳定 ID，保留原提交时间，未核实同意时间留空。按表与记录 ID 去重，变化、缺失、无效或已删除记录列为异常。报告含批次、计数、行序号和原因，不含原文。核对 total = added + skipped + issues.length。历史数据不发通知 |
| `npm run ops -- erase REF`、`npm run ops -- expire` | 分别执行经核准的单条删除和到期清理。上线阶段配置定时执行，每日核对结果。删除同时移除跟进、映射和通知。独立保存最新 deletions.ndjson，先写删除决定再删库中记录 |
| `npm run ops -- backup NEW_DIR` | 在线生成一致库快照、校验清单与去重素材，目标必须不存在。备份含个人资料和身份凭据，须限制读取、加密、移出本机并按期轮换。删除日志另行加密同步，不能仅取同一旧备份的日志 |
| `npm run ops -- restore BACKUP NEW_DIR LATEST_JOURNAL` | 在全新隔离目录核对库、文件、清单、关联和数量，重放最新删除与到期规则，清空旧会话。ISOLATED 标记阻止自动启动与外发。校验失败不使用目标目录。启用前再次核对最新日志、切换窗口、积压通知与授权并另行批准 |

## 构建、上线交接与回退

`npm run release` 完成检查与演练打包。成品在 release/packages，release/latest.json 记录版本和 SHA256SUMS 的摘要。核准后以正式进程环境执行 `npm run release -- --production`。正式与演练版本分开。仅在核验版本和摘要后，进入版本目录用 `sha256sum -c SHA256SUMS` 复核全部文件。演练版本禁止上线。

- site 作为站内官网根，admin 单独映射 /admin/。legacy 为静态回退包。按 meta/material.json 复核独立的 independent/videos/hero.mp4，单独放回 legacy/videos/hero.mp4，再以 legacy 为首次 seed 的素材根。母片不上站。保留之前的可用静态版本。
- service 下执行 `npm ci --omit=dev` 后运行 `node dist/server.js`。库版本见 meta/version.json。只反代 /api/，由可信 Nginx 覆盖转发来源地址，管理路径限制访问，禁跨域，管理页脚本只允许同源。代理应为上传路径单独配置体积、限速与超时，其他路径维持小请求限制。
- 持久化目录含 site.sqlite 及其 WAL、deletions.ndjson、media/private、media/work、media/sets 和 media/current。Linux 同一文件系统内使用硬链接与原子相对软链接，Windows 预览使用复制和文本指针。原则上仅服务账号读写，给 Nginx 仅授予穿越必要父目录和读取活动文件所需的权限。拒绝目录索引及其余路径，禁止把 DATA_DIR 整体映射成静态根。
- 仅允许 meta/material.json 的 11 个固定 /media/ 路径映射到 media/current。保留 Range、禁用 open_file_cache、ETag、If-Modified-Since 和持久缓存。默认去重容量与空闲保留各 5 GiB。图片 ≤10 MiB、2500 万像素，限 JPEG、PNG、WebP。H.264 MP4 ≤50 MiB、60 秒，宽 ≤2560、高 ≤1080，发布后静音。保留历史文件，不自动清理已发布版本。
- 切换前核准素材授权、备案、隐私文案、实际保留天数、成员、值守安排、备份目标和主机余量。先隔离联调与恢复演练，再开放站内收件。回退时将 INQUIRY_WRITES 设为 off 并重启，切回已验证的 legacy 静态根。保留库与媒体，核对切换窗口内新增咨询及跟进记录。仅素材异常时通过后台按历史版本回退，无需回滚业务库。
