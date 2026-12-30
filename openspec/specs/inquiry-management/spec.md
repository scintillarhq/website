# inquiry-management Specification

## Purpose

Preserve website inquiries for authorized staff, support accountable follow-up and keep customer details out of notification channels and public responses.

## Requirements

### Requirement: Durable and repeatable acceptance
The service SHALL accept a validated inquiry with original content, source, submission time, explicit privacy confirmation time and notice version. It MUST commit exactly one record per submission identity before acknowledging success. It MUST NOT queue an outgoing notification. Anonymous visitors MUST NOT read archived records.

#### Scenario: A visitor retries after losing a response
- **WHEN** concurrent or repeated requests present the same submission identity and contents
- **THEN** successful responses give the same reference for a single inquiry and no notification is queued
- **AND** reusing that identity for different contents produces a conflict without altering the original

#### Scenario: Invalid, abusive or uncommitted submission
- **WHEN** required data or current consent is missing, an origin is disallowed, a size or rate limit is exceeded, or durable storage fails
- **THEN** the service rejects the submission without a success reference, partial record or notification
- **AND** no response or operational log discloses contact details, message contents or credentials

### Requirement: Independent notification delivery
Intake and staff follow-up SHALL remain independent of external notifications. Under the [standalone release](../standalone-inquiry-release/spec.md), the admin interface MUST show that automatic notifications are disabled and MUST NOT offer retries.

#### Scenario: A previous delivery failed
- **WHEN** an authorized administrator opens an inquiry with a failed delivery from an earlier release
- **THEN** the inquiry remains available for follow-up and the historical delivery record is preserved
- **AND** a request to retry delivery is rejected without sending a message or creating another inquiry

### Requirement: Staff authentication and record-level access
The system SHALL require named accounts, a password and a second factor, throttle failed logins, reject cross-site changes and revoke sessions on expiry, logout or account suspension. Administrators MUST be able to manage assignments across records. Staff MUST only access assigned records, with masked contacts in lists. Sensitive reads, changes and denials MUST leave a restricted audit record without raw personal details.

#### Scenario: A member requests another owner's data
- **WHEN** an authenticated member changes a detail identifier, searches, requests counts or attempts to reassign an unowned record
- **THEN** the server reveals no unowned customer information or counts and applies no unauthorized change

#### Scenario: Authentication is missing or has expired
- **WHEN** a user presents only one factor, an expired or revoked session, or an invalid anti-forgery value on a protected write
- **THEN** the service denies access to the protected operation and exposes no record contents

### Requirement: Actionable inquiry history
Authorized staff SHALL be able to review pending, assigned and overdue work, paginate, search by company, filter by status, owner and source, view original details and record timestamped follow-ups, next contact times and outcomes. Status options MUST include pending, contacted, following up, archived and invalid. Reopening and assignment changes MUST be traceable without modifying the original message.

#### Scenario: Reassigning and following up
- **WHEN** an administrator assigns a new record and its owner schedules a follow-up, archives it and reopens it
- **THEN** filters, due indicators and chronological history reflect the authorized changes, including actor and time
- **AND** reassignment removes the previous owner's access immediately

#### Scenario: Simultaneous editing or unsafe content
- **WHEN** a stale update conflicts with a newer one or a submitted message contains markup
- **THEN** stale changes cannot overwrite newer work and message text never runs as active content

### Requirement: Reconciled historical intake
The system SHALL support read-only preview, full and incremental imports of authorized historical CSV exports. It MUST preserve available original timestamps, sources and content, distinguish unknown historic consent from new consent and suppress historic notifications.

#### Scenario: Replaying a partially imported file
- **WHEN** the operator imports a batch containing new rows, identical source IDs, changed contents, missing stable IDs or invalid values
- **THEN** new rows import once, identical rows are skipped, ambiguous rows are isolated, and the three counts reconcile to the input total
- **AND** preview writes nothing and repeated runs preserve staff updates without merging distinct inquiries from the same person

### Requirement: Recoverable and limited retention
Operators SHALL be able to create and verify consistent backups while intake continues, restore to an isolated location and enforce approved expiry or deletion across inquiry data, notes and pending work. Restores MUST NOT reactivate removed data, old sessions or external messaging automatically.

#### Scenario: Validating an isolated recovery
- **WHEN** a backup is restored after a deletion request or notification failure
- **THEN** integrity, recorded counts and relationships can be checked at the backup point, deletion decisions are reapplied before access and external sends remain disabled

#### Scenario: Retention expires
- **WHEN** an authorized erasure or scheduled expiry takes effect
- **THEN** the affected personal data is removed from active records and dependent copies, pending reminders stop and a minimal non-content audit event remains

### Requirement: IAM staff sessions and inquiry permissions
The management service SHALL use IAM authorization code with PKCE and MFA for named internal staff in the website platform tenant. Each business request MUST carry only one application HttpOnly session cookie and receive an online IAM authorization for its user, tenant, application, resource and actions. Credentials for machines or local users MUST NOT authorize a staff operation.

#### Scenario: Sign in and sign out
- **WHEN** staff complete a single-use state-bound callback and later log out with valid Origin and CSRF
- **THEN** only a new opaque session handle reaches the browser and logout revokes the upstream session and its local handle

#### Scenario: Mixed or unavailable authority
- **WHEN** a credential is duplicated or mixed, or the session, grant or IAM primary is unavailable, expired or invalid
- **THEN** access is denied without local fallback or revealing records

#### Scenario: Read, update and assignment are distinct
- **WHEN** an operator lists, views or updates inquiries
- **THEN** the service checks the required read or update actions and restricts non-assigners to owned records identified by IAM subject
- **AND** assignment or access across owners requires the assignment action

#### Scenario: Explicit public routes
- **WHEN** a visitor loads the public site or submits an anonymous inquiry
- **THEN** static and published content remain public and submission requires the existing origin, limits, consent and validation
- **AND** health remains loopback-only and unknown business routes cannot obtain implicit access
