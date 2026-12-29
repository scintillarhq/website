## Why

The primary nav item currently labeled「关于我们」should read「联系我们」— user feedback on the header link. The `/about` page is contact-oriented (company identity + email); the nav label should match.

## What Changes

- Rename nav label and page title from **关于我们** → **联系我们**.
- Keep route `/about` (path MAY remain unchanged).
- Update `company-site` nav and about-page naming requirements accordingly.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `company-site`: Primary nav fourth item and that page’s public title MUST be **联系我们** (not 关于我们); route MAY remain `/about`.

## Impact

- `apps/web/src/content/zh.ts` (`nav`, `about.title`)
- Spec delta under `openspec/specs/company-site`
