## ADDED Requirements

### Requirement: Protected master changes
The repository SHALL require a pull request with an up-to-date branch and a successful website check from GitHub Actions before merging to master. No actor SHALL have a ruleset bypass.

#### Scenario: Direct changes are rejected
- **WHEN** a contributor or administrator tries to push directly, force push or delete master
- **THEN** the repository rules block the operation

#### Scenario: Checks are pending, failing or out of date
- **WHEN** a pull request lacks the required check, fails validation or falls behind master
- **THEN** the merge remains blocked until the current change passes on the latest base

#### Scenario: Author merges a verified change
- **WHEN** an authorized author merges a conflict-free, current pull request with passing checks
- **THEN** no additional reviewer approval is required and the resulting master commit triggers the verified release

### Requirement: Isolated pull request validation
Pull request validation SHALL exercise the merged tree through the same release and receiver checks used for master without accessing deployment credentials, uploading a release artifact or deploying.

#### Scenario: A pull request targets master
- **WHEN** a mergeable pull request is opened, updated or reopened against master, including a documentation-only change
- **THEN** the website check validates the merge result and reports its outcome without entering the restricted environment

#### Scenario: A pull request is closed without merging
- **WHEN** a pull request is closed and master does not change
- **THEN** no delivery is triggered
