## ADDED Requirements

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
