## Why

The homepage ends with a redundant CTA band（「一起把工业智能体落到产线」+ 发邮件咨询）. User feedback: remove it. Hero and footer already provide email conversion.

## What Changes

- Remove the homepage bottom CTA band section from `index.astro`.
- Remove unused `home.ctaBandTitle` / `home.ctaBandLead` copy from `zh.ts` if nothing else references them.
- Keep hero email CTA and footer email contact.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `company-site`: Homepage MUST NOT include a trailing full-width CTA band below the showcase stages; email conversion remains via hero CTA and footer.

## Impact

- `apps/web/src/pages/index.astro`, `apps/web/src/content/zh.ts`
- Spec delta under `openspec/specs/company-site`
