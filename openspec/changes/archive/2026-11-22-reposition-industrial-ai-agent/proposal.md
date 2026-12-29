## Why

Scintillar’s public identity is still framed as machine-vision industrial QC with the locked value line「让工业质检定制，不再高成本、高门槛。」. Leadership has decided the company and website should assert a higher category: a globally leading industrial AI agent company, with industrial QC upgraded into the first agent product—not a parallel side story. The site must stop selling a QC tooling narrative that undercuts that identity.

## What Changes

- **BREAKING (copy / requirements)**: Replace locked company positioning with the assertive identity line「全球领先的工业 AI 智能体公司」on the homepage hero and as the canonical company positioning string.
- **BREAKING (copy / requirements)**: Retire「让工业质检定制，不再高成本、高门槛。」from hero, capability headlines, product leads, tech leads, about copy, theme/meta defaults, brief, and `openspec/config.yaml` hard rules.
- Hard-upgrade the named product from **外观缺陷 AI 检测平台** to **工业质检智能体**; keep **手机中框外观缺陷检测** as the first scene under that product (qualitative advantages only; no sales metrics on site).
- Hero supporting sentence becomes a **capability** anchor (感知 / 判断 / 产线协同), not a QC-cost value line and not a scene name dump.
- Rename primary nav labels **产品服务 → 智能体** and **核心技术 → 核心能力**; keep routes `/products` and `/tech` (no URL migration in this change).
- Rewrite homepage stages, product page, tech/capability page, and about lead so industrial QC reads as nested under industrial AI agents.
- Update canonical brief (`openspec/context/company-website-brief.md`) and project agent context (`openspec/config.yaml`) so “全球领先” is recorded as a **user-approved strategic public claim** (not third-party ranking/certification), without fabricating customers, metrics, or awards to justify it.
- Trust still comes from existing approved team/Huawei/YOLO claims; do not invent new proof for “全球领先”.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `company-site`: Homepage identity, nav labels, product naming, capability framing, about lead, and content boundaries shift from industrial-QC positioning to industrial AI agent positioning with QC as the upgraded first product/scene.

## Impact

- Content source of truth: `apps/web/src/content/zh.ts` (and any page that interpolates those strings).
- Pages: `apps/web/src/pages/index.astro`, `products/`, `tech/`, `about/` (copy and section headlines; layout patterns largely reused).
- Specs: delta on `openspec/specs/company-site`; `brand-system` / `site-cinematics` composition rules stay (generic “positioning headline” still applies).
- Context: `openspec/context/company-website-brief.md`, `openspec/config.yaml` positioning hard rule.
- Out of scope: new visual design system, English locale, WeCom QR, fabricated social proof, route renames, new product IA beyond the hard rename + scene nesting, implementing unrelated active changes (e.g. `add-root-gitignore`).
