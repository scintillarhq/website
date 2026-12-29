## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Feishu inquiry form as primary conversion
**Reason**: Requiring external collection and prohibiting a first-party store prevents branded collection and durable internal follow-up.
**Migration**: Keep the static site and the former Feishu URL as an explicit legacy release option. Activate on-site collection only after the separate service and approved notices are ready. Retain the sales email.

## ADDED Requirements

### Requirement: Configurable inquiry entry points
The site SHALL keep the four primary routes static and offer consistent Chinese inquiry actions from every header, the homepage hero, product overview, first application scene and contact page. All actions MUST honor the selected release mode. The footer and contact page MUST continue to expose sales@scintillar.cn.

#### Scenario: On-site collection selected with a legacy URL still present
- **WHEN** a visitor activates any inquiry action in on-site mode
- **THEN** the site opens its own form, preserves the source page and action, and makes no external form navigation
- **AND** a visitor coming from the inspection scene can change the suggested topic without losing the original source

#### Scenario: A static legacy release is served
- **WHEN** an operator selects legacy mode or omits the mode
- **THEN** inquiry actions open the configured Feishu form when present and otherwise open the sales email
- **AND** no application server is required for those links or the four public pages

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
