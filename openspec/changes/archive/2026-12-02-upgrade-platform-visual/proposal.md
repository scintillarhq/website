## Why

Homepage and 智能体 page still use `PlatformVisual` as a low-fidelity wireframe (three sparse cards: 感知层 / 判断 / 产线协同). Peer industrial AI sites (e.g. SmartMore cinematic QC scenes with HUD overlays; FactoryOS / VisionQ product-console showcases) present the same sense→decide→act story as **product surfaces**, not sketch diagrams. User feedback: that panel should look like a finished marketing visual.

## What Changes

- Replace the wireframe `PlatformVisual` with a **high-fidelity original product-console composition** that shows 感知 → 判断 → 产线协同 as connected agent-pipeline panels (camera/frame + decision surface + line handoff), matching peer industrial AI marketing density.
- Keep Scintillar light surfaces + amber accent; keep labels aligned with existing copy (`感知` / `判断` / `产线协同`); add subtle flow motion that respects reduced-motion.
- **Do not** scrape or hotlink competitor assets; **do not** invent metrics, customers, pass rates, or ROI numbers inside the visual.
- Reuse the upgraded component on both homepage system stage and 智能体 overview panel (existing call sites).

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `company-site`: Homepage / 智能体 system showcase visual MUST read as a production-quality industrial-agent pipeline surface (product-console style), not a low-fidelity wireframe diagram, while preserving the three-layer narrative and claim boundaries.
- `brand-system`: Platform/system illustration rules MUST require original, copyright-safe, brand-token-aligned product visuals; wireframe placeholder treatments are insufficient for marketing showcase panels.
- `site-cinematics`: System visual MAY include restrained data-flow / entrance motion; MUST honor reduced-motion.

## Impact

- Primary code: `apps/web/src/components/PlatformVisual.astro` (and any small wrapper styles on `index.astro` / `products/index.astro`).
- Specs under `openspec/specs/{company-site,brand-system,site-cinematics}` via deltas.
- No IA, copy, CTA, or backend changes; still email-only conversion; no new image CDN dependencies required if implemented as original SVG/CSS (or team-owned/licensed stills later).
