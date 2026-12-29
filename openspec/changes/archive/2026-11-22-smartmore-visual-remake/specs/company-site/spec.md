## Purpose

Updates company-site behavior so pages deliver SmartMore-like visual density and multi-stage showcases while preserving Scintillar content rules.

## MODIFIED Requirements

### Requirement: Homepage brand attraction without project specifics
The homepage SHALL establish brand identity for smart-manufacturing industrial QC using a **full-bleed cinematic hero** (video preferred with poster), the brand name as a hero-level signal, the locked positioning line「让工业质检定制，不再高成本、高门槛。」, a short supporting sentence about 智能制造工业质检, and a single email CTA. Below the hero, the homepage SHALL include **at least two additional full-width showcase stages** (for example product-system overview and capability/atmosphere panel) with large media comparable in density to industrial AI reference sites. The homepage MUST NOT name specific products-as-projects such as 手机中框外观缺陷检测 in the hero, MUST NOT display performance metrics, MUST NOT dump team credentials in the hero, and MUST NOT show chat popups, trial sidebars, hotlines, or WeCom QR codes.

#### Scenario: Homepage communicates identity in one viewport
- **WHEN** a visitor lands on the homepage
- **THEN** the first viewport presents brand (星提莱尔 / Scintillar), the positioning line, a short industrial-QC supporting line, cinematic hero media, and an email CTA
- **AND** the first viewport does not list specific project names, numeric QC metrics, or team biography blocks

#### Scenario: Homepage excludes heavy conversion chrome
- **WHEN** a visitor views the homepage
- **THEN** no online-chat popup, floating trial panel, phone hotline widget, or WeCom QR is shown

#### Scenario: Homepage has multi-stage visual density
- **WHEN** a visitor scrolls the homepage beyond the first viewport
- **THEN** at least two additional full-width showcase stages appear with large media treatments
- **AND** those stages do not introduce SmartMore product SKUs or fabricated customer proof

### Requirement: Product service page for appearance defect platform
The 产品服务 page SHALL present the product named **外观缺陷 AI 检测平台** with a platform overview and 手机中框外观缺陷检测 as the first scene, using a **large visual layout** (media + copy) rather than a sparse text column. Scene copy MAY state qualitative advantages (多种类中框、无需二次训练、抗强反光干扰). The page MUST NOT publish quantitative metrics such as recall, precision, or latency figures reserved for sales materials. The page MUST NOT fabricate customers, certifications, or completed case results.

#### Scenario: Platform and first scene are visible
- **WHEN** a visitor opens 产品服务
- **THEN** the page titles or clearly names 外观缺陷 AI 检测平台
- **AND** includes 手机中框外观缺陷检测 as a scene under that platform
- **AND** qualitative advantages may appear without numeric performance claims
- **AND** the platform section uses a large media-and-copy composition

#### Scenario: Sales-only metrics stay off the site
- **WHEN** a visitor reads the 手机中框 scene content
- **THEN** the page does not show recall 95%, accuracy 90%, ~300ms latency, or “≥3× speedup” style figures

### Requirement: Core technology page with team credibility
The 核心技术 page SHALL explain capability points that support lower-cost, lower-barrier customized industrial QC and SHALL present the three founders with locked roles: 谢思阳 = 创始人; 刘梦宇 = 联合创始人 · 首席科学家; 陈润 = 联合创始人. Presentation SHALL use a polished equal-weight visual grid with entrance motion consistent with site cinematics. Team copy MUST NOT use the word 股东. For Liu Mengyu / 刘梦宇, public YOLO wording SHALL use **YOLO26 原作者** and MUST NOT claim YOLO27. Huawei landing claims MAY include user-confirmed wafer/Ascend, campus face recognition at million-user scale, and CBG cracked-screen detection at million-device after-sales automation, with algorithm emphasis on 刘梦宇 and architecture/HA/concurrency emphasis on 谢思阳 and 陈润.

#### Scenario: Team roles render correctly
- **WHEN** a visitor views the team block on 核心技术
- **THEN** the three people appear with the locked role labels
- **AND** the word 股东 does not appear
- **AND** layout treats the three people with comparable prominence

#### Scenario: YOLO26 original-author claim is used without YOLO27
- **WHEN** a visitor reads 刘梦宇 credentials on 核心技术
- **THEN** YOLO26 is described as 原作者 (or equivalent “original author” Chinese phrasing approved in copy)
- **AND** YOLO27 is not mentioned
