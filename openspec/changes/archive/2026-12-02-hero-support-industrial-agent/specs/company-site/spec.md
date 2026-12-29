## MODIFIED Requirements

### Requirement: Homepage brand attraction without project specifics
The homepage SHALL establish brand identity for a **globally leading industrial AI agent company** using a **full-bleed cinematic hero** (video preferred with poster), the brand name as a hero-level signal, the locked positioning line「全球领先的工业 AI 智能体公司」, a short **capability** supporting sentence about industrial-agent perception / judgment / line collaboration (感知、判断、产线协同) that delivers **工业智能体**, a primary email CTA, and a secondary CTA that links to 智能体 using the label pattern「了解工业智能体」(MUST NOT use 工业质检智能体 in hero support or that secondary CTA). Below the hero, the homepage SHALL include **at least two additional full-width showcase stages** that present the industrial agent product nest (named **工业智能体**) and capability/atmosphere framing with large media comparable in density to industrial AI reference sites. The homepage MUST NOT use the retired line「让工业质检定制，不再高成本、高门槛。」, MUST NOT name specific products-as-projects such as 手机中框外观缺陷检测 in the hero, MUST NOT display performance metrics, MUST NOT dump team credentials in the hero, and MUST NOT show chat popups, trial sidebars, hotlines, or WeCom QR codes. Marketing copy on the homepage MUST NOT present **工业质检智能体** as the product name.

#### Scenario: Homepage communicates identity in one viewport
- **WHEN** a visitor lands on the homepage
- **THEN** the first viewport presents brand (星提莱尔 / Scintillar), the positioning line「全球领先的工业 AI 智能体公司」, a short capability supporting line that uses 工业智能体 (not 工业质检智能体), cinematic hero media, an email CTA, and a secondary CTA「了解工业智能体」
- **AND** the first viewport does not list specific project names, numeric QC metrics, or team biography blocks
- **AND** the retired QC-cost positioning line does not appear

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
