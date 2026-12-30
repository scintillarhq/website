## Context

See `proposal.md`. The CTA band is the last `<section class="border-t border-line bg-surface">` in `index.astro`, fed by `home.ctaBandTitle` / `home.ctaBandLead`.

## Goals / Non-Goals

**Goals:**

- Delete that section and unused copy keys.

**Non-Goals:**

- Changing hero CTAs, footer email, or other pages’ CTAs.

## Decisions

### Delete section + unused strings

**Choice:** Remove the section markup and `ctaBandTitle` / `ctaBandLead` from `zh.ts`. Keep `home.ctaLabel` (still used in hero).

## Risks / Trade-offs

- [Fewer conversion prompts] → Acceptable; user requested removal; hero + footer remain.
