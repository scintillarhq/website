## MODIFIED Requirements

### Requirement: Full-bleed hero video
The homepage SHALL open with the full-bleed industrial inspection film as scene 01, legible brand positioning and inquiry actions. Visitors SHALL be able to move between scenes including an edge-to-edge, muted, looping industrial film with a matching poster. The opening scene MUST remain stable until the visitor selects another scene. The film MUST have a pause control when playing and a static fallback if playback is unavailable. Non-essential motion MUST respect reduced-motion preferences.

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
