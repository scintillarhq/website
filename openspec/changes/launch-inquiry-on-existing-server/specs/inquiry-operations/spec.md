## Purpose

Define the conditions under which Scintillar can release inquiry management on its existing server with a verifiable budget, protected customer records and a reversible public cutover.

## ADDED Requirements

### Requirement: Verified incremental procurement
The release owner SHALL reconcile the actual server product, region, expiry dates, included traffic, capacity, backup destination and domain coverage against the next twelve months. Costs MUST separate prepaid items, incremental purchases, renewals and metered exposure. Unapproved purchases MUST NOT proceed.

#### Scenario: Existing resources cover the release
- **WHEN** measured headroom, access, traffic and an independent backup destination are adequate
- **THEN** release planning records zero additional fixed purchases and documents the usage assumptions and renewal dates

#### Scenario: A cost or entitlement is unknown
- **WHEN** the actual product differs, a quota may be exceeded, a renewal falls due or no backup target exists
- **THEN** the operator records the expected delta using the applicable order and obtains approval for any required spending before use
- **AND** an unverified entitlement cannot be reported as a guaranteed zero-cost year

### Requirement: Isolated and reversible deployment
Operations SHALL accept only an identified tested release with separate rollback artifacts, protected service configuration, independently managed state and verified media. Public clients MUST NOT access private data files, credentials, internal checks or backend ports. Administration MUST require both an approved access route and an authorized session for records.

#### Scenario: Preflight before public cutover
- **WHEN** a candidate is installed in a restricted environment
- **THEN** a service restart preserves test inquiries and the previous release remains recoverable
- **AND** denial checks for management paths, data files and unintended hostnames succeed without exposing secrets or customer information

#### Scenario: A mandatory check fails
- **WHEN** the version manifest, capacity test, credential rotation status, backup, protected access or recovery validation fails
- **THEN** public activation is withheld and the identified defect is returned to the responsible owner

### Requirement: Authorized end-to-end validation
The release SHALL demonstrate on a restricted test dataset that storage and staff follow-up work independently of outbound notifications. Evidence MUST be redacted.

#### Scenario: Intake with no external provider
- **WHEN** an operator submits the same synthetic inquiry twice with notifications unconfigured, assigns it, follows up and revokes the test member
- **THEN** there is one stored inquiry with a stable reference, authorized staff see its history, revoked sessions lose access and no external message is sent

#### Scenario: First launch with no historical records
- **WHEN** the operator prepares the production store for first use with no historical inquiries
- **THEN** the production store is isolated from rehearsal records, users and delivery events, the public form submits on site and the fallback uses the company mailbox
- **AND** neither release relies on Feishu, and no historical import, provider authorization or external test message is required

### Requirement: Media deployment and continuity
The release SHALL seed the eleven approved media files only when required, keep managed assets outside replaceable builds and enforce separate access to public content and private media operations. Restarts, backups and application rollback MUST preserve managed versions and inquiry history. The operator SHALL review disk and transfer impact before accepting a larger video.

#### Scenario: Validating the restricted media deployment
- **WHEN** an administrator uploads, previews, publishes and reverts an image and paired video with poster in a restricted rehearsal
- **THEN** fresh loads show the expected versions at all shared locations, partial video requests return the requested range and reduced-motion fallback works
- **AND** unprivileged access to drafts, versions and upload endpoints is denied

#### Scenario: Deploying or recovering with existing replacements
- **WHEN** the application is redeployed or restored with previously managed media
- **THEN** current replacements survive, file digests match the active and retained manifests and missing data blocks activation
- **AND** the previous media version can be restored without rewinding customer records

### Requirement: Domain readiness and public acceptance
Public release SHALL require verified ICP clearance, required footer links, approved privacy notice, valid TLS and successful renewal rehearsal for the actual www hostname. IP preview MUST NOT substitute for domain verification or expose production inquiry endpoints.

#### Scenario: Only the preview works
- **WHEN** the preview succeeds but the domain is blocked, clearance is absent or renewal is unverified
- **THEN** the site remains in its restricted state and no public completion is reported

#### Scenario: Approved domain enters service
- **WHEN** readiness and a cutover window are approved
- **THEN** HTTP upgrades to the correct HTTPS hostname and the four routes, unknown route, desktop and mobile navigation, poster, video range response, inquiry receipt, staff workflow and email fallback pass external checks
- **AND** the service opening date, follow-up filing responsibility and observed monitoring status are recorded

### Requirement: Operational recovery without loss of accepted work
Operations SHALL keep an independent encrypted backup no older than 24 hours, verify an isolated restoration within a two-hour rehearsal target and preserve post-cutover writes during application rollback. Failed backups, service errors, resource limits and pending notifications MUST be observable by the assigned operator.

#### Scenario: Intake or authorization regresses after cutover
- **WHEN** write failures, unauthorized exposure or inconsistent counts are observed
- **THEN** affected access closes, new records and pending work are preserved, and an approved prior entry path or restricted state is restored
- **AND** operators reconcile accepted on-site inquiries across the cutover window and reapply deletion decisions before reopening

#### Scenario: Only the notification provider is unavailable
- **WHEN** valid inquiries remain safely stored and only delivery fails
- **THEN** intake remains available, staff can see the backlog and recovery does not create duplicate inquiries
