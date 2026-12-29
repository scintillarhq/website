## Why

The current header mark (thin double concentric rings + tiny amber spark ray) reads weak and generic at header size. User feedback: redesign the logo to be more recognizable, simpler, and better looking while keeping the Scintillar / 星提莱尔 lockup.

## What Changes

- **BREAKING (visual):** Redesign the SVG brand mark in `Logo.astro` into a simpler, higher-contrast **optical aperture + amber spark** mark that remains distinct at ~36px.
- Keep bilingual wordmark structure (Scintillar primary, 星提莱尔 secondary) and dark/light lockup contrast behavior.
- Update `brand-system` Logo lockup requirement so the mark MUST be simple and high-recognition (single clear aperture geometry + one amber spark), not a faint multi-ring sketch.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `brand-system`: Logo lockup mark geometry and recognition bar raised (simpler aperture/spark, stronger amber accent); wordmark pairing unchanged.

## Impact

- Primary code: `apps/web/src/components/Logo.astro` (and any CSS targeting `.logo-lockup` if mark proportions change).
- Spec delta: `openspec/specs/brand-system`.
- No IA, copy, or route changes.
