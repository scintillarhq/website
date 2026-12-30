## Purpose

Defines the Scintillar multi-page Chinese marketing website: navigation, page purposes, content boundaries, product and team claims, and on-site inquiry intake with a sales mailbox fallback.

## Requirements

### Requirement: Multi-page Chinese site structure

官网 SHALL 使用中文导航「首页」「产品与服务」「关于我们」「联系我们」，分别保留 `/`、`/products/`、`/tech/`、`/about/`。另保留 `/inquiry/` 和 `/privacy/`，客户登录和业务咨询独立于主导航。所有页面 SHALL 保留移动菜单、地址可直接访问及可索引的静态正文。

#### Scenario: Visitor uses primary navigation
- **WHEN** 访客使用任一主页面的桌面或移动导航
- **THEN** 四个入口按指定名称和顺序展示，旧产品链接仍打开产品与服务，两项服务均可到达

#### Scenario: Excluded sections are absent
- **WHEN** 查看页首与页脚导航
- **THEN** 不新增解决方案、加入我们、自助开户、员工管理等入口

### Requirement: Homepage brand attraction without project specifics

首页 SHALL 使用全幅工业影片和海报、星提莱尔品牌及现有定位「全球领先的工业 AI 智能体公司」，用简短文案连接工业质检和数据管理。首屏 SHALL 提供「给我们留言」和「了解产品与服务」。后续至少两个完整展示区分别介绍工业智能体和数据管理平台，均有可直接到达的产品内容。

#### Scenario: Homepage communicates identity in one viewport
- **WHEN** 首次进入首页或影片无法播放
- **THEN** 首屏仍清晰呈现品牌、定位、业务价值和两个入口，不放具体项目、性能数字、团队履历或已停用的成本宣传语

#### Scenario: Homepage primary CTA opens inquiry form when configured
- **WHEN** 在站内版选择「给我们留言」
- **THEN** 打开本站咨询页并保留首页来源，另一个入口打开服务总览

#### Scenario: Homepage excludes heavy conversion chrome
- **WHEN** 浏览首页
- **THEN** 不出现聊天弹窗、试用浮栏、热线挂件、企微二维码或虚构背书

#### Scenario: Homepage has multi-stage visual density
- **WHEN** 访客滚动首屏以下区域
- **THEN** 能分别辨认工业智能体的感知、判断、产线协同流程和数据管理平台的图像归集、标注与数据集管理，各有独立图示和入口

### Requirement: Product service page for appearance defect platform

产品与服务页 SHALL 并列提供工业智能体和数据管理平台的可定位章节，说明适用对象、工作内容和咨询路径。工业智能体保留研发中的手机中框外观缺陷检测场景。数据管理平台 SHALL 说明面向已开通企业的产品、图像、标注和数据集管理，不承诺未交付功能。

#### Scenario: Platform and first scene are visible
- **WHEN** 进入产品页或直接访问两项产品的锚点
- **THEN** 能从总览分别定位图文说明、场景和咨询入口，手机中框检测仍属于工业智能体，数据管理平台有独立标题和工作流程

#### Scenario: Sales-only metrics stay off the site
- **WHEN** 访客查看任一场景
- **THEN** 不展示销售专用指标、虚构客户、认证或案例结果，研发内容不标作已投产，不以旧产品别名替代工业智能体

### Requirement: Core technology page with team credibility
The 关于我们 page (route MAY remain `/tech`) SHALL explain capability points that support industrial AI agents for industrial QC (感知、判断、产线协同 / engineering deliverability) and SHALL present the four founders with locked roles: 谢思阳 = 创始人; 刘梦宇 = 联合创始人 · 首席科学家; 陈润 = 联合创始人; 谢海军 = 联合创始人 · 首席架构师. The 核心团队 section MUST use the supplied portraits in their original colors and give every member one short biography paragraph. The page title / nav label MUST be **关于我们** (not 核心能力). Presentation SHALL use a polished equal-weight visual grid with entrance motion consistent with site cinematics. Team copy MUST NOT use the word 股东. For Liu Mengyu / 刘梦宇, public YOLO wording SHALL use **YOLO26 论文共同作者** and MUST NOT claim YOLO27. Huawei landing claims MAY include user-confirmed wafer/Ascend, campus face recognition at million-user scale, and CBG cracked-screen detection at million-device after-sales automation, with algorithm emphasis on 刘梦宇 and architecture/HA/concurrency emphasis on 谢思阳 and 陈润. Capability copy MUST NOT center the retired QC-cost value line as the page thesis.

#### Scenario: Team roles render correctly
- **WHEN** a visitor views the team block on 关于我们
- **THEN** all four people appear with the locked role labels
- **AND** the word 股东 does not appear
- **AND** layout treats all four people with comparable prominence

#### Scenario: YOLO26 co-authorship is stated without YOLO27
- **WHEN** a visitor reads the updated 刘梦宇 credentials on 关于我们 in place of the former original-author claim
- **THEN** YOLO26 is described as 论文共同作者
- **AND** YOLO27 is not mentioned

#### Scenario: Capabilities support agent framing
- **WHEN** a visitor reads the capability points on 关于我们
- **THEN** the points describe industrial AI agent / QC-agent delivery capabilities
- **AND** the page thesis is not the retired line「让工业质检定制，不再高成本、高门槛。」
- **AND** the page is titled or headed 关于我们

#### Scenario: Chief architect profile and color portraits
- **WHEN** a visitor views 核心团队 on a phone, tablet or desktop
- **THEN** all four color portraits appear alongside the correct names and roles without horizontal scrolling
- **AND** 谢海军 appears as 联合创始人 · 首席架构师 with one unnumbered paragraph summarizing his algorithm scientist roles at IBM, 华为 and 诺基亚, technical focus, 20 余年 of experience, 10 余项专利 and enterprise AI product delivery
- **AND** the other three founder profiles retain their biographies and roles

### Requirement: About page company identity and contact
The 联系我们 page (route MAY remain `/about`) SHALL present company full name 深圳星提莱尔科技有限公司, English name Scintillar, office address 深圳市南山区粤海街道登良路恒大天璟 A 座 1807, and contact email sales@scintillar.cn. The page title / nav label MUST be **联系我们** (not 关于我们). The about lead MUST identify the company as an industrial AI agent company consistent with「全球领先的工业 AI 智能体公司」(exact lead wording MAY vary; meaning MUST match). Primary conversion MUST be an inquiry CTA that follows the selected site inquiry mode (label MAY be 给我们留言 or 联系销售), with email retained as a clearly actionable secondary contact. The page MUST NOT include a WeCom QR image in this change.

#### Scenario: Contact details are complete
- **WHEN** a visitor opens 联系我们
- **THEN** company Chinese name, English name, address, and sales@scintillar.cn are visible
- **AND** a primary inquiry CTA is present
- **AND** the email remains actionable as secondary contact
- **AND** no WeCom QR image is shown
- **AND** the page is titled or headed 联系我们

#### Scenario: About lead matches agent identity
- **WHEN** a visitor reads the about lead
- **THEN** the company is described as an industrial AI agent company
- **AND** the lead does not describe the company as only a machine-vision industrial QC vendor without the agent identity

### Requirement: Company contact entry points

站内版 SHALL 将所有业务咨询引导到自有表单，静态应急版只提供公司邮箱。旧外部表单配置、页面跳转和飞书通知 MUST 始终失效。

#### Scenario: Static fallback
- **WHEN** 选择静态应急版本或独立静态预览未指定收件模式，即使留有旧表单地址
- **THEN** 所有咨询入口使用 sales@scintillar.cn，四个主页面和邮箱链接无需应用服务即可访问，表单不可提交

### Requirement: Configurable inquiry entry points

官网 SHALL 覆盖六页页头、首页首屏、工业智能体概览、检测场景、数据管理平台和联系页的咨询入口。页脚和联系页保留销售邮箱。来源与咨询方向分开保存，不传递原页面参数或个人资料。

#### Scenario: On-site collection selected with a legacy URL still present
- **WHEN** 从任一入口进入站内咨询，即使部署曾设置旧表单地址
- **THEN** 页面只进入本站表单，按已知来源预选方向，改选后保留原来源，未知来源视为直接访问

### Requirement: Accessible on-site inquiry experience

官网 SHALL 提供全新中文原生表单，姓名、公司、有效电话或邮箱和主动同意当前隐私告知为必填，行业、方向、留言选填。方向包括工业智能体、手机中框外观缺陷检测、数据管理平台、商务合作、其他。告知 SHALL 说明运营方、处理目的和方式、范围、保存期限、联系与权利请求渠道。个人资料不得进入 URL、分析事件、普通日志或第三方表单。

#### Scenario: Completing an inquiry with a keyboard or phone
- **WHEN** 使用键盘或 360px 宽度填写表单
- **THEN** 标签、字段错误、提交状态和默认未勾选的隐私同意均可访问，无横向滚动。保存成功后清空输入、聚焦网页回执，仅展示咨询编号及提示，不向访客发短信或邮件，不开户，不提供匿名查单

#### Scenario: Submission cannot be confirmed
- **WHEN** 输入无效、告知版本变化、限流、超时或保存失败
- **THEN** 保留输入并给出针对性恢复建议和邮箱，不显示成功。告知变化须重新确认，原样重试可取得同一编号，修改后再次提交使用新请求标识

#### Scenario: Scripts fail to load
- **WHEN** 脚本不可用
- **THEN** 本站仍可访问邮箱和隐私说明，表单不会以查询参数提交或回退至外部服务

### Requirement: Verified publication information
Public releases SHALL show the supplied verified ICP number in the homepage footer linking to the official filing service and display the supplied public security registration link when available. Previews MUST NOT fabricate registration identifiers.

#### Scenario: Checking a production release
- **WHEN** the verified ICP identifier is missing, or the on-site release lacks its approved privacy version
- **THEN** the production release check fails and identifies the missing setting without disclosing secrets

#### Scenario: Verified information supplied
- **WHEN** the primary or fallback site is built for production with verified registration data
- **THEN** the displayed identifiers and official links match the supplied values without changing primary navigation

### Requirement: Chinese-only content with i18n hooks
Visible marketing copy SHALL be Chinese for this change. The implementation MUST reserve structural hooks for future localization (for example locale-aware routing or message catalogs) but MUST NOT ship English marketing pages in this change.

#### Scenario: Chinese-only marketing surfaces
- **WHEN** a visitor browses primary pages
- **THEN** marketing copy is presented in Chinese
- **AND** no English marketing locale is offered as a completed experience

### Requirement: No fabricated social proof
Across all pages the system MUST NOT invent customers, logo walls of unverified clients, ROI figures, certifications, awards, rankings, or job titles not locked in project context. The assertive positioning claim「全球领先的工业 AI 智能体公司」MAY appear as company identity copy when locked in project context, but MUST NOT be presented as a third-party ranking, market-share figure, or certification badge.

#### Scenario: Absence of fabricated proof
- **WHEN** a visitor scans homepage, agent product, capability, and about pages
- **THEN** no fabricated customer names, fake metrics dashboards, or unverified certification badges appear

#### Scenario: Global-leading claim is identity not ranking chrome
- **WHEN** a visitor encounters「全球领先」on the site
- **THEN** it appears as company positioning / identity copy
- **AND** it is not accompanied by invented ranking tables, award badges, or third-party certification marks used to prove the claim

### Requirement: Industrial agent pipeline system visual

首页和产品与服务页的工业智能体章节 SHALL 共享完整的感知、判断、产线协同图示。数据管理平台另用无客户数据的示意图展示从导入到导出的流程，禁止用空白占位卡、虚构性能或未授权素材。

#### Scenario: Homepage system stage uses pipeline surface
- **WHEN** 查看工业智能体展示区
- **THEN** 图文一致，体现采集、缺陷判断和产线交接，无弹窗或伪造结果

#### Scenario: 智能体 overview uses the same pipeline surface
- **WHEN** 进入产品与服务页
- **THEN** 工业智能体延续首页三阶段图示，访客能将其与数据管理平台的操作示意清晰区分

### Requirement: No homepage trailing CTA band
The homepage MUST NOT include a trailing full-width CTA band (headline + lead + email button strip) below the below-fold showcase stages. Email conversion MUST remain available via the hero CTA group and/or footer contact email. Chat, hotline, and WeCom conversion chrome MUST NOT be introduced as a replacement.

#### Scenario: Homepage ends without CTA band
- **WHEN** a visitor scrolls to the end of the homepage main content (before the footer)
- **THEN** no trailing section titled or equivalent to「一起把工业智能体落到产线」with a paired email CTA strip is shown
- **AND** an email contact path remains available from the hero and/or footer

### Requirement: Explore the inspection workflow

首页和产品与服务页 SHALL 支持触摸与键盘切换感知、判断和产线协同，保留无脚本说明与链接。

#### Scenario: An inspection phase is selected
- **WHEN** 切换阶段
- **THEN** 选中状态、说明和示意一致，不暗示实际客户部署或实测结果

#### Scenario: Compact screen
- **WHEN** 手机访问六个页面
- **THEN** 导航、场景控制、两项产品、联系和表单无需横向滚动

### Requirement: Website ICP footer default

The company website SHALL use 粤ICP备2026217751号-1 as the verified default when PUBLIC_ICP is unset. Each page SHALL display it once in the footer as a link to https://beian.miit.gov.cn/ without adding unapproved public security information.

#### Scenario: Normal website build

- **WHEN** the site is built with no ICP override and no approved police registration
- **THEN** every page in both consultation modes links the website ICP number to the official query service and omits the police registration link

#### Scenario: Explicit blank override

- **WHEN** PUBLIC_ICP is explicitly blank
- **THEN** previews may omit the link and a public release fails the existing validation

### Requirement: Customer sign-in through IAM

两种站点均 SHALL 在配置可信 IAM 业务源时于六页桌面页头及移动菜单提供独立「客户登录」。明确账号由平台超管开通，官网不收凭据、不自助注册、不链接员工后台，咨询与账号开通无关。

#### Scenario: A customer follows the link
- **WHEN** 使用鼠标或键盘点击登录，即使来源页带查询参数或禁用脚本
- **THEN** 在当前标签进入 IAM 业务根地址，无查询串、片段和来源信息。首次激活、认证、服务选择及权限均由 IAM 处理

#### Scenario: IAM is not configured
- **WHEN** 未配置或留空
- **THEN** 隐藏入口，保留咨询。首次正式切换前应验证客户登录可用

#### Scenario: Invalid configuration
- **WHEN** 目标带用户信息、路径、查询串、片段或不支持的协议
- **THEN** 构建失败且不回显配置。仅本机回环预览允许 HTTP，正式发布要求非回环 HTTPS

### Requirement: 按实际开放接口发布服务发现

官网 SHALL 通过匿名 GET 提供 Markdown 索引 `/llms.txt`、`/openapi.json` 和 `application/linkset+json` 的 `/.well-known/api-catalog`。目录使用绝对 anchor、service-doc、service-desc，仅从受信公开源配置导出链接。说明访客例外、人员及机器凭据边界，排除内部接口、凭据和业务记录。

#### Scenario: 站内咨询模式
- **WHEN** 使用站内表单且已配置 IAM 与数据管理平台
- **THEN** 索引和目录列出三项服务，本站契约准确列出发现接口及匿名 POST /api/inquiries 的来源和方向、校验、限制、回执和错误，排除销售记录与通知管理

#### Scenario: 旧版和未配置的服务
- **WHEN** 使用静态邮箱应急版且未配置外部服务
- **THEN** 目录只包含本站，文档不声明咨询提交，同模式预览不接收该请求

#### Scenario: 不可信配置或请求头
- **WHEN** 配置非源地址、不安全外部 HTTP、发布时的回环地址或请求带任意 Host
- **THEN** 拒绝无效配置，文档地址不从请求推导

### Requirement: 接口维护同步与可执行检查

项目 SHALL 明确接口增删改须同步公开描述、索引、目录、相关说明与测试。常规检查 SHALL 核对路由方法、公开权限、响应媒体类型、文档引用和敏感信息。

#### Scenario: 运行例行检查
- **WHEN** 接口与文档不同步、访问范围改变、链接失效或发现文件混入敏感内容
- **THEN** 检查失败，要求核查实现和全部发现材料

### Requirement: 可重复的站点构建验收

站点本地验收 SHALL 使用当前 Node 和 npm 工具链调用子项目脚本。嵌套命令应保留用户工具查找顺序，并避免在 Windows 下重复叠加同一组项目命令目录。

#### Scenario: 从深目录运行发布演练
- **WHEN** 在已按锁文件安装依赖、工具路径可正常使用的 Windows 工作区启动演练
- **THEN** 子命令可使用项目内安装的工具，运行类型、单测、双站、浏览器与制品检查，任一失败须停止打包

### Requirement: Light-dominant page atmosphere
The four primary pages SHALL use light surfaces and dark text for their main editorial sections. Cinematic media, mastheads and the footer MAY use dark backgrounds for contrast.

#### Scenario: Moving beyond the hero
- **WHEN** a visitor scrolls into the main content or opens an inner page
- **THEN** white or pale sections with dark text break up the dark media surfaces
- **AND** the scrolled navigation uses a light background and dark text
