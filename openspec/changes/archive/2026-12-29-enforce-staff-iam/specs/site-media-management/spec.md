## ADDED Requirements

### Requirement: Online media authorization
Each media operation SHALL require the website staff session and an online IAM decision for the requested resource and applicable read, upload or publish action.

#### Scenario: Revoked during processing
- **WHEN** authorization expires or is revoked during upload
- **THEN** the service rejects persistence, removes temporary files and leaves the active version unchanged

#### Scenario: Separate media actions
- **WHEN** a principal with only inquiry or media read access attempts to upload, publish or revert an asset
- **THEN** the operation is denied without altering any published files
