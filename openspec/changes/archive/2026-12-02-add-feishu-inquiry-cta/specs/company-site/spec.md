## MODIFIED Requirements

### Requirement: Homepage brand attraction without project specifics
The homepage SHALL establish brand identity for a **globally leading industrial AI agent company** using a **full-bleed cinematic hero** (video preferred with poster), the brand name as a hero-level signal, the locked positioning line「全球领先的工业 AI 智能体公司」, a short **capability** supporting sentence about industrial-agent perception / judgment / line collaboration (感知、判断、产线协同) that delivers **工业智能体**, a primary inquiry CTA labeled **给我们留言** that opens the configured Feishu Base form share URL when configured (otherwise MAY fall back to mailto sales@scintillar.cn), and a secondary CTA that links to 智能体 using the label pattern「了解工业智能体」(MUST NOT use 工业质检智能体 in hero support or that secondary CTA). Below the hero, the homepage SHALL include **at least two additional full-width showcase stages** that present the industrial agent product nest (named **工业智能体**) and capability/atmosphere framing with large media comparable in density to industrial AI reference sites. The homepage MUST NOT use the retired line「让工业质检定制，不再高成本、高门槛。」, MUST NOT name specific products-as-projects such as 手机中框外观缺陷检测 in the hero, MUST NOT display performance metrics, MUST NOT dump team credentials in the hero, and MUST NOT show chat popups, trial sidebars, hotlines, or WeCom QR codes. Marketing copy on the homepage MUST NOT present **工业质检智能体** as the product name.

#### Scenario: Homepage communicates identity in one viewport
- **WHEN** a visitor lands on the homepage
- **THEN** the first viewport presents brand (星提莱尔 / Scintillar), the positioning line「全球领先的工业 AI 智能体公司」, a short capability supporting line that uses 工业智能体 (not 工业质检智能体), cinematic hero media, a primary CTA「给我们留言」, and a secondary CTA「了解工业智能体」
- **AND** the first viewport does not list specific project names, numeric QC metrics, or team biography blocks
- **AND** the retired QC-cost positioning line does not appear

#### Scenario: Homepage primary CTA opens inquiry form when configured
- **WHEN** a visitor activates the homepage primary CTA and the Feishu form URL is configured
- **THEN** the browser opens that Feishu Base form share URL (new browsing context allowed)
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
The 联系我们 page (route MAY remain `/about`) SHALL present company full name 深圳星提莱尔科技有限公司, English name Scintillar, office address 深圳市南山区粤海街道登良路恒大天璟 A 座 1807, and contact email sales@scintillar.cn. The page title / nav label MUST be **联系我们** (not 关于我们). The about lead MUST identify the company as an industrial AI agent company consistent with「全球领先的工业 AI 智能体公司」(exact lead wording MAY vary; meaning MUST match). Primary conversion MUST be an inquiry CTA that opens the configured Feishu Base form share URL when configured (label MAY be 给我们留言 or 联系销售), with email retained as a clearly actionable secondary contact. The page MUST NOT include a WeCom QR image in this change.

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

## ADDED Requirements

### Requirement: Feishu inquiry form as primary conversion
When a Feishu Base form share URL is configured for the site, primary brand CTAs on 首页, 智能体, and 联系我们 SHALL open that URL rather than mailto. The site MUST remain static (no self-hosted inquiry database). Footer email mailto MAY remain. If the form URL is not configured, CTAs MAY fall back to mailto sales@scintillar.cn so development builds remain usable.

#### Scenario: Configured form URL drives CTAs
- **WHEN** the Feishu form share URL is configured and a visitor activates a primary brand CTA on 首页, 智能体, or 联系我们
- **THEN** navigation targets that Feishu form URL
- **AND** the site does not require a self-hosted inquiry API or database for this conversion path

#### Scenario: Missing form URL falls back safely
- **WHEN** the Feishu form share URL is not configured
- **THEN** primary CTAs MAY use mailto sales@scintillar.cn
- **AND** the site still builds and serves without runtime errors
