## Context

See `proposal.md` for motivation. Current hero pipeline: `HeroVideo.astro` defaults to `/videos/hero.mp4` + `/images/hero-poster.jpg`, poster-first LCP, deferred muted autoplay on `md+`, reduced-motion/narrow → poster only. Staging source: `assets/ban_pc.mp4` (~9.5MB). User confirms written commercial authorization to use this clip on the Scintillar site.

## Goals / Non-Goals

**Goals:**
- Self-host the authorized clip as the production hero video under existing public paths.
- Align poster + LICENSE notes with the new clip and updated provenance rules.
- Keep `HeroVideo` behavior (autoplay policy, overlays, reduced motion) unchanged unless paths must change.

**Non-Goals:**
- Redesigning hero copy, brand system colors, or showcase sections.
- Hotlinking any SmartMore/OSS URL at runtime.
- Re-encoding pipeline automation (one-off local convert/poster extract is enough).
- Publishing the written authorization PDF in-repo (LICENSE note referencing user-confirmed authorization is sufficient unless legal later requires attaching the instrument).

## Decisions

1. **Replace in place at public paths**  
   Copy `assets/ban_pc.mp4` → `apps/web/public/videos/hero.mp4` so `HeroVideo` defaults stay valid.  
   Alternatives considered: new filename + prop wiring (more churn, no benefit); hotlink OSS (rejected — runtime dependency + prior hotlink ban).

2. **Poster from video frame**  
   Extract a mid/representative frame to `apps/web/public/images/hero-poster.jpg` so LCP/fallback match industrial QC (conveyor / inspection), not the current architecture Unsplash. Prefer JPEG ~quality suitable for hero LCP; no need for multi-size srcset in this change.

3. **Provenance documentation**  
   Rewrite `public/videos/LICENSE.md` and `public/images/LICENSE.md` to state: written commercial authorization (user-confirmed); self-hosted only; do not hotlink origin CDN. Keep a short note that Mixkit/Unsplash are no longer the active hero sources.

4. **Spec relaxation, not blanket free-for-all**  
   Specs still forbid unauthorized scrape/hotlink; allow self-host only with documented written auth. This matches the user’s authorization claim without reopening “any competitor asset is fine.”

5. **Staging file**  
   After successful copy into `public/videos`, leave or delete `assets/ban_pc.mp4` as a low-risk cleanup (prefer keep until verify, then optional delete in tasks).

## Risks / Trade-offs

- **[File size ~9.5MB vs prior ~6MB]** → Keep poster-first + deferred play; consider later compress/webm in a follow-up if Lighthouse regresses.
- **[Visual brand collision with another industrial AI site]** → Accept for this change; optional future crop/grade remains out of scope unless requested.
- **[Authorization instrument not in repo]** → LICENSE notes record user confirmation; if dispute arises, attach instrument via a follow-up docs change.
- **[Poster extract tooling missing (no ffprobe/ffmpeg on PATH)]** → Use available local tooling (PowerShell + .NET, browser CDP frame capture, or install ffmpeg for the apply step); record chosen method in task notes.

## Migration Plan

1. Backup or overwrite `hero.mp4` / `hero-poster.jpg` with authorized assets.
2. Update LICENSE notes.
3. Smoke homepage: desktop autoplay, mobile poster-only, reduced-motion poster.
4. Rollback: restore previous Mixkit/Unsplash pair from git history if needed.
