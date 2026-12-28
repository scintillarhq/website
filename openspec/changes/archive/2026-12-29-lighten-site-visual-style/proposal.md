## Why

The site still reads as an all-dark industrial canvas (`#0A0E13` everywhere). Compared with [cn.smartmore.com](https://cn.smartmore.com/), that feels too heavy: SmartMore keeps a cinematic dark hero but runs a **light page chrome** (white body, pale partner bands, bright white UI relief, luminous accents). User feedback: overall style is still too dark — brighten toward that reference without cloning their cyan brand or conversion widgets.

## What Changes

- **BREAKING (visual):** Replace the all-dark brand canvas with a **light-dominant marketing palette**: white / near-white page background and light content surfaces as the default; keep a **dark cinematic hero** (video + brand-first copy) similar to SmartMore’s first stage.
- Retune semantic color tokens in `brand-system` so body text, borders, and surfaces work on light pages; amber brand CTA stays the primary accent (do **not** switch to SmartMore cyan/purple).
- Restyle header, footer, homepage below-fold stages, and 智能体 / 核心能力 / 关于我们 so they sit on light surfaces with dark ink — not dark panels with muted gray text.
- Soften hero media treatment: reduce crushing dark scrims so the authorized video reads brighter; keep legible white hero type and amber CTA.
- Preserve hard product rules: Chinese-only IA, email CTA, no chat/hotline/WeCom chrome, no SmartMore asset scraping, no fabricated metrics.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `brand-system`: Color tokens and logo/header contrast rules shift from all-dark canvas to light-dominant page + dark hero exception; amber brand accent retained.
- `company-site`: Page atmospheres (homepage stages, product/tech/about) MUST present light content sections comparable to SmartMore’s light/pale bands, not continuous dark canvas.
- `site-cinematics`: Hero video scrim / atmosphere rules MUST favor brighter media readability while keeping brand-first hero composition and reduced-motion behavior.

## Impact

- Primary code: `apps/web` tokens (`global.css` / Tailwind theme), `Header`/`Footer`, homepage and inner page section classes, SVG/illustrations that hard-code dark fills.
- Specs under `openspec/specs/{brand-system,company-site,site-cinematics}` updated via deltas.
- No content IA or claim changes; no backend; still mailto conversion.
