## MODIFIED Requirements

### Requirement: Multi-page Chinese site structure
The system SHALL provide a Chinese marketing site with four primary pages reachable from a persistent top navigation: 首页, 智能体, 核心能力, and 关于我们. Navigation labels MUST use those Chinese names; route paths MAY remain `/`, `/products`, `/tech`, and `/about`. The system MUST NOT include 解决方案 or 加入我们 navigation items in this change.

#### Scenario: Visitor uses primary navigation
- **WHEN** a visitor views any primary page
- **THEN** the top navigation lists exactly 首页, 智能体, 核心能力, and 关于我们 as primary destinations
- **AND** activating each item navigates to the corresponding page

#### Scenario: Excluded sections are absent
- **WHEN** a visitor inspects primary navigation and footer primary links
- **THEN** no 解决方案 or 加入我们 primary destination is offered

### Requirement: Homepage brand attraction without project specifics
The homepage SHALL establish brand identity for a **globally leading industrial AI agent company** using a **full-bleed cinematic hero** (video preferred with poster), the brand name as a hero-level signal, the locked positioning line「全球领先的工业 AI 智能体公司」, a short **capability** supporting sentence about industrial-agent perception / judgment / line collaboration (感知、判断、产线协同), and a single email CTA. Below the hero, the homepage SHALL include **at least two additional full-width showcase stages** that present the industrial QC agent product nest and capability/atmosphere framing with large media comparable in density to industrial AI reference sites. The homepage MUST NOT use the retired line「让工业质检定制，不再高成本、高门槛。」, MUST NOT name specific products-as-projects such as 手机中框外观缺陷检测 in the hero, MUST NOT display performance metrics, MUST NOT dump team credentials in the hero, and MUST NOT show chat popups, trial sidebars, hotlines, or WeCom QR codes.

#### Scenario: Homepage communicates identity in one viewport
- **WHEN** a visitor lands on the homepage
- **THEN** the first viewport presents brand (星提莱尔 / Scintillar), the positioning line「全球领先的工业 AI 智能体公司」, a short capability supporting line, cinematic hero media, and an email CTA
- **AND** the first viewport does not list specific project names, numeric QC metrics, or team biography blocks
- **AND** the retired QC-cost positioning line does not appear

#### Scenario: Homepage excludes heavy conversion chrome
- **WHEN** a visitor views the homepage
- **THEN** no online-chat popup, floating trial panel, phone hotline widget, or WeCom QR is shown

#### Scenario: Homepage has multi-stage visual density
- **WHEN** a visitor scrolls the homepage beyond the first viewport
- **THEN** at least two additional full-width showcase stages appear with large media treatments
- **AND** those stages frame industrial QC as nested under industrial AI agents
- **AND** those stages do not introduce SmartMore product SKUs or fabricated customer proof

### Requirement: Product service page for appearance defect platform
The 智能体 page (route MAY remain `/products`) SHALL present the product named **工业质检智能体** with a product overview and 手机中框外观缺陷检测 as the first scene, using a **large visual layout** (media + copy) rather than a sparse text column. Copy MUST describe industrial QC as an upgraded industrial AI agent product, not as a standalone “外观缺陷 AI 检测平台” brand. Scene copy MAY state qualitative advantages (多种类中框、无需二次训练、抗强反光干扰). The page MUST NOT publish quantitative metrics such as recall, precision, or latency figures reserved for sales materials. The page MUST NOT fabricate customers, certifications, or completed case results.

#### Scenario: Platform and first scene are visible
- **WHEN** a visitor opens 智能体
- **THEN** the page titles or clearly names 工业质检智能体
- **AND** includes 手机中框外观缺陷检测 as a scene under that product
- **AND** qualitative advantages may appear without numeric performance claims
- **AND** the product section uses a large media-and-copy composition
- **AND** the retired product name 外观缺陷 AI 检测平台 is not presented as the primary product title

#### Scenario: Sales-only metrics stay off the site
- **WHEN** a visitor reads the 手机中框 scene content
- **THEN** the page does not show recall 95%, accuracy 90%, ~300ms latency, or “≥3× speedup” style figures

### Requirement: Core technology page with team credibility
The 核心能力 page (route MAY remain `/tech`) SHALL explain capability points that support industrial AI agents for industrial QC (感知、判断、产线协同 / engineering deliverability) and SHALL present the three founders with locked roles: 谢思阳 = 创始人; 刘梦宇 = 联合创始人 · 首席科学家; 陈润 = 联合创始人. Presentation SHALL use a polished equal-weight visual grid with entrance motion consistent with site cinematics. Team copy MUST NOT use the word 股东. For Liu Mengyu / 刘梦宇, public YOLO wording SHALL use **YOLO26 原作者** and MUST NOT claim YOLO27. Huawei landing claims MAY include user-confirmed wafer/Ascend, campus face recognition at million-user scale, and CBG cracked-screen detection at million-device after-sales automation, with algorithm emphasis on 刘梦宇 and architecture/HA/concurrency emphasis on 谢思阳 and 陈润. Capability copy MUST NOT center the retired QC-cost value line as the page thesis.

#### Scenario: Team roles render correctly
- **WHEN** a visitor views the team block on 核心能力
- **THEN** the three people appear with the locked role labels
- **AND** the word 股东 does not appear
- **AND** layout treats the three people with comparable prominence

#### Scenario: YOLO26 original-author claim is used without YOLO27
- **WHEN** a visitor reads 刘梦宇 credentials on 核心能力
- **THEN** YOLO26 is described as 原作者 (or equivalent “original author” Chinese phrasing approved in copy)
- **AND** YOLO27 is not mentioned

#### Scenario: Capabilities support agent framing
- **WHEN** a visitor reads the capability points on 核心能力
- **THEN** the points describe industrial AI agent / QC-agent delivery capabilities
- **AND** the page thesis is not the retired line「让工业质检定制，不再高成本、高门槛。」

### Requirement: About page company identity and contact
The 关于我们 page SHALL present company full name 深圳星提莱尔科技有限公司, English name Scintillar, office address 深圳市南山区粤海街道登良路恒大天璟 A 座 1807, and contact email sales@scintillar.cn. The about lead MUST identify the company as an industrial AI agent company consistent with「全球领先的工业 AI 智能体公司」(exact lead wording MAY vary; meaning MUST match). Primary conversion MUST be email (mailto or clearly actionable email). The page MUST NOT include a WeCom QR image in this change.

#### Scenario: Contact details are complete
- **WHEN** a visitor opens 关于我们
- **THEN** company Chinese name, English name, address, and sales@scintillar.cn are visible
- **AND** the email is actionable as the primary CTA
- **AND** no WeCom QR image is shown

#### Scenario: About lead matches agent identity
- **WHEN** a visitor reads the about lead
- **THEN** the company is described as an industrial AI agent company
- **AND** the lead does not describe the company as only a machine-vision industrial QC vendor without the agent identity

### Requirement: No fabricated social proof
Across all pages the system MUST NOT invent customers, logo walls of unverified clients, ROI figures, certifications, awards, rankings, or job titles not locked in project context. The assertive positioning claim「全球领先的工业 AI 智能体公司」MAY appear as company identity copy when locked in project context, but MUST NOT be presented as a third-party ranking, market-share figure, or certification badge.

#### Scenario: Absence of fabricated proof
- **WHEN** a visitor scans homepage, agent product, capability, and about pages
- **THEN** no fabricated customer names, fake metrics dashboards, or unverified certification badges appear

#### Scenario: Global-leading claim is identity not ranking chrome
- **WHEN** a visitor encounters「全球领先」on the site
- **THEN** it appears as company positioning / identity copy
- **AND** it is not accompanied by invented ranking tables, award badges, or third-party certification marks used to prove the claim
