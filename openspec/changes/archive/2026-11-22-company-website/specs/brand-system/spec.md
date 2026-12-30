## Purpose

Defines Scintillar brand-visual rules for the marketing site: logo lockup, color tokens, typography, hero atmosphere, and copyright-safe imagery policy.

## ADDED Requirements

### Requirement: Logo lockup
The site SHALL use a brand lockup consisting of a geometric aperture/spark mark plus bilingual wordmark: English **Scintillar** as the primary Latin signal and Chinese **星提莱尔** as secondary. The mark MUST read as an optical aperture with a single spark accent, not a letter-monogram collage, chip icon, or mascot. On dark backgrounds the lockup MUST use light wordmark colors; the spark accent MUST use the brand amber token.

#### Scenario: Header shows correct lockup
- **WHEN** a visitor views the site header
- **THEN** the aperture/spark mark appears with Scintillar and 星提莱尔 wordmark elements
- **AND** the presentation remains legible on the dark header/hero treatment

### Requirement: Color tokens
The site SHALL apply a dark industrial canvas with amber brand accent using these semantic tokens (or equivalent CSS variables): canvas `#0A0E13`, surface `#121820`, line `#243041`, text `#F2F5F8`, text-muted `#8B97A8`, brand `#F0A500`, brand-hover `#FFB824`, on-brand `#0A0E13`, optional QC accent `#3ECF8E` used sparingly. Primary CTAs and spark emphasis MUST use brand amber. The site MUST NOT use purple/indigo gradient themes as the primary brand look.

#### Scenario: Hero and CTA use brand palette
- **WHEN** a visitor views the homepage hero and primary email CTA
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
The homepage first viewport SHALL read as one composition: brand-first, full-bleed industrial atmosphere visual (edge-to-edge), one positioning headline, one short supporting sentence, one CTA group. The hero MUST NOT place detached promo badges, floating stat chips, or carded media insets as the primary hero treatment. Team credentials MUST NOT occupy the hero as a halo dump.

#### Scenario: Single-composition hero
- **WHEN** a visitor loads the homepage on a desktop viewport
- **THEN** the first screen is dominated by one atmosphere visual plane plus brand, positioning line, short support, and CTA
- **AND** no floating promo badges or team resume wall overlays the hero

### Requirement: Copyright-safe imagery
Marketing imagery MUST be original, team-owned, or licensed for commercial use. The site MUST NOT hotlink, scrape, or republish assets from cn.smartmore.com or other third-party marketing sites. Placeholder licensed stock or original illustrations are acceptable until proprietary photography is supplied.

#### Scenario: No third-party site asset reuse
- **WHEN** implementers source hero or section imagery
- **THEN** assets are original or commercially licensed
- **AND** files are not copied from SmartMore or similar competitor websites
