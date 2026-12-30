## Context

See `proposal.md` — Why. Current `apps/web` uses an all-dark token set (`--canvas: #0a0e13`, `--surface: #121820`) applied to body, sections, header, and illustrations. Reference [cn.smartmore.com](https://cn.smartmore.com/) observed for brightness rhythm: white page body, dark cinematic stages, pale partner-like bands, bright white UI relief — not continuous near-black chrome. Scintillar amber brand and copyright-safe media rules stay.

## Goals / Non-Goals

**Goals:**

- Retoken the site to light-dominant defaults with a dark hero exception.
- Restyle header/footer/pages so below-fold and inner routes feel bright and commercial.
- Soften hero scrim so authorized video reads brighter while type stays legible.

**Non-Goals:**

- Cloning SmartMore cyan/purple accents, chat widgets, 400 hotline, or WeCom QR.
- Changing IA, copy claims, or media licensing policy.
- Introducing a dark/light user toggle or system `prefers-color-scheme` theme switcher in this change.

## Decisions

### D1 — Light default tokens + hero exception (recommended)

Retarget semantic CSS variables:

| Token | Role | Target |
|-------|------|--------|
| `--canvas` | Default page bg | `#F7F8FA` |
| `--surface` | Cards / panels | `#FFFFFF` |
| `--surface-muted` | Alternating bands | `#EEF1F5` |
| `--line` | Borders | `#D7DEE8` |
| `--text` / `--ink` | Body | `#1A2330` |
| `--text-muted` | Secondary | `#5B6778` |
| `--hero-canvas` | Hero only | `#0A0E13` |
| `--hero-text` | Hero type | `#F2F5F8` |
| `--brand*` | CTA / spark | unchanged amber |

**Alternative considered:** Keep dark canvas but raise luminance slightly — rejected; user said overall style is still too dark vs SmartMore’s light chrome.

### D2 — Dual header/logo contrast

- Over hero (top of homepage): transparent/dark-friendly light wordmark.
- Scrolled / inner pages: light frosted bar (`surface`/`canvas` with border) + dark wordmark.
- Implement via existing scroll class (extend `.nav-scrolled`) plus a logo tone modifier — no second logo asset required if SVG `currentColor` works.

### D3 — Section utility remap

- Replace / re-purpose `.section-dark` as hero-only (or rename usage to `.section-hero`).
- Map `.section-panel` and page shells to light surface + muted band alternating, similar to SmartMore’s pale partner rhythm.
- Update hard-coded dark fills in `PlatformVisual.astro` and page inline gradients to light-compatible illustration colors (amber stroke retained).

### D4 — Hero scrim budget

- Prefer gradient scrim that is strongest behind copy (left/bottom) and lighter over the media field so video stays bright.
- Cap overall overlay opacity so poster/video midtones remain visible.
- **Follow-up (user: 首页播放太暗):** left-copy scrim ≤ ~0.28; media-side transparent past ~58%; bottom ≤ ~0.18. Lift video/poster with `brightness(~1.38)` (+ slight contrast/saturate). Prefer copy `text-shadow` over a heavy veil for legibility.
- Keep reduced-motion poster path unchanged.

### D5 — Accent policy

- Keep amber as primary brand/CTA.
- Do not adopt SmartMore electric cyan as brand color; optional cool highlight MAY appear only as secondary decorative edge if needed for industrial presence, never as CTA fill.

## Risks / Trade-offs

- [Hero type contrast drops when scrim lightens] → Mitigation: localize denser scrim behind copy only; verify WCAG-ish contrast on brand + positioning line.
- [Logo illegible during header transition] → Mitigation: explicit light/dark wordmark states tied to `.nav-scrolled` / route.
- [SVG illustrations still look “black boxes” on white] → Mitigation: retune fills/strokes in the same change as tokens.
- [User expected cyan SmartMore look] → Mitigation: proposal records amber retention; brightness rhythm is the borrowed signal, not their brand hue.

## Migration Plan

1. Update CSS variables + Tailwind color map.
2. Restyle Header/Footer/section utilities.
3. Pass homepage + products/tech/about layouts onto light shells; isolate hero dark treatment.
4. Soften hero overlay; retune illustration colors.
5. Visual QA desktop/mobile; reduced-motion still poster-only.

## Open Questions

- Exact Tailwind theme wiring (`bg-canvas` alias vs new `bg-hero`) can be chosen at implement time as long as semantic tokens match the spec.
