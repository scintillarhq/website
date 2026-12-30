## Purpose

Defines the Scintillar multi-page Chinese marketing website: navigation, page purposes, content boundaries, product and team claims, and email-only contact behavior.

## ADDED Requirements

### Requirement: Multi-page Chinese site structure
The system SHALL provide a Chinese marketing site with four primary pages reachable from a persistent top navigation: 首页, 产品服务, 核心技术, and 关于我们. The system MUST NOT include 解决方案 or 加入我们 navigation items in this change.

#### Scenario: Visitor uses primary navigation
- **WHEN** a visitor views any primary page
- **THEN** the top navigation lists exactly 首页, 产品服务, 核心技术, and 关于我们 as primary destinations
- **AND** activating each item navigates to the corresponding page

#### Scenario: Excluded sections are absent
- **WHEN** a visitor inspects primary navigation and footer primary links
- **THEN** no 解决方案 or 加入我们 primary destination is offered

### Requirement: Homepage brand attraction without project specifics
The homepage SHALL establish brand identity for smart-manufacturing industrial QC using a full-bleed industrial atmosphere visual, the brand name as a hero-level signal, the locked positioning line「让工业质检定制，不再高成本、高门槛。」, a short supporting sentence about 智能制造工业质检, and a single email CTA. The homepage MUST NOT name specific products-as-projects such as 手机中框外观缺陷检测, MUST NOT display performance metrics, MUST NOT dump team credentials in the hero, and MUST NOT show chat popups, trial sidebars, hotlines, or WeCom QR codes.

#### Scenario: Homepage communicates identity in one viewport
- **WHEN** a visitor lands on the homepage
- **THEN** the first viewport presents brand (星提莱尔 / Scintillar), the positioning line, a short industrial-QC supporting line, the atmosphere visual, and an email CTA
- **AND** the first viewport does not list specific project names, numeric QC metrics, or team biography blocks

#### Scenario: Homepage excludes heavy conversion chrome
- **WHEN** a visitor views the homepage
- **THEN** no online-chat popup, floating trial panel, phone hotline widget, or WeCom QR is shown

### Requirement: Product service page for appearance defect platform
The 产品服务 page SHALL present the product named **外观缺陷 AI 检测平台** with a platform overview and 手机中框外观缺陷检测 as the first scene. Scene copy MAY state qualitative advantages (多种类中框、无需二次训练、抗强反光干扰). The page MUST NOT publish quantitative metrics such as recall, precision, or latency figures reserved for sales materials. The page MUST NOT fabricate customers, certifications, or completed case results.

#### Scenario: Platform and first scene are visible
- **WHEN** a visitor opens 产品服务
- **THEN** the page titles or clearly names 外观缺陷 AI 检测平台
- **AND** includes 手机中框外观缺陷检测 as a scene under that platform
- **AND** qualitative advantages may appear without numeric performance claims

#### Scenario: Sales-only metrics stay off the site
- **WHEN** a visitor reads the 手机中框 scene content
- **THEN** the page does not show recall 95%, accuracy 90%, ~300ms latency, or “≥3× speedup” style figures

### Requirement: Core technology page with team credibility
The 核心技术 page SHALL explain capability points that support lower-cost, lower-barrier customized industrial QC and SHALL present the three founders with locked roles: 谢思阳 = 创始人; 刘梦宇 = 联合创始人 · 首席科学家; 陈润 = 联合创始人. Team copy MUST NOT use the word 股东. For Liu Mengyu / 刘梦宇, public YOLO wording in this change SHALL use **YOLO26 原作者** and MUST NOT claim YOLO27. Huawei landing claims MAY include user-confirmed wafer/Ascend, campus face recognition at million-user scale, and CBG cracked-screen detection at million-device after-sales automation, with algorithm emphasis on 刘梦宇 and architecture/HA/concurrency emphasis on 谢思阳 and 陈润. Equal visual weight among the three people is REQUIRED (no single halo dominating layout).

#### Scenario: Team roles render correctly
- **WHEN** a visitor views the team block on 核心技术
- **THEN** the three people appear with the locked role labels
- **AND** the word 股东 does not appear
- **AND** layout treats the three people with comparable prominence

#### Scenario: YOLO26 original-author claim is used without YOLO27
- **WHEN** a visitor reads 刘梦宇 credentials on 核心技术
- **THEN** YOLO26 is described as 原作者 (or equivalent “original author” Chinese phrasing approved in copy)
- **AND** YOLO27 is not mentioned

### Requirement: About page company identity and contact
The 关于我们 page SHALL present company full name 深圳星提莱尔科技有限公司, English name Scintillar, office address 深圳市南山区粤海街道登良路恒大天璟 A 座 1807, and contact email sales@scintillar.cn. Primary conversion MUST be email (mailto or clearly actionable email). The page MUST NOT include a WeCom QR image in this change.

#### Scenario: Contact details are complete
- **WHEN** a visitor opens 关于我们
- **THEN** company Chinese name, English name, address, and sales@scintillar.cn are visible
- **AND** the email is actionable as the primary CTA
- **AND** no WeCom QR image is shown

### Requirement: Chinese-only content with i18n hooks
Visible marketing copy SHALL be Chinese for this change. The implementation MUST reserve structural hooks for future localization (for example locale-aware routing or message catalogs) but MUST NOT ship English marketing pages in this change.

#### Scenario: Chinese-only marketing surfaces
- **WHEN** a visitor browses primary pages
- **THEN** marketing copy is presented in Chinese
- **AND** no English marketing locale is offered as a completed experience

### Requirement: No fabricated social proof
Across all pages the system MUST NOT invent customers, logos walls of unverified clients, ROI figures, certifications, awards, or job titles not locked in project context.

#### Scenario: Absence of fabricated proof
- **WHEN** a visitor scans homepage, product, tech, and about pages
- **THEN** no fabricated customer names, fake metrics dashboards, or unverified certification badges appear
