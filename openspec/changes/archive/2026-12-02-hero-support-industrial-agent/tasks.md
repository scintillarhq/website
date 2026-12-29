## 1. Copy rename

- [x] 1.1 In `apps/web/src/content/zh.ts`, replace every product-name token `工业质检智能体` with `工业智能体` (including `home.support`, `home.systemCta`, `home.systemHeadline`, `home.capabilityLead`, `home.ctaBandTitle`, `products.platformName`, `products.platformLead`, `products.scene.lead`, `about.lead`) and verify `rg "工业质检智能体" apps/web/src/content/zh.ts` returns no matches
- [x] 1.2 Update any remaining `apps/web` UI strings that still name the product 工业质检智能体 (e.g. `PlatformVisual.astro` aria-label) and verify `rg "工业质检智能体" apps/web` returns no matches

## 2. Spot-check

- [x] 2.1 Spot-check `/` hero: support line and ghost CTA show 工业智能体; system stage headline shows 工业智能体
- [x] 2.2 Spot-check `/products`: primary product title is 工业智能体; scene 手机中框外观缺陷检测 remains; no primary title 工业质检智能体
