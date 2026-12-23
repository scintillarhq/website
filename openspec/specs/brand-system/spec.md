## Purpose

Defines Scintillar brand-visual rules for the marketing site: logo lockup, color tokens, typography, hero atmosphere, and copyright-safe imagery policy.

## Requirements

### Requirement: Logo lockup
The site SHALL use a brand lockup consisting of a geometric aperture/spark mark plus bilingual wordmark: English **Scintillar** as the primary Latin signal and Chinese **星提莱尔** as secondary. The mark MUST read as a **simple, high-recognition optical aperture** with a **single amber spark accent** — one clear outer aperture form and at most one inner focus cue, not a faint multi-ring wireframe, letter-monogram collage, chip icon, or mascot. At header size (~36px mark), the mark MUST remain clearly distinguishable from generic circular icons. The spark accent MUST use the brand amber token. On dark hero/media backgrounds the lockup MUST use light wordmark colors; on light page chrome the lockup MUST use dark wordmark colors that remain legible.

#### Scenario: Header shows correct lockup
- **WHEN** a visitor views the site header over the dark cinematic hero
- **THEN** the aperture/spark mark appears with Scintillar and 星提莱尔 wordmark elements
- **AND** the presentation remains legible on the dark hero treatment
- **AND** the mark reads as a simple aperture-with-spark, not a thin double-ring sketch

#### Scenario: Lockup adapts on light chrome
- **WHEN** a visitor views the header after scroll on a light page surface, or on an inner page with light chrome
- **THEN** the wordmark uses dark ink suitable for the light background
- **AND** the spark accent remains brand amber
- **AND** the mark remains recognizable at header size

#### Scenario: Mark stays simple and distinctive
- **WHEN** a visitor sees the logo mark alone in the header
- **THEN** the geometry uses a single clear aperture silhouette plus one amber spark accent
- **AND** it does not rely on multiple low-contrast concentric rings as the primary identity

### Requirement: Color tokens
The site SHALL apply a dark industrial canvas with amber brand accent using these semantic tokens (or equivalent CSS variables): canvas `#0A0E13`, surface `#121820`, line `#243041`, text `#F2F5F8`, text-muted `#8B97A8`, brand `#F0A500`, brand-hover `#FFB824`, on-brand `#0A0E13`, optional QC accent `#3ECF8E` used sparingly. Primary CTAs and spark emphasis MUST use brand amber. The site MUST NOT use purple/indigo gradient themes as the primary brand look.

#### Scenario: Hero and CTA use brand palette
- **WHEN** a visitor views the homepage hero and primary inquiry CTA
- **THEN** the atmosphere sits on the dark canvas family
- **AND** the primary CTA uses brand amber styling
- **AND** purple/indigo is not the dominant brand accent

### Requirement: Typography
The site SHALL use **Sora** for English brand/Latin display and numeric emphasis, and **Source Han Sans SC** (思源黑体) for Chinese headings and body. Default stacks Inter, Roboto, Arial, or pure system UI fonts MUST NOT be the primary typefaces when web fonts load successfully. Fallback stacks MAY include Source Han / Noto Sans SC after Sora.

#### Scenario: Brand name and Chinese headline fonts
- **WHEN** a visitor views the homepage with fonts loaded
- **THEN** the English brand name uses Sora
- **AND** Chinese headline/positioning copy uses Source Han Sans SC (or the declared Chinese primary)

### Requirement: Hero atmosphere composition
The homepage first viewport SHALL read as one cinematic composition: brand-first, **full-bleed atmosphere media (video preferred)** edge-to-edge, one positioning headline, one short supporting sentence, one CTA group, plus optional subtle media motion. Detached promo badges, floating stat chips, chat/trial sidebars, and team halo dumps MUST NOT appear in the hero. Additional homepage showcase stages below the fold MAY use large media panels without turning the first viewport into a dashboard.

#### Scenario: Single-composition hero
- **WHEN** a visitor loads the homepage on a desktop viewport
- **THEN** the first screen is dominated by one atmosphere media plane plus brand, positioning line, short support, and CTA
- **AND** no floating promo badges, chat/trial sidebars, or team resume wall overlays the hero

### Requirement: Copyright-safe imagery
Marketing imagery and video MUST be original, team-owned, or licensed for commercial use (including written authorization covering competitor-origin or third-party marketing footage). The site MUST NOT hotlink live third-party marketing CDNs or scrape assets from cn.smartmore.com or other third-party marketing sites for runtime delivery. Self-hosting a competitor-origin file is allowed only when written commercial authorization is recorded in the asset LICENSE notes under `public/`.

#### Scenario: No unauthorized third-party site asset reuse
- **WHEN** implementers source hero or section imagery or video
- **THEN** assets are original, team-owned, or commercially licensed/authorized in writing
- **AND** runtime delivery does not hotlink or scrape live competitor marketing hosts
- **AND** if a competitor-origin file is self-hosted, LICENSE notes document the written authorization

### Requirement: Production-quality platform illustration
Marketing showcase illustrations that depict the industrial AI agent system (感知 / 判断 / 产线协同) MUST be original compositions that use the site brand tokens (light surfaces, dark ink, amber accent) and MUST achieve production visual density comparable to peer industrial AI product surfaces. Wireframe-only treatments (empty rounded cards, generic circles, unlabeled placeholder bars as the primary content) MUST NOT be used for those showcase panels. Third-party marketing assets MUST still follow the existing copyright-safe imagery rule: original, team-owned, or commercially licensed/authorized — no scraping or hotlinking competitor marketing hosts.

#### Scenario: System illustration matches brand and density
- **WHEN** a visitor views the homepage or 智能体 system companion visual
- **THEN** the illustration uses light surface / dark ink / amber accent brand tokens
- **AND** the illustration reads as a finished product surface rather than a wireframe sketch
- **AND** runtime delivery does not depend on scraped competitor marketing assets
