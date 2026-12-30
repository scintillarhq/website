## MODIFIED Requirements

### Requirement: Full-bleed hero video
The homepage SHALL open with a full-bleed industrial inspection still, legible brand positioning and inquiry actions. Visitors SHALL be able to move between scenes including an edge-to-edge, muted, looping industrial film with a matching poster. The opening scene MUST remain stable until the visitor selects another scene. The film MUST have a pause control when playing and a static fallback if playback is unavailable. Non-essential motion MUST respect reduced-motion preferences.

#### Scenario: Initial composition
- **WHEN** a visitor opens the homepage on desktop or mobile
- **THEN** an industrial subject, brand, positioning and actions appear without requiring video playback
- **AND** the film is deferred until selected

#### Scenario: Visitor chooses a scene
- **WHEN** a visitor uses previous or next by pointer or keyboard
- **THEN** the media and accessible scene position update together, wrapping at the ends
- **AND** the brand positioning and inquiry actions remain available

#### Scenario: Hero video plays with poster fallback
- **WHEN** the film scene is selected
- **THEN** its poster is available before playback and remains visible if playback fails or motion is reduced
- **AND** leaving the scene stops playback
