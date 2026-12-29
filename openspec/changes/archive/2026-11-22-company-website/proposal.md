## Why

Scintillar needs a public Chinese company website that establishes brand presence in smart-manufacturing industrial QC. Exploration locked a SmartMore-inspired multi-page marketing site (atmosphere + homepage rhythm, not product-matrix clone) with a named product and restrained conversion (email only).

## What Changes

- Build a **multi-page Chinese marketing site** with nav: 首页 · 产品服务 · 核心技术 · 关于我们 (no 解决方案, no 加入我们, no WeCom/hotline widgets).
- Homepage: full-bleed industrial visual attraction; brand-first; positioning line; theme = 智能制造 · 工业质检; **no specific projects** on the home page.
- 产品服务: product **外观缺陷 AI 检测平台**; 手机中框 as first scene with **qualitative** advantages only (metrics stay in sales materials).
- 核心技术: capability points + team credibility (algorithm + production landing); team is not a hero halo dump.
- 关于我们: company identity + address + email CTA only.
- Brand system: aperture/spark logo concept, dark industrial palette with amber accent, Sora + Source Han Sans SC.
- YOLO public copy unlocked to **YOLO26 原作者** (YOLO27 not published this change). Note: public papers list multiple authors — business accepts stronger claim risk.
- **Supersedes** earlier brief default of single-page-only IA for this change; i18n hooks still reserved, no English copy.
- Imagery: **must not** reuse SmartMore (or other third-party site) assets; use licensed stock and/or original illustrations.

## Capabilities

### New Capabilities

- `company-site`: Multi-page site IA, page purposes, navigation, homepage content boundaries, product/tech/about content rules, CTA/contact, i18n hooks, claim constraints.
- `brand-system`: Logo lockup rules, color tokens, typography, hero/atmosphere visual rules, compliant imagery policy.

### Modified Capabilities

- (none — greenfield; no existing specs under `openspec/specs/`)

## Impact

- New Astro + Tailwind static marketing app (React islands only where needed) in this repo for `www.scintillar.cn`.
- Static/marketing content derived from `openspec/context/company-website-brief.md` and `team-background.md` (with YOLO claim upgraded per this change).
- Team portraits from `openspec/context/assets/team/`.
- No backend required for C1 (mailto); no lead forms, chat, or WeCom QR in this change.
- Legal/compliance: copyright-safe imagery; no fabricated customers/certifications; no 股东 wording.
