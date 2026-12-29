## MODIFIED Requirements

### Requirement: Multi-page Chinese site structure
The system SHALL provide a Chinese marketing site with four primary pages reachable from a persistent top navigation: 首页, 智能体, 核心能力, and 联系我们. Navigation labels MUST use those Chinese names; route paths MAY remain `/`, `/products`, `/tech`, and `/about`. The system MUST NOT include 解决方案 or 加入我们 navigation items in this change.

#### Scenario: Visitor uses primary navigation
- **WHEN** a visitor views any primary page
- **THEN** the top navigation lists exactly 首页, 智能体, 核心能力, and 联系我们 as primary destinations
- **AND** activating each item navigates to the corresponding page

#### Scenario: Excluded sections are absent
- **WHEN** a visitor inspects primary navigation and footer primary links
- **THEN** no 解决方案 or 加入我们 primary destination is offered

### Requirement: About page company identity and contact
The 联系我们 page (route MAY remain `/about`) SHALL present company full name 深圳星提莱尔科技有限公司, English name Scintillar, office address 深圳市南山区粤海街道登良路恒大天璟 A 座 1807, and contact email sales@scintillar.cn. The page title / nav label MUST be **联系我们** (not 关于我们). The about lead MUST identify the company as an industrial AI agent company consistent with「全球领先的工业 AI 智能体公司」(exact lead wording MAY vary; meaning MUST match). Primary conversion MUST be email (mailto or clearly actionable email). The page MUST NOT include a WeCom QR image in this change.

#### Scenario: Contact details are complete
- **WHEN** a visitor opens 联系我们
- **THEN** company Chinese name, English name, address, and sales@scintillar.cn are visible
- **AND** the email is actionable as the primary CTA
- **AND** no WeCom QR image is shown
- **AND** the page is titled or headed 联系我们

#### Scenario: About lead matches agent identity
- **WHEN** a visitor reads the about lead
- **THEN** the company is described as an industrial AI agent company
- **AND** the lead does not describe the company as only a machine-vision industrial QC vendor without the agent identity
