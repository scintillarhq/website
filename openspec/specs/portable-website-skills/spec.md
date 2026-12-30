# portable-website-skills Specification

## Purpose
Keep agent workflows reproducible across development systems.

## Requirements

### Requirement: Portable skill entry points
A checkout SHALL contain all 19 skill entries and provide repository-relative commands for setup and checks on Windows, Linux and macOS without global skill installations.
#### Scenario: A developer starts in a clean checkout
- **WHEN** Node, npm, Python and network access are available
- **THEN** the developer can bootstrap missing tools and check their launchers without Bash or a specific agent home

### Requirement: Portable scaffolding
The builders SHALL support a local project path and create templates without a prefilled dependency directory or mandatory Portal registration.
#### Scenario: Offline scaffolding
- **WHEN** a developer requests a frontend and backend with installation skipped
- **THEN** the project contains sources and configuration examples without generated credentials or changes to global Git settings
