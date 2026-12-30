# restricted-deployment Specification

## Purpose

为官网主分支提供可复核的受限站点自动交付，隔离公开源码、授权素材与服务器状态，保证交付失败时可以继续使用上一个通过验收的版本。

## Requirements

### Requirement: Verified master release
The system SHALL deploy only the repository's current master push after build, type, application, browser and distribution checks succeed.

#### Scenario: Latest push succeeds
- **WHEN** the latest master commit passes validation
- **THEN** the restricted site reports the deployed commit and serves the validated pages and admin bundle

#### Scenario: Failed or superseded build
- **WHEN** a check fails, another branch is pushed or a stale run attempts delivery
- **THEN** the run cannot replace a newer deployment

### Requirement: Constrained delivery
The system SHALL restrict the SSH credential to a bounded release upload, pin the host identity and reject incompatible packages before switching.

#### Scenario: Untrusted input
- **WHEN** a command, invalid path, damaged file, unauthorized release mode or incompatible dependency set is supplied
- **THEN** delivery fails without running supplied commands or changing the active version

### Requirement: Recoverable isolation
The system SHALL leave public routing, server-owned media and persistent inquiry data outside the automatic release and roll back a failed activation.

#### Scenario: New release is unhealthy
- **WHEN** the readiness or restricted site smoke check fails after activation
- **THEN** the previous version is restored, rechecked and the delivery reports failure

#### Scenario: Release preserves isolation
- **WHEN** delivery succeeds
- **THEN** the public site remains unchanged, administrative routes remain isolated, and the media service still serves the original authorized video or its managed replacement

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

### Requirement: 仅接纳官网发现文件

受限交付 SHALL 要求站点的 llms.txt、openapi.json 和 .well-known/api-catalog 三个精确路径，不扩大隐藏路径或任意扩展名范围。接收器 SHALL 保留原有包校验、健康检查与回退约束。

#### Scenario: 缺少或伪造文件
- **WHEN** 发现文件缺失、摘要有误或包引入其他隐藏路径
- **THEN** 在切换前拒绝该包

#### Scenario: 兼容回退
- **WHEN** 新版在预览站的发现正文或媒体类型有误
- **THEN** 健康检查失败，可以回退到尚无发现文件的旧基线
