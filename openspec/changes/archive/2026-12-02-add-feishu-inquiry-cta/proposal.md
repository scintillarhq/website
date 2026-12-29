## Why

Primary CTAs currently open `mailto:`, which drops conversion when visitors have no mail client and leaves no durable inquiry record or instant owner alert. The team wants leave-a-message conversion that stores leads in Feishu and notifies immediately, using the lowest-cost Feishu-native path (no self-hosted DB, no paid form-webhook SaaS).

## What Changes

- Replace primary brand CTAs (homepage hero, 联系我们 page, 智能体 page CTAs) from mailto-first to **给我们留言** / equivalent labels that open a **Feishu Base form share URL** (new tab).
- Configure the form URL via `PUBLIC_FEISHU_CONTACT_FORM_URL` (env); if unset, fall back to mailto so local/dev builds stay usable.
- Keep footer and 联系我们 page email (`sales@scintillar.cn`) as a secondary contact path.
- Document the one-time Feishu Base setup (fields, public share, submit notification) in design — Feishu workspace config is operator-owned, not code.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `company-site`: Primary conversion changes from email-only mailto to Feishu inquiry form as primary CTA, with email retained as secondary; homepage/about/products CTA behavior and copy update accordingly.

## Impact

- `apps/web/src/components/CtaButton.astro`, `apps/web/src/content/zh.ts`, product page CTA labels
- New `apps/web/.env.example` (and optional local `.env`) for the Feishu form URL
- Spec delta: `company-site` contact / homepage CTA requirements
- No new npm dependencies; site remains Astro static; no server/DB
