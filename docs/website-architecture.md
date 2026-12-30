# Scintillar 官网技术设计

本文描述官网、咨询服务和员工管理中心。受限站自动交付和公网生产上线各有独立的验收流程。示例使用合成数据，图表采用 Mermaid。

**一条咨询怎样到达跟进人手中？** 访客在官网提交需求，SQLite 事务提交后页面返回编号。新咨询归入全域人员可见的待处理队列。获准员工核实企业和联系人，再按实际主部门分派和跟进。内部提醒默认关闭，启用后由独立任务只提醒指定在岗员工。访客不会收到自动短信或邮件。

[总体设计](#总体设计) · [官网浏览](#官网浏览) · [接口约定](#接口约定) · [访客咨询](#访客咨询) · [登录与会话](#登录与会话) · [分派与跟进](#分派与跟进) · [媒体管理](#媒体管理) · [存储与恢复](#存储与恢复) · [构建与交付](#构建与交付)

## 总体设计

官网用 Astro 预生成 HTML，管理中心是独立构建的 React 应用。两端都通过相对路径访问各自入口下的同源 API。单机上一个 Node.js 进程负责业务逻辑，SQLite 保存结构化数据，本机文件系统保存媒体和删除日志。

```mermaid
flowchart TB
    V["访客浏览器"] --> W["官网 · Astro 静态页"]
    U["业务成员 / 管理员"] --> A["管理中心 · React"]
    W -->|"POST /api/inquiries"| S["咨询服务 · Fastify"]
    A -->|"/api/admin/*"| S
    W -->|"GET /media/固定路径"| C["当前公开媒体"]
    S --> D[("SQLite · site.sqlite")]
    S --> F["私有素材与版本目录"]
    F -->|"发布时切换 media/current"| C
    O["运维 CLI"] --> D
    O --> F
    O --> J["删除日志 · deletions.ndjson"]
    J -->|"启动时重放"| S
```

图中展示站内版的逻辑依赖。访客读取页面和已发布图片时无需查询业务库。管理中心上传的文件先进入私有区，发布后新请求通过原有 URL 读到新内容。

| 使用者 | 入口 | 能力和范围 |
| --- | --- | --- |
| 访客 | 六个官网页面 | 浏览公司与产品，选择邮箱联系或在站内版提交咨询。编号用于后续沟通，没有公开查单接口 |
| 销售人员 | `/admin/` | 按本人、部门或全域分别检查询盘与客户的读取、更新、分派权限。客户管理不创建登录身份 |
| 媒体与通知管理人员 | `/admin/` | 媒体读取、上传、发布与通知管理权限独立判定，无需询盘读取权 |
| 运维人员 | 主机上的 `ops` 命令 | 初始化素材、历史导入、删除、备份、隔离恢复。运维权限独立于网页角色 |

### 代码和运行边界

| 模块 | 职责 |
| --- | --- |
| [apps/web](../apps/web/src/) | Astro 7、Tailwind 3，页面读取[中文内容](../apps/web/src/content/zh.ts)和[构建配置](../apps/web/src/site.ts)。修改文案或页面结构需要重新构建 |
| [apps/admin](../apps/admin/README.md) | React 19、esbuild。[请求入口](../apps/admin/src/api.ts)按会话组装询盘、客户、媒体和提醒操作，共用[传输和错误处理](../apps/admin/src/http.ts)。输出 `index.html`、`main.js` 和 `main.css` |
| [apps/contracts](../apps/contracts/admin.d.ts) | 管理端与服务共用的 TypeScript 类型，只参与编译。服务在运行时校验输入和权限，显式选择返回字段，由契约测试核对字段集合 |
| [apps/inquiry-api](../apps/inquiry-api/src/app.ts) | Node.js 22、Fastify 5。注册会话、咨询、客户、媒体、提醒和就绪路由，和[运维 CLI](../apps/inquiry-api/src/ops.ts)共用数据层 |

[服务进程](../apps/inquiry-api/src/server.ts)只监听 `127.0.0.1`，端口默认 `4175`。三种运行环境的入口有区别。

- **本地联调**使用 `http://localhost:端口`。[预览路由](../apps/inquiry-api/src/preview.ts)同时提供站内版页面、管理端、活动媒体和 API。
- **受限站**分开访客和管理入口。[主机验收](../ops/restricted/receiver.py)要求访客入口访问 `/admin/` 和 `/api/admin/me` 均返回 404，管理入口未登录访问 `/api/admin/me` 返回 401。
- **正式分域部署**按[部署手册](../apps/inquiry-api/README.md#分域部署)分别指定访客与管理实例的精确来源并限定代理白名单。两个服务核对同一公开站目录，`/ready` 只供回环检查。

## 公共服务发现

Astro 构建和本机 Fastify 预览共用[发现文档生成器](../apps/inquiry-api/src/discovery.ts)。匿名读取 `/llms.txt` 查看说明，读取 `/.well-known/api-catalog` 获取本站及已配置的 IAM、数据资产服务的文档地址。每项服务维护自己的 `/openapi.json`。公开地址来自构建和运行配置，禁止使用请求的 Host 或转发头推导。

本站 OpenAPI 覆盖这三个文档入口及站内版的匿名咨询，邮箱版关闭咨询 API。六个页面与已发布媒体属于公开静态内容。管理入口、会话与授权、私有业务和回环健康检查仅在内部清单维护。参见[配置和检查](../apps/inquiry-api/README.md#公开发现)。

## 官网浏览

[构建入口](../apps/web/src/site.ts)把所需的公开字段交给[配置解析器](../apps/web/src/config/public-site.ts)。桌面和手机共用[四个主导航项](../apps/web/src/components/HeaderNavigation.astro)。可选的[客户登录](../apps/web/src/components/CustomerLogin.astro)直接指向 IAM 业务根地址，禁用脚本时仍可使用。链接采用 `no-referrer`，不传递当前页面位置。官网不接收客户登录凭据。管理中心和咨询服务的认证边界保持独立。

| 路由 | 内容与交互 | 咨询入口或来源 |
| --- | --- | --- |
| `/` | 三幅首屏场景、视频播放控制、质检流程、[图像到数据集示意](../apps/web/src/components/DataWorkflow.astro)和能力介绍 | `home` |
| `/products/` | 工业智能体与数据管理平台分设 `#industrial-agent` 和 `#data-management`，手机中框检测仍标为研发中 | `overview`、`scene`、`data-management` |
| `/tech/` | 关于我们、核心能力和团队介绍 | 仅页头 |
| `/about/` | 联系我们、业务邮箱和办公地址 | `contact` |
| `/inquiry/` | 业务邮箱，站内版另有表单和成功回执 | 直接访问为 `direct` |
| `/privacy/` | 收集范围、用途、保留期限、查阅与删除申请渠道 | 仅页头 |

[首屏组件](../apps/web/src/components/HeroVideo.astro)先显示海报，影片播放后再显示视频。切换场景、离开视口或隐藏标签页会暂停播放。启用减少动态效果或影片出错时保留静态画面。[质检流程](../apps/web/src/components/PlatformVisual.astro)在首页和产品页复用 `{name, title, body, image, caption}[]`，通过单选项和 CSS 切换「感知、判断、产线协同」。这是产品流程示意，网站不接收工件图像做在线检测。

### 用例一　从产品页发起咨询

`PUBLIC_INQUIRY_MODE` 在**构建时**决定[咨询按钮](../apps/web/src/components/CtaButton.astro)和媒体地址。独立预览默认 `legacy` 使用 `mailto:` 和 `/<slot>`，`onsite` 使用站内表单和 `/media/<slot>`。两版均保留业务邮箱。

```mermaid
sequenceDiagram
    actor V as 访客
    participant B as 浏览器
    participant W as 静态站点
    V->>B: 打开产品页
    B->>W: GET /products/
    W-->>B: HTML、样式和咨询链接
    V->>B: 点击「咨询检测需求」
    alt 站内版
        B->>W: GET /inquiry/?from=scene
        W-->>B: 表单和告知版本
        B->>B: 识别入口并预选手机中框检测
        B-->>V: 等待填写和主动勾选同意
    else 邮箱版
        B-->>V: 调用本机邮件客户端
    end
```

六页的页头还会传 `header-index`、`header-products`、`header-tech`、`header-about`、`header-inquiry` 或 `header-privacy`。表单脚本将缺失或未知的 `from` 转为 `direct`。`overview` 预选「工业智能体」，`scene` 预选「手机中框外观缺陷检测」，`data-management` 预选「数据管理平台」。用户可以改选，`source` 仍记录入口，`topic` 保存最终选择。

## 接口约定

下文按 HTTP 方法和路径列出业务接口。除媒体文件流外，请求体与响应体使用 JSON，成功时返回 200。类型表达式中 `?` 表示字段可省略，`null` 表示显式空值。时间戳均为 Unix 毫秒，管理界面按北京时间显示和录入，媒体时长单独使用秒。

- [Fastify](../apps/inquiry-api/src/app.ts) 默认请求体上限为 16 KiB。API 设置 `Cache-Control: no-store`。写请求的 `Origin` 必须与 `SITE_ORIGIN` 完全一致。
- 访客提交和登录无需已有会话。其余后台请求携带会话 Cookie，后台写入另需 `X-CSRF-Token`，取值为查询会话返回的 `csrf`。
- [服务端限流](../apps/inquiry-api/src/auth.ts)按进程内 60 秒窗口计数。访客提交每 IP 20 次，登录每 IP 8 次，员工凭据由 IAM 校验。媒体上传只允许一个任务同时执行。

| 容易混淆的字段 | 由谁生成 | 使用范围 |
| --- | --- | --- |
| 咨询请求 `id` | 浏览器生成 UUID | 将同一次提交的重试关联起来 |
| 回执 `reference`、后台 `ref` | 服务生成同一个咨询编号 | 关联详情、跟进记录和历史导入 |
| 提交时的 `version` | 官网构建时写入的告知版本字符串 | 服务检查访客确认的是当前版本 |
| 详情中的 `version` | 每条咨询独立的整数，初值 1 | 防止覆盖其他成员刚保存的修改 |
| 媒体库的 `version` | 当前活动媒体版本的整数 ID | 校验发布和回退的起点，与咨询版本无关 |

错误响应形如 `{"error":"conflict"}`。调用方应结合路径、HTTP 状态码和错误码处理。

| HTTP | 常见错误码 | 调用方处理 |
| --- | --- | --- |
| 400 | `invalid`、`format`、`slot`、`pair` | 校验字段、真实文件格式、媒体位置和视频海报配对 |
| 401 / 403 | `login`、`unauthorized`、`origin`、`forbidden` | 401 重新登录，403 核对来源、令牌、角色和转派权限 |
| 404 | `missing` | 记录不存在或当前身份不可见 |
| 409 | `notice`、`conflict`、`notifications_disabled` | 分别处理告知更新、提交或版本冲突、通知停用 |
| 413 / 415 / 416 | `size`、`invalid`、`format`、`missing` | 核对正文长度、媒体类型或请求的字节范围 |
| 429 | `limited`、`busy` | 等待后重试 |
| 503 / 507 | `paused`、`unavailable`、`not_seeded`、`space` | 核对收件开关、服务与媒体状态、配额及磁盘余量 |

## 访客咨询

### 用例二　提交后网络超时，原样重试

[站内表单](../apps/web/src/pages/inquiry/index.astro)提交时禁用输入，等待最多 12 秒。超时只能说明浏览器没有确认结果，服务端可能已经写入。页面保留输入，访客可原样重试或改用邮箱。无脚本时只能通过邮箱联系。

```mermaid
sequenceDiagram
    participant B as 咨询表单
    participant S as 咨询服务
    participant D as SQLite
    B->>B: 校验联系方式，为本次内容生成 id
    B->>S: POST /api/inquiries
    S->>S: 检查来源、限流、收件开关和字段
    alt 告知版本已更新
        S-->>B: 409 notice
        B->>B: 取消勾选，提示保留输入并刷新重读
    else 版本有效，首次提交
        S->>D: 事务内查重并写入咨询
        D-->>S: 提交成功，生成的 ref 已持久化
        S--xB: 200 回执在传输中丢失
        B->>S: 保留原 id 和内容再次提交
        S->>D: 按 request 查询 ref 和内容指纹
        D-->>S: 命中同一条记录
        S-->>B: 200 返回原 reference
        B->>B: 清空表单并展示编号
    end
```

**`POST /api/inquiries`** 的请求体示例如下。`preview` 是演练构建的告知版本，正式站使用获批版本。成功响应为 `{"reference":"<服务生成的 UUID>"}`，不回显姓名或联系方式。

```js
const inquiry = {
  id: crypto.randomUUID(),
  source: "scene",
  version: "preview",
  consent: true,
  name: "示例访客",
  company: "示例工厂",
  contact: "visitor@example.invalid",
  industry: "消费电子",
  topic: "手机中框外观缺陷检测",
  message: "希望了解中框表面的检测流程。"
}
```

| 字段 | 类型与约束 |
| --- | --- |
| `id`、`source` | 必填字符串。`id` 使用小写 UUID 格式，`source` 取自[入口白名单](../apps/inquiry-api/src/slots.ts)，含 `direct`，不接受 `import` |
| `version`、`consent` | `version` 必须匹配服务端 `PUBLIC_NOTICE_VERSION`，`consent` 必须为布尔值 `true` |
| `name`、`company` | 必填字符串，上限分别为 60、120，去除首尾空白后不能为空 |
| `contact` | 必填字符串，最多 160。邮箱或电话，电话去空格和连字符后为 7 至 15 位数字，可有前导 `+` |
| `industry`、`topic`、`message` | 可选字符串，上限分别为 60、60、2000，缺失时保存空串。站内方向可留空，或选工业智能体、手机中框外观缺陷检测、数据管理平台、商务合作、其他 |

[收件逻辑](../apps/inquiry-api/src/inbox.ts)用 `id` 对应数据库唯一列 `request`。内容指纹按 `source → name → company → contact → industry → topic → message → 告知版本` 的顺序计算。相同标识和相同规范化内容返回原编号，同一标识对应不同内容返回 `409 conflict`。浏览器仅在当前页面中复用上次相同提交的标识，修改内容再提交会换号，刷新也会丢失该标识。

首次写入时 `created` 和 `consent` 都是接收时刻，`notice` 保存告知版本。`INQUIRY_WRITES=off` 使该接口在收件前返回 `503 paused`，已有咨询仍可跟进。默认关闭提醒。明确启用后，同一事务可追加一个内部事件，网页回执不等待外部服务。旧 delivery 和历史导入不会派生新提醒。

## 登录与会话

官网客户入口打开 IAM 业务登录页，只有内部超管预先开通的客户可使用相应服务。员工通过受限的管理入口使用 IAM 内部业务账号。具体配置和动作见[员工登录与权限](../apps/inquiry-api/README.md#员工登录与权限)。

### 用例三　打开管理中心并登录

```mermaid
sequenceDiagram
    participant A as 管理中心
    participant S as 官网服务
    participant I as IAM 业务域
    A->>S: POST /api/admin/login，空对象与 Origin
    S-->>A: 一次性登录 Cookie、授权地址
    A->>I: 登录并完成第二因子
    I-->>A: 跳转到固定回调
    A->>S: GET /api/admin/callback，code 与 state
    S->>I: 交换授权码，绑定平台、应用、内部主体和上下文
    S-->>A: 设置 HttpOnly 会话 Cookie，跳回 /admin/
    A->>S: GET /api/admin/me
    S->>I: 在线核验会话、资源和动作
    S-->>A: 稳定员工标识、按动作计算的入口权限及 csrf
    A->>S: POST /api/admin/logout，附 Origin 和 CSRF
    S->>I: 撤销本次登录
    S-->>A: 清除 Cookie
```

后台业务仅接受本站会话 Cookie，线上为 `__Host-website`，回环开发为 `website-local`。服务端逐次向 IAM 请求授权，权限变化、账号停用或主库异常时不从本地取得放行结果。浏览器无法取得 IAM 令牌。现有咨询归属、版本检查和媒体发布条件仍单独生效。

## 分派与跟进

### 查询收件箱

`GET /api/admin/inquiries?view=pending&page=1&source=scene` 查询来自检测场景的待处理咨询。`search` 按公司名做子串匹配，`status`、`owner`、`department`、`source` 精确匹配。`page` 从 1 开始，最大 99999，每页 15 条，先按 `created` 倒序，再按 `ref` 升序排列。

[查询服务](../apps/inquiry-api/src/inquiry-list.ts)先按 IAM 返回的本人、部门及全域范围限定可见记录，再计算五个视图的 `counts`，最后应用视图、筛选和分页。`total` 是筛选后的命中总数。例如，管理员有 20 条待处理咨询，其中 3 条来自 `scene`，则上例返回 `counts.pending = 20`、`total = 3`、`rows.length = 3`。

| `view` | 统计及筛选条件 |
| --- | --- |
| `total` | 全部可见记录，默认视图 |
| `pending` | 状态为「待处理」 |
| `assigned` | 已有指定负责人的记录 |
| `mine` | 负责人为本人，排除「已归档」「无效」 |
| `overdue` | 到期时间早于当前时刻，排除「已归档」「无效」 |

### 列表、详情和历史的数据结构

列表返回 `InquiryList`。`GET /api/admin/inquiries/{ref}` 返回 `InquiryDetail`。直接打开 `/admin/?ref=…` 也会经过相同的详情权限检查。下面将[共享声明](../apps/contracts/admin.d.ts)中的公共字段提取出来，便于对照两种响应。

```ts
type InquiryStatus = "待处理" | "已联系" | "跟进中" | "已归档" | "无效"
type Assignment = { status: InquiryStatus, owner: string | null, department: string | null, due: number | null }
type Inquiry = Assignment & {
  ref: string, created: number, company: string, topic: string, source: string,
  state: string | null
}
type InquirySummary = Inquiry & { masked: string }
type InquiryList = {
  rows: InquirySummary[], total: number,
  counts: { total: number, pending: number, assigned: number, mine: number, overdue: number },
  states: InquiryStatus[], owners: string[], sources: Record<string, string>
}
type FollowUp = Assignment & { ref: string, actor: string, at: number, note: string, previous_owner: string | null, previous_department: string | null }
type InquiryDetail = Inquiry & {
  name: string, contact: string, industry: string, message: string,
  version: number, history: FollowUp[],
  link?: { customer: string, name: string, contact: string | null },
  notice: string | null, consent: number | null,
  original_source?: string | null, batch?: string,
  attempt: number | null, next: number | null
}
```

- 列表只返回联系方式首字符加 `***` 的 `masked`。`owners` 只列本人及可见归属。具有全域读取和分派权限者可以选择已登记的负责人。输入稳定员工 ID 时仍须在线核验主部门及目标资格。`sources` 另含 `import`。
- 详情包含原始联系方式和留言，`history` 按时间从新到旧返回每次跟进后的状态、归属和到期时间。导入记录可带原始来源和批次。
- `status` 是业务状态。`state`、`attempt`、`next` 来自历史通知表，通常为空。兼容路由 `POST /api/admin/inquiries/{ref}/retry` 对有权访问该记录的管理员返回 `409 notifications_disabled`，对业务成员返回 403。

### 用例四　分派咨询并处理并发修改

`POST /api/admin/inquiries/{ref}` 接收下列跟进请求。示例假设从列表的 owners 中取得一个负责人标识，以 sales-demo 代指。

```json
{
  "version": 1,
  "status": "跟进中",
  "owner": "10101010-1010-4010-8010-101010101010",
  "department": "20202020-2020-4020-8020-202020202020",
  "due": null,
  "note": "已分派，请确认需要检测的表面类型。"
}
```

`version` 必须等于刚读取的版本。分派使用真实目标员工 ID 和主部门 ID，取消分派显式传空负责人，省略负责人保持原值。只分派时保持现有状态和到期时间。写跟进时 `status` 必填，`due` 省略或传 null 清空计划，`note` 可空且最多 2000 字符。归档或标为无效会清空到期时间，可重新打开。

```mermaid
sequenceDiagram
    participant M as 管理员
    participant S as 咨询服务
    participant D as SQLite
    participant B as 业务成员
    M->>S: GET 详情，读取版本 1
    S-->>M: 待处理，未分配
    M->>S: POST 版本 1，分派给业务成员
    S->>D: 复核归属和版本，更新为版本 2，写事件和审计
    S-->>M: 200 ok
    B->>S: GET 我的跟进，再读详情
    S-->>B: 已分配给本人，版本 2
    B->>S: POST 版本 2，填写跟进结果
    S->>D: 写事务内重查归属和版本
    alt 已转派给其他人
        S-->>B: 404 missing
    else 仍有权限，但版本已变
        S-->>B: 409 conflict，重新加载核对
    else 归属和版本均匹配
        S->>D: 一起提交咨询更新、事件和审计
        S-->>B: 200 ok
        B->>S: GET 详情，读取版本 3
    end
```

[更新事务](../apps/inquiry-api/src/inquiry-record.ts)每次递增版本，追加 `events` 和 `audit`。任一步失败则回滚。越权读取或更新与记录不存在都返回 404，缺少分派权限时尝试改派可见记录返回 `403 forbidden`。成功只返回 `{"ok":true}`，[管理界面](../apps/admin/src/inquiries/InquiryDialog.tsx)会重读详情，关闭弹窗时刷新列表。

## 客户、联系人和内部待办

[客户接口](../apps/inquiry-api/src/customers.ts)以独立的客户 ID 聚合多次咨询。只在获准范围内搜索重复线索，姓名、公司、联系方式都不触发自动合并。关联改动同时校验询盘与原、新客户。移除关系保留两端独立记录，更正联系人不回写原始咨询。处理人、部门和客户版本分别保存。联系人的名称、电话或邮件限详情展示，要求独立授权。

[权限实现](../apps/inquiry-api/src/access.ts)在读取资源后获取实时决策。工作区授权代次变动后需重新登录。列表先应用读取范围，再筛选、分页及统计。详情在本地事务内复核版本。员工接口清单、业务字段和错误见[同源接口](../apps/inquiry-api/README.md#同源接口)，受控身份协议见[员工登录与权限](../apps/inquiry-api/README.md#员工登录与权限)。均排除于公开发现素材。

[提醒配置](../apps/inquiry-api/src/alerts.ts)保存唯一业务事件和版本快照。[独立任务](../apps/inquiry-api/src/alert-worker.ts)核验目标、规则、号码、时效及配额后，向本机受控网关提交随机投递标识和固定模板。客户资料不会进入短信。只允许明确未受理的尝试退避重试，未知结果先按原通道对账。详见[关停和恢复步骤](../apps/inquiry-api/README.md#内部待办提醒)。

## 媒体管理

媒体库将 **11 个固定文件路径**映射到 **18 处页面引用**。位置键 `slot` 是没有前导斜杠的相对路径。例如 `images/midframe.webp` 同时用于首页第三幅场景、首页与产品页的「判断」步骤、产品页页头。替换一次就会影响这四处。[位置清单](../apps/inquiry-api/src/slots.ts)还定义了海报、影片、其他场景图和四张团队肖像。

### 接口与数据结构

以下管理接口仅限 `admin`。站内版访客通过 `GET /media/<slot>` 读取对应的活动文件，无法查看私有草稿。

| 接口 | 输入和返回值 |
| --- | --- |
| `GET /api/admin/media` | 返回 `MediaLibrary`，含位置、当前清单、全部素材和已完成的版本历史 |
| `POST /api/admin/media?slot=images%2Foptics.webp` | `slot` 经 URL 编码。请求体是文件原始字节，需匹配的 `Content-Type` 和 `Content-Length`。不使用 multipart。成功返回 `{id: string}` |
| `GET /api/admin/media/{id}` | 按素材 ID 读取私有预览，返回二进制文件。完整读取为 200，有效的分段读取为 206 |
| `POST /api/admin/media/publish` | 传当前版本、授权依据、确认标志和变更或回退目标，成功返回 `{version: number}` |

```ts
type Manifest = Record<string, string>  // slot → 素材 UUID
type Asset = {
  id: string, slot: string, digest: string, size: number,
  width: number, height: number, duration: number, actor: string, created: number
}
type Edition = {
  id: number, parent: number, actor: string, rights: string,
  created: number, manifest: Manifest
}
type MediaLibrary = {
  slots: [string, string, ...string[]][],  // 每行依次是路径、显示名、各处引用说明
  version: number, manifest: Manifest, assets: Asset[], history: Edition[], quota: number
}
type Publication = { version: number, confirm: true, rights: string } & (
  { changes: Manifest, revert?: never } | { revert: number, changes?: never }
)
```

`digest` 是处理后文件的 SHA-256 摘要，`size` 和 `quota` 按字节计，宽高按像素计，图片的 `duration` 为 0。`history` 按版本号倒序，包含当前版。`manifest` 始终给出完整的 11 项映射，`changes` 只列本次替换的项。`rights` 为非空的署名与授权依据，最多 240 字符。

### 用例五　上传、预览并替换首页影片

[上传服务](../apps/inquiry-api/src/media.ts)将文件流写入临时目录，按[真实格式](../apps/inquiry-api/src/media-processing.ts)处理后再次检查会话与媒体权限，防止上传期间已退出或被停用的成员继续保存。上传完成只产生私有素材，管理员可切换桌面和手机预览，核对受影响的位置。

| 文件 | 上传限制 | 入库前处理 |
| --- | --- | --- |
| 图片 | 单帧 JPEG、PNG、WebP，≤ 10 MiB，≤ 2500 万像素 | Sharp 自动转正，等比缩到 2560 × 2560 以内，不放大，按目标位置输出 JPEG 或 WebP |
| 视频 | MP4，单路 H.264 视频，可含 AAC，≤ 50 MiB，≤ 60 秒，宽 ≤ 2560、高 ≤ 1080 | FFprobe 检查，FFmpeg 解码验证后只保留视频流，移除音轨和元数据并重新封装 |

更换视频时 `changes` 必须同时包含 `videos/hero.mp4` 和 `images/hero-poster.jpg`，可明确沿用原海报。单换海报不要求重传视频。以下示例假定已取得相应位置的素材 ID，版本 7 是当前版本。

```json
{
  "version": 7,
  "confirm": true,
  "rights": "演练素材授权记录 DEMO-01",
  "changes": {
    "videos/hero.mp4": "10101010-1010-4010-8010-101010101010",
    "images/hero-poster.jpg": "20202020-2020-4020-8020-202020202020"
  }
}
```

```mermaid
sequenceDiagram
    participant A as 管理中心
    participant S as 媒体服务
    participant D as SQLite
    participant F as 文件系统
    A->>S: POST 上传影片
    S->>F: 临时写入、校验、静音封装
    S->>D: 复核账号和会话
    S->>F: 按摘要保存私有文件
    S->>D: 登记素材并审计
    S-->>A: 返回 id，公开内容未变
    A->>S: GET 私有预览
    S-->>A: 返回文件流
    A->>A: 选定配套海报并确认授权
    A->>S: POST 发布影片和海报
    alt 当前版本与请求不符
        S-->>A: 409 conflict，刷新后重新核对
    else 版本、授权字段和配对均有效
        S->>D: 插入待切换的完整清单
        S->>F: 构建并核验全部文件，切换 current
        S->>D: 确认活动版本并审计
        S-->>A: 返回新版本号
    end
```

### 版本切换与回退

[发布逻辑](../apps/inquiry-api/src/library.ts)先检查数据库活动版本、文件指针和请求版本是否一致，再写入 `active=-1` 的待切换版本。Linux 上会把已校验的私有文件硬链接到 `media/sets/<新版本>/`，用原子重命名替换 `media/current` 相对软链接。随后 `reconcile` 核验指针和文件摘要，在事务中将旧版标为 0、新版标为 1。

- 切换前中断，访客继续读取原版。切换后、数据库确认前中断，启动时可补记父版本匹配且内容完整的新版本。无法核对时停止启动。
- 假设当前为版本 8，回退请求为 `{"version":8,"confirm":true,"rights":"重新核验 DEMO-01","revert":7}`。系统复制版本 7 的**整套清单**，创建以 8 为父版本的新版本。咨询数据和站点代码保持原样。
- 私有文件按摘要去重，默认容量与要求保留的可用空间各为 5 GiB。历史版本不会自动清理。[存储实现](../apps/inquiry-api/src/assets.ts)按去重后大小核算用量。

## 存储与恢复

[数据层](../apps/inquiry-api/src/store.ts)使用 `node:sqlite`，当前 `user_version=4`，启用外键、WAL 和 `synchronous=FULL`。写事务使用 `BEGIN IMMEDIATE`。独立的 `DATA_DIR` 保存 `site.sqlite`、删除日志和媒体目录，不随代码版本切换，也不能整体暴露为静态目录。

| 表 | 标识与关联 | 保存的内容 |
| --- | --- | --- |
| `users`、`sessions` | `users.name` 对应多个 `sessions.user` | 保留历史字段，停用账号行用于负责人外键，旧会话和角色不再用于授权 |
| `inquiries` | 主键 `ref`，`request` 唯一，`owner` 可空并关联成员 | 提交指纹、联系信息、入口、告知和同意时间、当前跟进状态与记录版本 |
| `events` | 每条咨询可有多行，按 `ref` 关联 | 操作人、时间、备注及当时的 `status/owner/due` |
| `customers`、`contacts`、`links` | 一客户多联系人，每条咨询至多关联一个客户和该客户内的联系人 | 独立销售资料、版本、保留时间和授权依据 |
| `recipients`、`alert_rules`、`alert_policy` | 受控号码、规则与单实例策略 | 加密号码、版本、启停、核验与有效期 |
| `alerts`、`alert_attempts` | 每个业务修订的同类型事件唯一，一个事件可有多次明确的提交尝试 | 状态、原通道与期限，不保存客户资料或号码 |
| `imports`、`delivery` | 每条咨询在各表最多一行 | 历史来源映射、导入批次及旧通知状态 |
| `erased`、`audit` | 删除记录按 `ref` 唯一，审计按操作追加 | 删除来源摘要与时间。审计记录 `at/actor/action/subject/result`，与业务跟进历史分开 |
| `assets`、`editions` | 素材 ID 和版本 ID 通过清单关联 | 文件元数据、完整清单 JSON、父版本、授权依据和活动标记，唯一索引限制最多一个活动版 |

### 运维命令和历史数据

[运维命令](../apps/inquiry-api/src/ops.ts)在 `apps/inquiry-api` 下以 `npm run ops -- <命令>` 执行，成功时输出 JSON。操作参数和权限准备见[运维指南](../apps/inquiry-api/README.md#运维命令)。

| 命令和参数 | 结果与影响 |
| --- | --- |
| `seed 素材根 授权依据` | `{version}`。首次验证并原样纳入全部 11 项素材，初始化删除日志。已有活动版本时只核验，不覆盖 |
| `preview-import 表ID CSV文件`、`import 表ID CSV文件` | 返回导入报告。前者只读预检，后者用事务写入有效新行 |
| `erase 咨询编号`、`expire` | `{erased:1}` 或 `{expired:数量}`。按编号删除或清理自提交起已达保留期限的数据，定期清理需要外部调度 |
| `backup 新目录` | `{version, counts}`。在线生成一致快照和去重后的私有素材副本 |
| `restore 备份目录 新目录 最新删除日志` | `{version, before, after, isolated:true}`。返回活动媒体版本、恢复处理前后的表计数和隔离状态 |

[历史导入](../apps/inquiry-api/src/import.ts)读取 UTF-8 CSV。必需列为 `record_id`、`姓名`、`公司`、`联系方式`、`提交时间`、`留言`，可选列为 `来源`、`所属行业`、`咨询方向`。`created` 保存原提交时间，缺少时区时按 UTC+8 解析。导入的 `source` 为 `import`，`notice` 和 `consent` 留空。

同一来源表 ID 和 `record_id` 的组合生成稳定的 `origin` 摘要。内容相同则跳过，内容变更或来源已删除则报告异常，不覆盖原有跟进。下例预检了 4 行，预计新增 2 条，跳过 1 条，1 条需要核对。

```json
{
  "commit": false,
  "batch": "30303030-3030-4030-8030-303030303030",
  "total": 4,
  "added": 2,
  "skipped": 1,
  "issues": [{ "row": 5, "reason": "changed" }]
}
```

报告满足 `total = added + skipped + issues.length`。`row` 按忽略空行后的 CSV 记录编号，表头为 1，首条数据为 2。异常原因还包括 `columns`、`missing_id`、`invalid`、`erased`。报告不包含原始业务内容。

### 用例六　从旧备份恢复时保留后续删除决定

[备份](../apps/inquiry-api/src/recovery.ts)含 `site.sqlite`、`private/<digest>` 和 `snapshot.json`。清单结构为 `{version, counts, assets: [{slot, digest}], sha256}`，其中 `sha256` 校验数据库文件。备份含个人资料和账号校验材料，需要限制访问并加密保管。**最新的 `deletions.ndjson` 要独立保存**，否则旧快照无法反映备份之后的删除。

```mermaid
sequenceDiagram
    participant O as 运维 CLI
    participant D as 当前数据库
    participant J as 独立删除日志
    participant R as 隔离恢复目录
    O->>D: backup 获取一致快照
    D-->>O: 数据库副本
    O->>O: 保存素材、摘要和表计数
    Note over O,J: 快照完成后收到删除请求
    O->>J: 追加并刷盘一行 ref、origin、at
    O->>D: 记录 erased，删除咨询和关联数据
    Note over O,R: 稍后使用该快照恢复
    O->>R: 新建目录和 ISOLATED，核验快照及素材
    O->>R: 清空旧会话
    J-->>R: 复制最新删除日志
    R->>R: 重放删除，执行到期清理
    R->>R: 重建活动媒体，复查表和文件关联
    R-->>O: 返回前后计数，保持隔离
```

删除日志每行是 `{ref: string, origin: string | null, at: number}`。删除咨询会级联删除 `events`、`imports` 和 `delivery`。恢复时还可按 `origin` 识别导入来源。校验失败、日志缺失或日志落后于库内删除记录时不能启用该副本。

服务启动前要求库已初始化且目录没有 `ISOLATED` 标记。启动时依次执行迁移、重放删除、核对媒体、检查库版本及可写性、确认存在活动版本，最后才开始监听。`GET /ready` 在事务中核对库版本并清理过期会话，成功返回 `{"ok":true}`。

## 构建与交付

[站点构建](../apps/inquiry-api/scripts/sites.mjs)分别生成 `site` 和 `legacy`，检查每版的六页、咨询链接、表单和媒体引用。演练使用 `preview` 告知和 180 天保留期。正式两版均要求核准的备案信息、告知版本和保留天数，前后端配置需一致。`PUBLIC_` 开头的配置应视作公开信息。

演练显式清空两个交付目录的客户登录配置，并独立构建 `portal-preview`。[导航测试](../apps/inquiry-api/browser/navigation.mjs)覆盖桌面、900 像素菜单切换、窄屏、短屏、键盘和无脚本跳转。测试地址和预览目录不进入交付包。启用正式入口时按[客户登录说明](../apps/web/README.md#客户登录与本机联调)配置 HTTPS 源再构建。

| 产物 | 内容和用途 |
| --- | --- |
| [独立发布包](../apps/inquiry-api/scripts/release.mjs) | `site/` 排除 11 项运行时媒体，`legacy/` 保留图片，影片单列为 `independent/videos/hero.mp4`。另含 `admin/`、`service/`、`meta/` 和 `SHA256SUMS`。`release/latest.json` 记录版本、构建模式、Node 和库版本、位置数量、检查项及校验清单摘要 |
| [受限站交付包](../ops/restricted/bundle.py) | 仅从演练包抽取站内页、管理端、服务编译文件、依赖清单、运行时版本文件和 `meta/version.json`。`stage.json` 结构为 `{commit, run, files}`，其中 `files` 将相对路径映射到 `[SHA-256 摘要, Base64 内容]`，整体不超过 6 MiB。沿用主机已有媒体、数据库、依赖和回退站 |

### 用例七　从 PR 检查到受限站交付

```mermaid
sequenceDiagram
    participant G as GitHub
    participant C as Website CI
    participant T as deliver
    participant H as 受限站接收器
    G->>C: PR 创建或更新，检查模拟合并结果
    C->>C: 类型、测试、双版构建、浏览器和打包校验
    C-->>G: 报告检查结果，跳过交付
    opt 获准合并，master 更新
        G->>C: 基于实际合并提交重新构建和检查
        C->>T: 仅提供本次 master 的包和摘要
        T->>T: 校验摘要、提交和运行序号
        T->>G: 核对当前 master 指向
        T->>H: 核对主机身份并探测接收器
        T->>H: 发送 stage.json
        H->>H: 校验主机兼容性，切换代码并重启
        alt 主机验收通过
            H-->>T: ready 和已验收的提交 SHA
        else 激活失败
            H->>H: 恢复原代码指针并重启
            H-->>T: 交付失败
        end
    end
```

[工作流](../.github/workflows/restricted.yml)的 PR 检查不使用部署凭据。仅当前 `master` 的推送可进入串行交付，`deliver` 不签出仓库代码，不复用 PR 构建产物。自动交付只面向受限站，公网生产发布另行核准。

[接收器](../ops/restricted/receiver.py)拒绝过期运行以及不符合主机基线的运行时、依赖、存储和媒体位置变更。主机验收检查服务就绪、六页内容、后台入口隔离和视频分段响应（206）。当前生效的运行序号和提交再次到达时，只复验健康状态。

| 问题 | 处理范围 |
| --- | --- |
| 媒体发布有误 | 在管理中心基于历史清单创建新媒体版，只切换 `media/current` |
| 受限站代码激活失败 | 恢复 `auto/current` 代码指针，保留咨询库和媒体。日常代码回退走新 PR |
| 需暂停站内收件 | 设置 `INQUIRY_WRITES=off` 并重启服务，切至已验证且已补齐影片的 `legacy` 静态站，核对切换窗口内的咨询 |
| 数据损坏 | 在新目录执行隔离恢复、核对最新删除日志和数据，再单独批准启用 |

### 验证依据

- [接口字段测试](../apps/inquiry-api/test/contracts.test.mjs)和[咨询测试](../apps/inquiry-api/test/inbox.test.mjs)覆盖响应字段、权限、并发重试与事务回滚。
- [媒体测试](../apps/inquiry-api/test/media.test.mjs)和[恢复测试](../apps/inquiry-api/test/recovery.test.mjs)覆盖草稿隔离、发布中断、备份损坏、历史导入和删除重放。
- [浏览器用例](../apps/inquiry-api/browser/site.spec.mjs)覆盖桌面和手机表单、丢失回执、管理端会话、跟进冲突和媒体替换。复现步骤见[服务开发指南](../apps/inquiry-api/README.md)和[受限站操作手册](../ops/restricted/README.md)。
