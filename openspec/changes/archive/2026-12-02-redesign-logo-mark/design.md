## Context

See `proposal.md`. Current `Logo.astro` mark: outer + inner stroked circles (`currentColor`) and a small amber dot + ray. At ~36px it looks like a weak gauge icon. Wordmark pairing is fine.

## Goals / Non-Goals

**Goals:**

- Redesign the SVG mark for higher recognition and simplicity.
- Keep aperture + spark metaphor and amber brand accent.
- Keep Scintillar / 星提莱尔 stack and light/dark ink behavior.

**Non-Goals:**

- Full CIP / print logo system, favicon set, or social OG mark files (may reuse SVG later).
- Changing company names or fonts.
- Animated logo.

## Decisions

### Recommended mark (low risk — proceed)

**Choice: Bold single aperture ring + cut spark**

Geometry (48×48 viewBox):

1. One strong outer ring (stroke ~2.5, high opacity) — optical aperture / iris.
2. Optional small solid center disk or short iris notch (not a second full thin ring).
3. One amber spark: short ray or wedge from upper-right into the aperture, ending in a clear spark tip — reads as *scintilla* (spark) + vision.

Why:

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| A. Bold aperture + spark (chosen) | Keeps brand metaphor; simpler; stronger at small size | Still abstract | **Recommended** |
| B. Letter S monogram | Familiar SaaS pattern | Spec forbids letter-monogram collage | Rejected |
| C. Keep double rings, thicken strokes | Minimal code | Still generic / low recognition | Rejected by user ask |

### Implementation

- Edit only the SVG paths in `Logo.astro`; keep `currentColor` for aperture strokes so dark/light header ink works; keep `var(--brand)` for spark.
- Slightly increase mark visual weight vs wordmark gap if needed (`h-9 w-9` may stay).

## Risks / Trade-offs

- [Mark still abstract] → Mitigation: thicker geometry + amber spark as the only accent color.
- [Conflicts with unfinished lighten token wording in main specs] → Mitigation: implement against shipped light/dark header behavior already in CSS.
