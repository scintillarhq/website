## 1. Rebuild platform visual

- [x] 1.1 Replace `apps/web/src/components/PlatformVisual.astro` wireframe SVG with the product-console pipeline composition (感知 viewport + 判断 surface + 产线协同 handoff, amber connectors) using light brand tokens, and verify the SVG renders inside the existing `aspect-[720/520]` frame without layout overflow
- [x] 1.2 Ensure visible labels cover 感知 / 判断 / 产线协同, `aria-label` stays Chinese and accurate, and no invented metrics / customer / % / ms strings appear in SVG text — verify by inspecting the component source and rendered accessible name

## 2. Motion and reuse

- [x] 2.1 Add restrained connector pulse (CSS or SVG) gated by `prefers-reduced-motion: reduce`, and verify pulse runs by default but stops under reduced-motion while the three layers remain readable
- [x] 2.2 Confirm homepage system stage and `/products` overview both still mount `PlatformVisual` and show the upgraded composition (no orphaned old wireframe paths)

## 3. Visual QA

- [x] 3.1 Spot-check desktop (~1440) and mobile (~390) on `/` and `/products`: composition fills the media panel, contrast is legible on light surfaces, and it no longer reads as three empty wireframe cards
- [x] 3.2 Confirm no competitor asset hotlinks were introduced (component remains original SVG/CSS only unless a licensed file with LICENSE notes is explicitly added)
