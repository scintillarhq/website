## ADDED Requirements

### Requirement: Portable local reference transactions

Local verification SHALL apply the same guarded branch transaction on hosts with LF and CRLF line endings when Git supports the required reference checks. All checks and the removal must succeed or fail together.

#### Scenario: Eligible branch on either platform
- **WHEN** the cleaner applies a verified squash merge in an isolated repository
- **THEN** Git accepts the transaction on both platforms, the matching topic branch is removed and the current checkout and its edits are preserved

#### Scenario: A tracking branch reappears
- **WHEN** the remote tracking reference for a candidate reappears between the final inspection and the transaction
- **THEN** Git rejects the transaction and the local branch and its upstream configuration remain intact
