# Redesign verification

## Scope and result

The Astro production build in apps/web emitted four static pages. The implementation covers all six tasks and three delta requirements. All eight scenarios have browser or visual checks.

| Area | Evidence |
| --- | --- |
| Full-bleed hero video | HeroVideo.astro, first screen and scene controls. Verified no initial movie request, keyboard navigation, wrapping in both directions, pause and playback, reduced motion, a blocked movie request with poster fallback and sticky header. |
| Explore the inspection workflow | PlatformVisual.astro and zh.ts. Inspected all three descriptions and artwork via radio labels and keyboard on the homepage and product page, including no-script operation. |
| Team and credentials | pages/tech/index.astro and zh.ts. Checked all three source portraits, role labels, YOLO26 co-authorship, and capability content. |
| Navigation and inquiry | Header.astro, Footer.astro and CtaButton.astro. Checked mobile open, Escape, navigation, product anchor, active routes, address, configured form links and separate fallback build with a blank form setting. No forms or emails were submitted. |

## Browser and build checks

- Chrome via Playwright CLI. 35 standard assertions and 5 failure/no-script checks passed. No uncaught errors in the standard run. The failed media test deliberately blocked the MP4.
- Checked all routes for overflow at 320, 375, 430, 720, 768, 1024 and 1920 CSS pixels. Reviewed phone and desktop screenshots at 390 and 1440 pixels and full-page captures at 1280 pixels. Checked the revised 320 × 568 hero and portrait alignment.
- Reviewed the implementation against the original local source snapshot because the application directory was already untracked. No outstanding functional issue found. Five local WebP images total 735,114 bytes. The site uses local Sora and a Chinese system font stack.

## Review limitation

The repository calls for review-bugbot. That skill and executable were unavailable in this environment. The manual source comparison and browser checks above do not constitute a Bugbot run. No production release or external submission was made.
