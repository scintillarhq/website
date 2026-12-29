## Context

See `proposal.md` for motivation. Repo is greenfield for the marketing app (no production site code yet). Canonical facts live in `openspec/context/company-website-brief.md` and `team-background.md`; team portraits in `openspec/context/assets/team/`. Exploration superseded the brief’s single-page default with a four-page IA and unlocked YOLO26「原作者」copy for this change. Specs: `company-site`, `brand-system`.

## Goals / Non-Goals

**Goals:**

- Ship a static multi-page Chinese marketing site matching locked IA and brand tokens.
- Encode claim/content guardrails in structured content (easy to audit), not scattered magic strings only.
- Keep conversion to mailto; zero backend for this change.
- Reserve i18n structure without English marketing copy.

**Non-Goals:**

- CMS, auth, lead forms, chat widgets, WeCom QR, analytics productization.
- Cloning SmartMore product matrix, assets, or purple/cyan system.
- Publishing mid-frame quantitative metrics or YOLO27 claims.
- Full CIP / print brand kit beyond web logo SVG + tokens.

## Decisions

### D1 — App stack: Astro + Tailwind (+ React islands only where needed) **(locked)**

- **Choice:** Astro static site with TypeScript content modules and Tailwind; place the app under a clear root such as `apps/web` or `web/`. Use **React islands** (`client:*`) only for motion / interactive flourishes—not for whole-page SPA shells. Prefer CSS and Astro components for chrome and copy.
- **Why:** Marketing multi-page with heavy visuals needs minimal default JS for LCP/INP; Astro ships HTML first. User locked this over Vite+React for performance-first “炫酷” atmosphere.
- **Alternatives considered:** Vite + React (simpler one-stack DX, easier to over-ship JS); Next.js static export (heavier than needed for mailto marketing).

### D2 — Routing: Astro file-based multi-page URLs

- **Choice:** Astro pages for `/`, `/products`, `/tech`, `/about` (Chinese labels in UI; English path segments OK for stability). Output static HTML per route (`output: 'static'`).
- **Why:** User locked SmartMore-like multi-page IA, not single-page anchors; Astro maps 1:1 to that IA.
- **Alternatives:** Hash anchors only (rejected); client-side React Router SPA (rejected for this change).

### D3 — Content module

- **Choice:** Centralize Chinese copy and claim strings in a typed content module (e.g. `content/zh.ts`) with comments pointing to context sources; mid-frame metrics omitted by design.
- **Why:** Specs forbid fabrication; one file is easier to review against brief.
- **Alternatives:** MDX pages (fine later); CMS (out of scope).

### D4 — Brand implementation

- **Choice:** SVG logo (aperture + spark) + CSS variables for tokens in `brand-system` spec; load Sora + Source Han Sans SC via self-host or font CDN.
- **Why:** Locked in exploration; amber differentiates from SmartMore purple/cyan.
- **Alternatives:** Bitmap logo only (rejected); cold laser-blue accent (available if brand later pivots).

### D5 — Imagery pipeline

- **Choice:** Hero uses licensed industrial stock or original illustration placeholders checked into the repo under an `assets/` path with license note; never scrape competitor sites.
- **Why:** User asked to reuse SmartMore visuals; that is copyright-unsafe and rejected in specs.
- **Alternatives:** Wait for proprietary shoots (swap assets later without IA change).

### D6 — Motion

- **Choice:** 2–3 restrained motions (e.g. hero fade/ken-burns subtle, nav scroll state, CTA hover) — presence, not noise. Implement with CSS first; if a library is needed, load it inside a small React/vanilla island on the pages that use it (no global motion runtime on every route).
- **Why:** Matches brand-attraction goal without SmartMore chat/widget clutter; keeps Astro’s performance win.

### D7 — Deploy target

- **Choice:** Static `dist/` suitable for common static hosting / CDN in front of `www.scintillar.cn` (exact host config deferred).
- **Why:** No server features in this change.

## Risks / Trade-offs

- [YOLO「原作者」 vs multi-author arXiv list] → Mitigation: keep claim localized to team bio; optional footnote/link to paper; business accepts residual dispute risk.
- [No proprietary hero photography] → Mitigation: licensed stock + abstract platform diagram; swap later.
- [Brief still says single-page / 共同作者 in places] → Mitigation: this change’s specs supersede for implementation; update context brief in a follow-up doc task if desired.
- [React island creep reintroduces SPA weight] → Mitigation: default to Astro components; justify each `client:*` directive in review.
- [Font CDN availability in CN] → Mitigation: prefer self-hosted Source Han / Sora subsets if CDN is unreliable.

## Migration Plan

1. Scaffold Astro app (static) + brand tokens.
2. Implement four Astro page routes + shared chrome.
3. Fill content from context files under claim rules.
4. Add logo SVG + compliant imagery.
5. Production build; deploy static assets to hosting for scintillar.cn.
6. Rollback = redeploy previous static bundle (none on first launch → take site offline / prior placeholder).

## Open Questions

- Exact static host (OSS + CDN vs other) — does not change specs or page IA.
- Whether about page repeats a shortened team strip — default **no** (team lives on 核心技术) unless copy feels too thin at implement time.
