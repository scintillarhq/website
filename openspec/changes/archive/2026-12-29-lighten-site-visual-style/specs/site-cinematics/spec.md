## MODIFIED Requirements

### Requirement: Full-bleed hero video
The homepage hero SHALL use a full-bleed background video that covers the first viewport edge-to-edge, plays muted and looped when autoplay is allowed, and provides a static poster image for first paint and fallback. Brand wordmark and positioning copy MUST remain legible over the moving video via overlay treatment. Overlay/scrim treatment MUST preserve media brightness — the video/poster MUST remain visibly bright and industrial rather than crushed under a near-opaque dark veil — while still keeping white/light hero type readable. Optional luminous edge accents MAY reinforce industrial presence; they MUST NOT replace the Scintillar amber brand accent as the primary CTA color.

#### Scenario: Hero video plays with poster fallback
- **WHEN** a visitor loads the homepage on a desktop browser that allows muted autoplay
- **THEN** a full-bleed background video covers the first viewport
- **AND** a poster image is available before/without video playback
- **AND** brand name and positioning line remain readable over the media

#### Scenario: Hero media stays bright enough
- **WHEN** a visitor views the homepage hero with video or poster visible
- **THEN** the media plane remains visibly bright (not a near-black crushed field)
- **AND** brand and positioning copy remain legible without relying on an opaque dark wash
