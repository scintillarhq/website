## ADDED Requirements

### Requirement: Customer sign-in through IAM

When an IAM origin is configured, every website page in both inquiry modes SHALL offer a separate 客户登录 link on desktop and in the mobile menu. The website MUST retain its four primary destinations and inquiry actions, and MUST NOT offer public registration, collect customer credentials or link customers to the staff console.

#### Scenario: A customer follows the link

- **WHEN** a visitor activates 客户登录 with a pointer or keyboard, including from a page with query parameters
- **THEN** the browser opens the configured IAM root path in the same tab without query parameters, fragments or referrer
- **AND** the link remains usable without JavaScript

#### Scenario: IAM is not configured

- **WHEN** the IAM origin is unset or blank
- **THEN** the existing site builds without a customer login link

#### Scenario: Invalid configuration

- **WHEN** the origin contains credentials, a non-root path, query, fragment or an unsupported scheme
- **THEN** the build fails without printing the configured value
- **AND** HTTP is allowed only for local loopback previews and public releases require a non-local HTTPS origin
