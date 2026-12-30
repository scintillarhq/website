# site-media-management Specification

## Purpose

Give authorized staff control of existing public website photos, scene illustrations, homepage film and matching poster, while keeping drafts private and prior versions recoverable.

## Requirements

### Requirement: Authorized media library
Administrators SHALL be able to upload photos and films, inspect previews, dimensions, sizes, duration where applicable, publication status, license references, affected pages and previous versions. Existing positions MUST cover five scene images, four team portraits, one homepage film and its poster. Public visitors and inquiry-only members MUST NOT access drafts or manage media.

#### Scenario: Reviewing a shared scene before replacement
- **WHEN** an administrator selects a scene used on several pages
- **THEN** the library identifies every affected placement and shows the current and proposed visuals for desktop and mobile review before confirmation

#### Scenario: Checking draft privacy
- **WHEN** an unauthorized party attempts to list, preview, upload, publish or revert media
- **THEN** access is denied without disclosing drafts or modifying live resources

### Requirement: Bounded and verified uploads
Media intake MUST validate the actual content, codec where applicable, dimensions, size and capacity against the configured limits. Allowed image inputs SHALL be JPEG, PNG and WebP and the allowed video input SHALL be H.264 MP4. Uploads MUST NOT name arbitrary server paths, replace code or affect the public website before approval.

#### Scenario: Accepting a valid upload
- **WHEN** an administrator uploads a supported asset within limits
- **THEN** the library shows a private draft and the current website still serves the previous version

#### Scenario: Rejecting a bad or interrupted upload
- **WHEN** an upload is malformed, disguised, unsupported, oversized, interrupted or would breach reserved disk space
- **THEN** no public content changes, temporary work is cleaned up, the operator receives a reason and inquiry intake remains available

### Requirement: Versioned publication and reversal
Publication SHALL require administrator confirmation, documented authorization, an allowed position, a current expected version and a compatible preview. It MUST update all references to the selected position without requiring a code release, preserve unrelated content and record actor, time and changed versions. An authorized administrator MUST be able to revert to a retained approved version.

#### Scenario: Replacing a portrait or shared image
- **WHEN** an administrator confirms publication and a visitor loads an affected page afresh
- **THEN** every selected reference shows the new image, unrelated positions remain unchanged and the associated identity, color presentation and accessible text are preserved

#### Scenario: Replacing an industrial film
- **WHEN** a film is published with a matching authorized poster
- **THEN** both become active as one release, scene one remains the muted looping video with pause controls and reduced-motion visitors see the poster
- **AND** an incomplete pair, missing rights evidence or a stale edit is rejected without partial publication

#### Scenario: Reverting after a failed or unwanted change
- **WHEN** publication fails or an administrator chooses a previous approved version
- **THEN** a complete known-good set remains or becomes available on fresh loads, no inquiry is rolled back and the result can be audited

### Requirement: Persistent and recoverable media
Active content, retained versions, drafts and authorization history MUST survive application restarts and code redeployment. Restored records and media MUST be verified together before activation.

#### Scenario: Restarting after interrupted publication
- **WHEN** a process stops during publication and starts again
- **THEN** the visible media set and operator history reconcile to a complete version or publication is blocked pending recovery

#### Scenario: Verifying recovery
- **WHEN** a restored set lacks a referenced file or contains a mismatched asset
- **THEN** verification rejects activation and reports the affected position without disclosing unpublished content

### Requirement: Online media authorization

每项媒体业务 SHALL 使用 website 员工会话并在线核实具体资源的媒体读取、上传或发布权限。仅媒体员工可独立建立后台会话，销售分派与通知管理均不隐含媒体权限。

#### Scenario: Revoked during processing
- **WHEN** 上传处理期间权限过期或撤销
- **THEN** 拒绝持久化、清除临时文件且不改变活动版本

#### Scenario: Separate media actions
- **WHEN** 仅有销售权限或仅有媒体读取权限的员工尝试上传、发布或回退
- **THEN** 拒绝操作且不改已发布文件

#### Scenario: 仅媒体入口
- **WHEN** 仅持媒体读取权限的员工登录管理中心
- **THEN** 可访问获准的媒体列表，不能获取销售计数、客户记录、询盘详情或通知设置
