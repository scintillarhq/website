# standalone-inquiry-release Specification

## Purpose

Keep website inquiries available to authorized staff without external delivery dependencies or accidental transmission of customer details.

## Requirements

### Requirement: Independent intake
The service SHALL store valid requests exactly once per request ID and return a reference without creating outgoing notifications. The same checks on consent, source, access and assignment MUST remain in force.

#### Scenario: A customer resubmits
- **WHEN** the same valid request arrives twice
- **THEN** one record with the same reference is available to authorized staff and no message is queued

### Requirement: Disabled delivery
The release SHALL ignore prior webhook configuration, preserve existing data and avoid offering a retry when no notification channel is enabled. Privacy information MUST describe the current workflow.

#### Scenario: Upgrade with old delivery data
- **WHEN** a database has prior delivery rows or the host retains old settings
- **THEN** no external request is attempted and staff can read and follow up without triggering delivery

#### Scenario: Visitors review privacy
- **WHEN** visitors open either bundle
- **THEN** neither advertises external forms or third-party notifications
