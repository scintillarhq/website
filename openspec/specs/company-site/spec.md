## Purpose

Defines the Scintillar multi-page Chinese marketing website: navigation, page purposes, content boundaries, product and team claims, and on-site inquiry intake with a sales mailbox fallback.

## Requirements

### Requirement: Multi-page Chinese site structure
The system SHALL provide a Chinese marketing site with four primary pages reachable from a persistent top navigation: 首页, 智能体, 关于我们, and 联系我们. Navigation labels MUST use those Chinese names; route paths MAY remain `/`, `/products`, `/tech`, and `/about`. The system MUST NOT include 解决方案 or 加入我们 navigation items in this change.

#### Scenario: Visitor uses primary navigation
- **WHEN** a visitor views any primary page
- **THEN** the top navigation lists exactly 首页, 智能体, 关于我们, and 联系我们 as primary destinations
- **AND** activating each item navigates to the corresponding page

#### Scenario: Excluded sections are absent
- **WHEN** a visitor inspects primary navigation and footer primary links
- **THEN** no 解决方案 or 加入我们 primary destination is offered

### Requirement: Homepage brand attraction without project specifics
The homepage SHALL establish brand identity for a **globally leading industrial AI agent company** using a **full-bleed cinematic hero** (video preferred with poster), the brand name as a hero-level signal, the locked positioning line「全球领先的工业 AI 智能体公司」, a short **capability** supporting sentence about industrial-agent perception / judgment / line collaboration (感知、判断、产线协同) that delivers **工业智能体**, a primary inquiry CTA labeled **给我们留言** that follows the selected site inquiry mode, and a secondary CTA that links to 智能体 using the label pattern「了解工业智能体」(MUST NOT use 工业质检智能体 in hero support or that secondary CTA). Below the hero, the homepage SHALL include **at least two additional full-width showcase stages** that present the industrial agent product nest (named **工业智能体**) and capability/atmosphere framing with large media comparable in density to industrial AI reference sites. The homepage MUST NOT use the retired line「让工业质检定制，不再高成本、高门槛。」, MUST NOT name specific products-as-projects such as 手机中框外观缺陷检测 in the hero, MUST NOT display performance metrics, MUST NOT dump team credentials in the hero, and MUST NOT show chat popups, trial sidebars, hotlines, or WeCom QR codes. Marketing copy on the homepage MUST NOT present **工业质检智能体** as the product name.

#### Scenario: Homepage communicates identity in one viewport
- **WHEN** a visitor lands on the homepage
- **THEN** the first viewport presents brand (星提莱尔 / Scintillar), the positioning line「全球领先的工业 AI 智能体公司」, a short capability supporting line that uses 工业智能体 (not 工业质检智能体), cinematic hero media, a primary CTA「给我们留言」, and a secondary CTA「了解工业智能体」
- **AND** the first viewport does not list specific project names, numeric QC metrics, or team biography blocks
- **AND** the retired QC-cost positioning line does not appear

#### Scenario: Homepage primary CTA opens inquiry form when configured
- **WHEN** a visitor activates the homepage primary CTA with on-site collection enabled
- **THEN** the browser opens the branded on-site form with the homepage hero as its source
- **AND** the CTA label is 给我们留言

#### Scenario: Homepage excludes heavy conversion chrome
- **WHEN** a visitor views the homepage
- **THEN** no online-chat popup, floating trial panel, phone hotline widget, or WeCom QR is shown

#### Scenario: Homepage has multi-stage visual density
- **WHEN** a visitor scrolls the homepage beyond the first viewport
- **THEN** at least two additional full-width showcase stages appear with large media treatments
- **AND** those stages frame industrial QC as nested under industrial AI agents named 工业智能体
- **AND** those stages do not introduce SmartMore product SKUs or fabricated customer proof
- **AND** 工业质检智能体 is not used as the product title in those stages

### Requirement: Product service page for appearance defect platform
The 智能体 page (route MAY remain `/products`) SHALL present the product named **工业智能体** with a product overview and 手机中框外观缺陷检测 as the first scene, using a **large visual layout** (media + copy) rather than a sparse text column. Copy MUST describe industrial QC as an upgraded industrial AI agent product, not as a standalone “外观缺陷 AI 检测平台” brand. Scene copy MAY state qualitative advantages (多种类中框、无需二次训练、抗强反光干扰). The page MUST NOT publish quantitative metrics such as recall, precision, or latency figures reserved for sales materials. The page MUST NOT fabricate customers, certifications, or completed case results. The page MUST NOT present **工业质检智能体** as the primary product title.

#### Scenario: Platform and first scene are visible
- **WHEN** a visitor opens 智能体
- **THEN** the page titles or clearly names 工业智能体
- **AND** includes 手机中框外观缺陷检测 as a scene under that product
- **AND** qualitative advantages may appear without numeric performance claims
- **AND** the product section uses a large media-and-copy composition
- **AND** the retired product name 外观缺陷 AI 检测平台 is not presented as the primary product title
- **AND** 工业质检智能体 is not presented as the primary product title

#### Scenario: Sales-only metrics stay off the site
- **WHEN** a visitor reads the 手机中框 scene content
- **THEN** the page does not show recall 95%, accuracy 90%, ~300ms latency, or “≥3× speedup” style figures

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
All inquiry actions SHALL use the on-site form with attribution in the managed site and the company mailbox in the static fallback. Previously configured external forms MUST be ignored.

#### Scenario: Static fallback
- **WHEN** an operator selects the static fallback or omits the inquiry mode, even with a legacy form URL configured
- **THEN** every inquiry action links to sales@scintillar.cn and no external form or web submission is enabled
- **AND** the four primary pages and email links work without an application server

### Requirement: Configurable inquiry entry points
The site SHALL keep the four primary routes static and offer consistent Chinese inquiry actions from every header, the homepage hero, product overview, first application scene and contact page. All actions MUST honor the selected release mode. The footer and contact page MUST continue to expose sales@scintillar.cn.

#### Scenario: On-site collection selected with a legacy URL still present
- **WHEN** a visitor activates any inquiry action in on-site mode
- **THEN** the site opens its own form, preserves the source page and action, and makes no external form navigation
- **AND** a visitor coming from the inspection scene can change the suggested topic without losing the original source

### Requirement: Accessible on-site inquiry experience
The Chinese inquiry form SHALL require name, company, a valid phone or email, and explicit acceptance of the current privacy notice. Direction, industry and message MUST be optional. A linked notice MUST identify the operator, contact channel, purposes, processing practices, fields, retention period and rights request process. The site MUST NOT send inquiry text or contact details in navigation URLs.

#### Scenario: Completing an inquiry with a keyboard or phone
- **WHEN** a visitor uses the form at 360px width or by keyboard
- **THEN** labels, errors, consent and submission controls are accessible without horizontal scrolling and consent starts unchecked
- **AND** a successful save shows a reference and clears the form, with focus returned to the invoking control if a dialog is dismissed

#### Scenario: Submission cannot be confirmed
- **WHEN** the input is invalid, the notice has changed, the request is throttled or the service is unavailable
- **THEN** the visitor sees a specific recovery action and the sales email, retains current input and receives no false success
- **AND** a response timeout allows a safe retry and a changed notice requires fresh acceptance

#### Scenario: Scripts fail to load
- **WHEN** scripting is disabled
- **THEN** the contact address and privacy notice remain reachable from the on-site inquiry destination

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
Where the homepage system showcase or 智能体 overview presents the 感知 / 判断 / 产线协同 narrative as a companion visual, that visual MUST read as a **production-quality industrial AI agent pipeline surface** (product-console style: perception viewport, judgment surface, and line-collaboration handoff connected as one composition). The visual MUST label or clearly imply the three layers 感知、判断、产线协同. The visual MUST NOT appear as a low-fidelity wireframe of empty cards with placeholder bars. The visual MUST NOT invent quantitative QC metrics, customers, certifications, or case results. Chat, hotline, and WeCom conversion chrome MUST NOT be introduced via the visual.

#### Scenario: Homepage system stage uses pipeline surface
- **WHEN** a visitor views the homepage system showcase stage that pairs copy about 工业智能体 with its companion visual
- **THEN** the companion visual presents a finished product-console / agent-pipeline composition covering 感知、判断、产线协同
- **AND** the composition does not read as a sparse three-card wireframe placeholder
- **AND** no fabricated numeric QC metrics or customer proof appear inside the visual

#### Scenario: 智能体 overview uses the same pipeline surface
- **WHEN** a visitor opens 智能体 and views the product overview media panel
- **THEN** the media panel uses the same production-quality pipeline visual language as the homepage system stage
- **AND** the three-layer narrative remains visible without inventing performance numbers

### Requirement: No homepage trailing CTA band
The homepage MUST NOT include a trailing full-width CTA band (headline + lead + email button strip) below the below-fold showcase stages. Email conversion MUST remain available via the hero CTA group and/or footer contact email. Chat, hotline, and WeCom conversion chrome MUST NOT be introduced as a replacement.

#### Scenario: Homepage ends without CTA band
- **WHEN** a visitor scrolls to the end of the homepage main content (before the footer)
- **THEN** no trailing section titled or equivalent to「一起把工业智能体落到产线」with a paired email CTA strip is shown
- **AND** an email contact path remains available from the hero and/or footer

### Requirement: Explore the inspection workflow
Visitors on 首页 and 智能体 SHALL be able to select 感知, 判断 and 产线协同 to explore the same illustrative workflow using touch or keyboard. Each selection MUST present its own explanation and corresponding industrial visual. The basic explanation and links MUST remain accessible with scripting disabled.

#### Scenario: An inspection phase is selected
- **WHEN** a visitor selects a phase of the inspection workflow
- **THEN** the selected phase, visual and explanation correspond
- **AND** the illustration does not claim a measured result or customer installation

#### Scenario: Compact screen
- **WHEN** a visitor browses the four pages at phone width
- **THEN** navigation, scene controls, workflow labels and contact information fit without horizontal scrolling

### Requirement: Website ICP footer default

The company website SHALL use 粤ICP备2026217751号-1 as the verified default when PUBLIC_ICP is unset. Each page SHALL display it once in the footer as a link to https://beian.miit.gov.cn/ without adding unapproved public security information.

#### Scenario: Normal website build

- **WHEN** the site is built with no ICP override and no approved police registration
- **THEN** every page in both consultation modes links the website ICP number to the official query service and omits the police registration link

#### Scenario: Explicit blank override

- **WHEN** PUBLIC_ICP is explicitly blank
- **THEN** previews may omit the link and a public release fails the existing validation

### Requirement: Customer sign-in through IAM

When an IAM origin is configured, every website page in both inquiry modes SHALL offer a separate 客户登录 link on desktop and in the mobile menu. The website MUST retain its four primary destinations and inquiry actions, and MUST NOT offer public registration, collect customer credentials or link customers to the staff console.

#### Scenario: A customer follows the link

- **WHEN** a visitor activates 客户登录 with a pointer or keyboard, including from a page with query parameters
- **THEN** the browser opens the configured IAM root path in the same tab without query parameters, fragments or referrer
- **AND** the link remains usable without JavaScript

#### Scenario: IAM is not configured

- **WHEN** the IAM origin is unset or blank
- **THEN** the existing site builds without a customer login link

#### Scenario: Invalid configuration

- **WHEN** the origin contains credentials, a non-root path, query, fragment or an unsupported scheme
- **THEN** the build fails without printing the configured value
- **AND** HTTP is allowed only for local loopback previews and public releases require a non-local HTTPS origin

### Requirement: 按实际开放接口发布服务发现

官网 SHALL 通过匿名 GET 提供 /llms.txt Markdown 索引、/openapi.json OpenAPI 描述和 /.well-known/api-catalog 目录。目录 SHALL 使用 application/linkset+json，每个服务使用绝对 anchor、service-doc、service-desc，外部 IAM 与数据资产服务仅使用可信公开源配置。文档 SHALL 说明访客例外、人员和机器凭据边界，排除内部接口、凭据和业务记录。

#### Scenario: 站内咨询模式
- **WHEN** 使用站内表单且配置 IAM 与数据资产服务
- **THEN** 公开索引和目录列出三项服务，本站 OpenAPI 列出发现路径与匿名咨询的来源、字段、限制、权限、响应及错误

#### Scenario: 旧版和未配置的服务
- **WHEN** 构建旧版站点并未配置外部服务
- **THEN** 目录只包含本站，文档不声明站内咨询接口，旧版预览不接受该请求

#### Scenario: 不可信配置或请求头
- **WHEN** 配置非源地址、不安全的外部 HTTP 或发布时的回环地址，或请求带有任意 Host
- **THEN** 无效配置被拒，文档地址不从请求推导

### Requirement: 接口维护同步与可执行检查

项目 SHALL 明确接口增删改须同步公开描述、索引、目录、相关说明与测试。常规检查 SHALL 核对路由方法、公开权限、响应媒体类型、文档引用和敏感信息。

#### Scenario: 运行例行检查
- **WHEN** 接口与文档不同步、访问范围改变、链接失效或发现文件混入敏感内容
- **THEN** 检查失败，要求核查实现和全部发现材料
