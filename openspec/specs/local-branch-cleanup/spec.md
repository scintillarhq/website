# local-branch-cleanup Specification

## Purpose

Keep a developer's local website clone free of finished pull request branches while preserving current work and unpublished commits.

## Requirements

### Requirement: Verified local branch removal
The cleaner SHALL remove an idle local branch only if its name, repository and exact tip match a merged GitHub pull request into master, the merge result is reachable from the refreshed origin/master and the remote branch is gone.

#### Scenario: Squash merge
- **WHEN** the GitHub merge result is on master but the original tip is not an ancestor after a squash merge
- **THEN** the matching idle branch can be removed without modifying master or any working files

#### Scenario: Unverified or changed work
- **WHEN** the branch still exists on the remote, a PR is unmerged, lookup fails, the source differs, or the local tip has changed
- **THEN** that local branch is retained

#### Scenario: Branch in use
- **WHEN** master or a branch checked out in any worktree is encountered
- **THEN** it is preserved and an eligible branch can be reconsidered after it is no longer in use

### Requirement: Opt-in local operation
The macOS cleaner SHALL run at user login and at five-minute intervals in the configured clone after installation and provide a preview that does not remove local branches.

#### Scenario: Preview
- **WHEN** the command runs without explicit application
- **THEN** it lists eligible branches and leaves local branches intact

#### Scenario: Periodic cleanup
- **WHEN** the installed user task runs again after an eligible branch has been deleted
- **THEN** the repeated run makes no further branch deletion and does not push to any remote

### Requirement: Portable local reference transactions

Local verification SHALL apply the same guarded branch transaction on hosts with LF and CRLF line endings when Git supports the required reference checks. All checks and the removal must succeed or fail together.

#### Scenario: Eligible branch on either platform
- **WHEN** the cleaner applies a verified squash merge in an isolated repository
- **THEN** Git accepts the transaction on both platforms, the matching topic branch is removed and the current checkout and its edits are preserved

#### Scenario: A tracking branch reappears
- **WHEN** the remote tracking reference for a candidate reappears between the final inspection and the transaction
- **THEN** Git rejects the transaction and the local branch and its upstream configuration remain intact
