## MODIFIED Requirements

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
