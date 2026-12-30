## Context

See `proposal.md` for motivation. Today `PlatformVisual.astro` is a 720×520 SVG of three sparse cards (感知层 / 判断 / 产线协同) with dashed connectors — functionally a wireframe. It is embedded on homepage system stage and 智能体 overview inside `aspect-[720/520]` panels.

Peer patterns reviewed:

| Reference | Pattern | Takeaway for Scintillar |
|-----------|---------|-------------------------|
| SmartMore homepage | Photoreal QC line + HUD overlays | Density comes from **scene + AI chrome**, not icon cards; we cannot scrape their assets |
| FactoryOS / VisionQ / Parison-style QC sites | Product-console mock: capture → decide → act | Sense→decide→act as **software surfaces** is the dominant SaaS industrial-AI marketing language |
| Low-fi SVG cards (current) | Abstract placeholders | Reads unfinished next to cinematic hero video |

Active light palette (`lighten-site-visual-style`) and claim boundaries (no fabricated metrics) remain hard constraints.

## Goals / Non-Goals

**Goals:**

- Replace the wireframe with one original **agent-pipeline product surface** that clearly shows 感知 → 判断 → 产线协同.
- Match peer marketing density while staying on light surfaces + amber accent.
- Keep a single shared component for homepage + 智能体.
- Add restrained connector motion with reduced-motion fallback.

**Non-Goals:**

- New photography/video shoot or purchasing stock for this change (optional later swap-in).
- Copy/IA/CTA changes; inventing KPIs inside the visual.
- Cloning SmartMore cyan HUD or scraping competitor stills.
- Building a real interactive product demo / live data.

## Decisions

### 1. Visual form: product-console pipeline (recommended)

**Choice:** Rebuild `PlatformVisual` as an original **product-console composition** in SVG (optionally light CSS for motion), not a photoreal factory still and not a denser wireframe.

**Layout (one composition, 720×520):**

1. **感知 (left):** camera / frame viewport with soft amber region overlays on an abstract industrial part silhouette — “seeing,” no fake defect scores.
2. **判断 (center, primary):** decision surface with qualitative status chips / reasoning rows (labels only, no recall/precision/latency numbers).
3. **产线协同 (right):** line handoff panel (integration / release / sync cues as UI chrome, not PLC protocol docs).
4. **Connectors:** amber paths with optional pulse between the three panels.

**Why over alternatives:**

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| A. Product-console pipeline (chosen) | Matches FactoryOS/VisionQ peers; fully original; no license delay; controllable brand tokens | Still illustrative, not a photo | **Recommended (low risk)** |
| B. Photoreal QC still + HUD | Closest to SmartMore hero density | Needs licensed/team photo now; risk of looking like competitor clone | Defer unless assets arrive |
| C. “Prettier wireframe” | Fast | Still reads as sketch vs cinematic hero | Rejected by user ask |

### 2. Implementation vehicle

**Choice:** Keep a single Astro component (`PlatformVisual.astro`) exporting accessible SVG (`role="img"`, Chinese `aria-label`). Prefer inline SVG + scoped CSS keyframes for pulse so no new image binary or JS runtime is required.

**Alternative considered:** Raster PNG/WebP export from design tool — better photorealism later, worse theme/token sync and motion; reject for v1.

### 3. Labels and claim safety

- Visible labels: `感知` / `判断` / `产线协同` (align with `home.systemLayers`; drop the redundant `感知层` wording if it conflicts with copy — prefer the three titles already used in content).
- UI chrome text MAY use qualitative words (信号 / 判定 / 协同) only.
- MUST NOT show invented %, ms, customer names, or pass-rate gauges.

### 4. Motion

- Default: subtle dashed/solid path pulse (CSS or SVG animate), ~3–5s loop, low opacity.
- `prefers-reduced-motion: reduce`: disable pulse; keep static connectors.

## Risks / Trade-offs

- [Still looks “illustrated” vs photo] → Mitigation: raise detail (viewport chrome, soft depth, amber HUD) to product-UI density; leave hook for future licensed still behind same aspect frame.
- [Accidental metric fabrication in decorative UI] → Mitigation: checklist in tasks; ban numeric tokens in the SVG text nodes.
- [Conflicts with unfinished `lighten-site-visual-style` token wording in main specs] → Mitigation: implement against the **shipped light tokens** already in CSS (`#F7F8FA` / `#FFFFFF` / `#F0A500` family), not the stale dark-only main-spec wording.

## Migration Plan

1. Redesign SVG/CSS inside `PlatformVisual.astro`.
2. Spot-check homepage + `/products` aspect panels at desktop and ~390px width.
3. Verify reduced-motion static readability.
4. No content migration; rollback = revert the component file.

## Open Questions

None blocking implementation. Optional later: swap the perception viewport silhouette for a team-owned mid-frame still once available.
