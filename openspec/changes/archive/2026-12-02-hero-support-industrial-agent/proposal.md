## Why

Marketing copy still says **工业质检智能体** in the hero support line, secondary CTA, and product titles. User feedback: use **工业智能体** instead for those surfaces (and similar descriptive lines), so naming stays aligned with「工业 AI 智能体公司」positioning.

## What Changes

- Rename visible product/title and descriptive copy from **工业质检智能体** → **工业智能体** across homepage and 智能体 page (including Hero support, Hero/system CTA「了解工业智能体」, system headline, product page title, and related descriptive sentences in `zh.ts`).
- Keep scene name **手机中框外观缺陷检测** and qualitative QC framing in body copy where it describes inspection work (e.g. 外观质检、工业质检场景) — only the product/agent product-name token changes.
- Update `company-site` so the locked public product name is **工业智能体** (replacing 工业质检智能体).

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `company-site`: Hero support, CTAs, homepage system headline, and 智能体 product title MUST use **工业智能体**; MUST NOT present 工业质检智能体 as the primary product name.

## Impact

- Copy: `apps/web/src/content/zh.ts` (home/products/about strings containing 工业质检智能体); possibly `PlatformVisual.astro` `aria-label` if it names the product.
- Spec delta under `openspec/specs/company-site`.
- Brief/context docs are out of band for this change unless a follow-up sync is requested.
- No IA route, CTA behavior, or visual-system changes (`upgrade-platform-visual` stays separate).
