## Why

Nav item「核心能力」(`/tech`) should be labeled「关于我们」. After renaming `/about` to「联系我们」, this restores「关于我们」as the company/team page label.

## What Changes

- Rename nav label and `/tech` page title from **核心能力** → **关于我们**.
- Update homepage CTA that points to `/tech` from「查看核心能力」→「查看关于我们」.
- Keep route `/tech`. Homepage capability-section eyebrow MAY remain capability-themed (not required to say 关于我们).
- Update `company-site` nav and tech-page naming requirements.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `company-site`: Primary nav third item and that page’s public title MUST be **关于我们** (route MAY remain `/tech`); fourth item remains **联系我们**.

## Impact

- `apps/web/src/content/zh.ts`, `apps/web/src/pages/index.astro`
- Spec delta under `openspec/specs/company-site`
