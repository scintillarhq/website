## Why

The shipped Astro site meets content IA but fails the user’s actual ask: a **visual remake of [cn.smartmore.com](https://cn.smartmore.com/)** with dense industrial atmosphere, hero video, and rich motion. The current sparse SVG landing does not feel like that reference.

## What Changes

- **BREAKING (visual):** Redesign `apps/web` homepage and key sections to mirror SmartMore’s **layout density, hero media, product-system showcase, and motion language**, while keeping Scintillar copy/claims.
- Add **full-bleed hero video** (autoplay muted loop + poster), parallax/ken-burns style presence, and scroll-triggered section entrances comparable to the reference.
- Rebuild homepage below-fold into multi-stage showcases (product system / capability / atmosphere) instead of a thin single hero + empty scroll.
- Enrich 产品服务 / 核心技术 with large visual panels and motion (not content walls of fake SmartMore SKUs).
- Keep existing hard product rules: no mid-frame metrics on site, no WeCom/chat/hotline chrome, email CTA, Chinese-only, copyright-safe media (no scraping SmartMore assets).
- Prefer performance: video poster + lazy sections; motion via CSS + small islands (Astro), not a heavy SPA rewrite.

## Capabilities

### New Capabilities

- `site-cinematics`: Hero video, section motion, scroll/entrance effects, reduced-motion fallbacks, media performance rules.

### Modified Capabilities

- `company-site`: Homepage and product/tech pages MUST present SmartMore-like visual density and multi-stage showcases while retaining Scintillar IA/content boundaries.
- `brand-system`: Atmosphere may use video + rich motion; still brand-first, amber system, copyright-safe imagery; hero composition expands beyond the previous “minimal five elements only” reading when additional animated media layers are present.

## Impact

- Primary code: `apps/web` (Astro + Tailwind + scoped motion islands).
- New media under `apps/web/public/` (licensed or original video/poster/illustrations).
- Specs under `openspec/specs/{company-site,brand-system}` updated via deltas; new `site-cinematics`.
- No backend; still mailto conversion.
