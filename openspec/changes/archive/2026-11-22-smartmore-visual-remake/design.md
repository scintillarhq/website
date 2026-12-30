## Context

See `proposal.md`. Existing app: `apps/web` (Astro 5 + Tailwind). Current UI is a sparse brand landing; user requires SmartMore-class cinematic remake (hero video + dense showcases + motion). Content/claim rules from archived `company-website` remain authoritative for copy. Do not scrape SmartMore media.

## Goals / Non-Goals

**Goals:**

- Make homepage visually read as an industrial AI flagship site (video hero, multi-stage showcases, scroll motion).
- Keep Astro static performance: poster-first, deferred video, scoped motion islands.
- Preserve Scintillar IA (四页) and claim constraints.

**Non-Goals:**

- Cloning SmartMore product SKUs, chat, 400 hotline, WeCom QR, multi-language switcher UX.
- Full WebGL product configurator.
- Replacing Astro with Next/SPA.

## Decisions

### D1 — Visual remake in place on `apps/web`

- Rebuild layouts/components rather than a second app.
- Reference SmartMore for **composition & motion**, not pixel-identical CSS or stolen assets.

### D2 — Hero media pipeline

- Provide `public/videos/hero.{mp4,webm}` + `public/images/hero-poster.jpg` (licensed stock industrial robotics/QC footage or original).
- `<video autoplay muted loop playsinline poster=…>` under a dark gradient scrim; pause/hide when `prefers-reduced-motion`.
- On small screens: poster-first; optional tap-to-play or no autoplay.

### D3 — Motion stack

- CSS for header scroll state, CTA hover, ken-burns fallback.
- Lightweight scroll entrance via Intersection Observer island (vanilla or tiny lib) loaded only on homepage/product/tech as needed.
- Avoid global Framer Motion on every route.

### D4 — Homepage structure (SmartMore rhythm)

```
Hero (video) → Product system showcase → Capability/atmosphere stage → CTA band
```

Product system uses Scintillar platform narrative (外观缺陷 AI 检测平台) with large isometric/illustrated panel (original SVG/Lottie/static 3D render)—not SmartMore SKU grid.

### D5 — Media licensing

- Document sources in `public/videos/LICENSE.md` and `public/images/LICENSE.md`.
- Prefer Pexels/Coverr/etc. commercial-safe industrial clips; never download from smartmore.com.

## Risks / Trade-offs

- [Stock video feels generic] → Mitigation: strong scrim + Scintillar brand type; swap to proprietary footage later.
- [Video hurts LCP] → Mitigation: poster LCP, `preload="none"`/`metadata`, defer video mount after idle.
- [“复刻” expectation vs no competitor assets] → Mitigation: match density/motion, not identical frames.
- [Reduced-motion users] → Mitigation: hard disable autoplay spectacle.

## Migration Plan

1. Add media + cinematics utilities.
2. Redesign homepage stages.
3. Upgrade products/tech visual layouts + motion.
4. Verify build, lighthouse-ish checks, reduced-motion.
5. Keep mailto CTA; no widget chrome.

## Open Questions

- Exact licensed clip URL selection can be chosen at implement time if commercially safe.
- Whether product showcase uses SVG illustration vs still image — implementer picks based on available assets.
