## Why

The current homepage hero media (Mixkit stock video + Unsplash architecture poster) reads as generic building atmosphere, not machine-vision industrial QC. A commercially authorized industrial inspection hero clip is already on disk at `assets/ban_pc.mp4` and matches the intended theme; the site should use it as the primary hero source of truth.

## What Changes

- Replace `apps/web/public/videos/hero.mp4` with the authorized local file currently at `assets/ban_pc.mp4` (self-hosted under the site public path; no hotlinking).
- Regenerate `apps/web/public/images/hero-poster.jpg` from a representative frame of the new video so LCP/fallback matches the QC scene.
- Update LICENSE notes under `public/videos` and `public/images` to record written commercial authorization (user-confirmed) and stop describing Mixkit/Unsplash as the active hero sources.
- Relax prior “never reuse SmartMore/competitor marketing files” absolute bans into: no hotlinking/scraping of live third-party CDNs; competitor-origin files MAY ship only when written commercial authorization is documented in LICENSE notes.

## Capabilities

### New Capabilities

<!-- none -->

### Modified Capabilities

- `brand-system`: Copyright-safe imagery requirement must allow documented written authorization for competitor-origin marketing video self-hosted in-repo (still forbid hotlink/scrape of live third-party sites without authorization).
- `site-cinematics`: Copyright-safe cinematic media requirement must align with the same authorized-provenance rule; hero video/poster continue to be full-bleed, muted loop, poster-first.

## Impact

- Media only: `apps/web/public/videos/hero.mp4`, `apps/web/public/images/hero-poster.jpg`, related LICENSE.md files; optional cleanup of staging copy under `assets/ban_pc.mp4` after copy.
- `HeroVideo.astro` likely unchanged if default paths stay `/videos/hero.mp4` and `/images/hero-poster.jpg`.
- Specs: `openspec/specs/brand-system`, `openspec/specs/site-cinematics` (via deltas).
- No copy/IA/API changes; no new runtime dependencies.
