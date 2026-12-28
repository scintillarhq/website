## MODIFIED Requirements

### Requirement: Logo lockup
The site SHALL use a brand lockup consisting of a geometric aperture/spark mark plus bilingual wordmark: English **Scintillar** as the primary Latin signal and Chinese **星提莱尔** as secondary. The mark MUST read as an optical aperture with a single spark accent, not a letter-monogram collage, chip icon, or mascot. On dark hero/media backgrounds the lockup MUST use light wordmark colors; on light page chrome (scrolled header, light sections, inner pages) the lockup MUST use dark wordmark colors that remain legible. The spark accent MUST use the brand amber token in both treatments.

#### Scenario: Header shows correct lockup
- **WHEN** a visitor views the site header over the dark cinematic hero
- **THEN** the aperture/spark mark appears with Scintillar and 星提莱尔 wordmark elements
- **AND** the presentation remains legible on the dark hero treatment

#### Scenario: Lockup adapts on light chrome
- **WHEN** a visitor views the header after scroll on a light page surface, or on an inner page with light chrome
- **THEN** the wordmark uses dark ink suitable for the light background
- **AND** the spark accent remains brand amber

### Requirement: Color tokens
The site SHALL apply a **light-dominant** marketing palette with a **dark cinematic hero exception**, using these semantic tokens (or equivalent CSS variables): canvas `#F7F8FA` (default page background), surface `#FFFFFF`, surface-muted `#EEF1F5`, line `#D7DEE8`, text `#1A2330`, text-muted `#5B6778`, hero-canvas `#0A0E13` (hero / full-bleed media only), hero-text `#F2F5F8`, brand `#F0A500`, brand-hover `#FFB824`, on-brand `#0A0E13`, optional QC accent `#3ECF8E` used sparingly. Primary CTAs and spark emphasis MUST use brand amber. Default body, navigation chrome after scroll, below-fold stages, and inner pages MUST sit on the light canvas/surface family with dark text — NOT the former all-site dark canvas `#0A0E13` / `#121820`. The site MUST NOT use purple/indigo gradient themes as the primary brand look, and MUST NOT adopt SmartMore cyan as the primary brand accent.

#### Scenario: Hero and CTA use brand palette
- **WHEN** a visitor views the homepage hero and primary email CTA
- **THEN** the hero atmosphere may sit on the dark hero-canvas family over media
- **AND** the primary CTA uses brand amber styling
- **AND** purple/indigo is not the dominant brand accent

#### Scenario: Page chrome is light-dominant
- **WHEN** a visitor views below-fold homepage stages or any primary inner page body
- **THEN** the dominant background is the light canvas/surface family
- **AND** body copy uses dark text tokens
- **AND** the page does not read as a continuous near-black industrial shell
