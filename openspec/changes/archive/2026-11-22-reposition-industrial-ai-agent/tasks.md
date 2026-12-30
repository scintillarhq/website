## 1. Context lock updates

- [x] 1.1 Update `openspec/context/company-website-brief.md` so 主营 / 定位句 / visitor goals reflect 工业 AI 智能体, lock「全球领先的工业 AI 智能体公司」as user-approved strategic public claim (not ranking/cert), and retire「让工业质检定制，不再高成本、高门槛。」— verify by reading the brief summary table and positioning section
- [x] 1.2 Update `openspec/config.yaml` hard rules to the new positioning and claim-handling note (remove the retired QC-cost lock)— verify `config.yaml` no longer contains the retired line and states the new positioning

## 2. Canonical Chinese copy

- [x] 2.1 Rewrite `apps/web/src/content/zh.ts` company + nav fields per design string map (`positioning`, `themeLine`, nav labels 智能体 / 核心能力)— verify exported strings match the design map
- [x] 2.2 Rewrite homepage copy in `zh.ts` (`home.*`): hero support/capability line, system/capability/CTA stages nest QC under agents; remove retired value-line echoes— verify no retired positioning substring remains in `home`
- [x] 2.3 Rewrite `products` / `tech` / `about` in `zh.ts`: product title **工业质检智能体**, mid-frame scene retained with qualitative advantages only, capability page thesis = agent delivery, about lead = industrial AI agent identity— verify product title, scene name, and about lead by reading the file

## 3. Page surfacing & leftovers

- [x] 3.1 Skim `apps/web/src/pages/**/*.astro` for hard-coded retired phrases or old product title; fix any leftovers while keeping layout patterns— verify `rg` (or equivalent) finds no「让工业质检定制，不再高成本、高门槛」or primary title「外观缺陷 AI 检测平台」under `apps/web/src`
- [x] 3.2 Confirm Header still renders nav from `zh.ts` so labels show 智能体 / 核心能力 without route changes— verify nav labels in Header source still map from `nav` and hrefs remain `/products` and `/tech`

## 4. Verification

- [x] 4.1 Run a Chinese page spot-check (dev server or build preview) of 首页 / 智能体 / 核心能力 / 关于我们— verify hero shows new positioning + capability support, product page names 工业质检智能体 + 手机中框 scene, no WeCom QR, no sales metrics, no fabricated ranking chrome for「全球领先」
- [x] 4.2 Repo-wide search for the retired positioning line in website content/context (exclude archives if desired)— verify zero hits in `apps/web`, `openspec/context`, and `openspec/config.yaml`
