## Purpose

Defines cinematic media and motion behavior for the Scintillar marketing site remake modeled on SmartMore-class industrial homepages: hero video, scroll entrances, and performance/accessibility fallbacks.

## Requirements

### Requirement: Full-bleed hero video
The homepage SHALL open with the full-bleed industrial inspection film as scene 01, legible brand positioning and inquiry actions. Visitors SHALL be able to move between scenes including an edge-to-edge, muted, looping industrial film with a matching poster. The opening scene MUST remain stable until the visitor selects another scene. The film MUST have a pause control when playing and a static fallback if playback is unavailable. Non-essential motion MUST respect reduced-motion preferences.

#### Scenario: Hero media stays bright enough
- **WHEN** the film or its poster fills the viewport
- **THEN** the industrial subject remains clearly visible through the overlay and the overlaid brand and positioning remain legible

#### Scenario: Initial composition
- **WHEN** a visitor opens the homepage on desktop or mobile
- **THEN** an industrial subject, brand, positioning and actions appear without requiring video playback
- **AND** the matching poster appears first and the visible film starts playing muted on a loop when autoplay is permitted and reduced motion is off

#### Scenario: Visitor chooses a scene
- **WHEN** a visitor uses previous or next by pointer or keyboard
- **THEN** the film, optical inspection photograph and metal frame photograph appear in that order, with matching accessible labels and wraparound navigation
- **AND** the brand positioning and inquiry actions remain available

#### Scenario: Hero video plays with poster fallback
- **WHEN** the film scene is selected
- **THEN** its poster is available before playback and remains visible if playback fails or motion is reduced
- **AND** leaving the scene stops playback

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
Hero video, posters, and showcase visuals MUST be original, team-owned, or licensed for commercial use (including written authorization covering competitor-origin footage). The site MUST NOT hotlink live competitor marketing CDNs or scrape those hosts for runtime media delivery. Self-hosting authorized competitor-origin cinematic media is permitted when LICENSE notes under `public/` record the written authorization. Poster imagery MUST depict the same industrial QC scene family as the active hero video so first paint and reduced-motion fallback stay on-theme.

#### Scenario: Media provenance is compliant
- **WHEN** implementers add hero or section video/imagery
- **THEN** assets are original, team-owned, or commercially licensed/authorized in writing
- **AND** runtime delivery does not hotlink live competitor marketing hosts
- **AND** if competitor-origin media is self-hosted, LICENSE notes document the written authorization

#### Scenario: Poster matches hero theme
- **WHEN** a visitor sees the hero before video playback or with reduced motion
- **THEN** the poster depicts industrial machine-vision / QC atmosphere consistent with the hero video
- **AND** the poster is not an off-theme architectural stock frame unrelated to the video

### Requirement: System pipeline visual motion
The industrial agent pipeline system visual MAY include restrained motion (for example entrance reveal and subtle data-flow pulse along layer connectors). Motion MUST feel industrial and secondary to readability. When `prefers-reduced-motion: reduce` is set, continuous decorative pulses MUST be suppressed; the static composition MUST remain fully understandable.

#### Scenario: Pipeline motion respects reduced motion
- **WHEN** a visitor views the system pipeline visual with prefers-reduced-motion enabled
- **THEN** continuous decorative flow pulses do not run
- **AND** the three layers 感知、判断、产线协同 remain visible and readable in the static composition

#### Scenario: Default motion stays restrained
- **WHEN** a visitor views the system pipeline visual without reduced-motion preference
- **THEN** any motion is limited to subtle connector flow and/or entrance treatment
- **AND** motion does not depend on chat widgets or lead sidebars
