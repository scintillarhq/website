## ADDED Requirements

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
