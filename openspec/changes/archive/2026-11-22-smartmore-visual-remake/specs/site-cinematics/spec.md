## Purpose

Defines cinematic media and motion behavior for the Scintillar marketing site remake modeled on SmartMore-class industrial homepages: hero video, scroll entrances, and performance/accessibility fallbacks.

## ADDED Requirements

### Requirement: Full-bleed hero video
The homepage hero SHALL use a full-bleed background video that covers the first viewport edge-to-edge, plays muted and looped when autoplay is allowed, and provides a static poster image for first paint and fallback. Brand wordmark and positioning copy MUST remain legible over the moving video via overlay treatment.

#### Scenario: Hero video plays with poster fallback
- **WHEN** a visitor loads the homepage on a desktop browser that allows muted autoplay
- **THEN** a full-bleed background video covers the first viewport
- **AND** a poster image is available before/without video playback
- **AND** brand name and positioning line remain readable over the media

### Requirement: Multi-section motion language
The homepage and primary showcase sections SHALL include at least three distinct motion treatments among: hero media motion, scroll-triggered section entrance (fade/slide), sticky/transparent header state change, CTA hover, and subtle parallax or ken-burns on atmosphere media. Motions MUST feel industrial/cinematic and MUST NOT depend on chat widgets or lead sidebars.

#### Scenario: Scroll reveals animated sections
- **WHEN** a visitor scrolls from the hero into the next major homepage showcase section
- **THEN** that section exhibits an entrance motion
- **AND** no chat popup or trial sidebar is required for the motion system

### Requirement: Reduced motion and performance
When `prefers-reduced-motion: reduce` is set, non-essential animations and autoplay video MUST be suppressed or replaced with the poster/static imagery. Hero video SHOULD defer loading on small viewports or when reduced motion is preferred. Motion libraries, if used, MUST load only on pages that need them (no global SPA motion runtime on every route).

#### Scenario: Reduced motion disables autoplay spectacle
- **WHEN** the user agent indicates prefers-reduced-motion
- **THEN** hero video does not autoplay as a spectacle
- **AND** essential content remains visible with static poster/imagery

### Requirement: Copyright-safe cinematic media
Hero video, posters, and showcase visuals MUST be original or commercially licensed. The site MUST NOT hotlink or republish media from cn.smartmore.com or other competitor marketing sites.

#### Scenario: Media provenance is compliant
- **WHEN** implementers add hero or section video/imagery
- **THEN** assets are original or licensed for commercial use
- **AND** competitor site files are not copied into the repo
