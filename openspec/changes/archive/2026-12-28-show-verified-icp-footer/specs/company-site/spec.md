## ADDED Requirements

### Requirement: Website ICP footer default

The company website SHALL use 粤ICP备2026217751号-1 as the verified default when PUBLIC_ICP is unset. Each page SHALL display it once in the footer as a link to https://beian.miit.gov.cn/ without adding unapproved public security information.

#### Scenario: Normal website build

- **WHEN** the site is built with no ICP override and no approved police registration
- **THEN** every page in both consultation modes links the website ICP number to the official query service and omits the police registration link

#### Scenario: Explicit blank override

- **WHEN** PUBLIC_ICP is explicitly blank
- **THEN** previews may omit the link and a public release fails the existing validation
