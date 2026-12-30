## Context

The maintained app is the static Astro site in apps/web. Its four routes and latest company-site navigation differ from the older brief. Keep the current routes, labels, 工业智能体 product umbrella and Feishu/email behavior. For the conflicting research attribution, follow the conservative public wording in the current team brief and config.

## Goals / Non-Goals

Use one composition per viewport, readable Chinese typesetting, real focus indicators and original optical imagery. Preserve recognizable amber and the bilingual brand. No client application runtime, CMS, analytics or invented performance data.

## Decisions

- Use local optimized inspection artwork and an optional scene for the existing licensed video. This preserves the exact opening composition across devices and avoids paying for autoplay on first load. Time-driven slide changes would interrupt reading.
- Share a navigable, image-led inspection sequence between home and product pages. Use semantic HTML, CSS and small scoped interactions instead of relying on text embedded within an SVG or adding a UI library.
- Use a dark masthead and spacious light editorial sections with thin dividers. Pair company history with the supplied portraits and make email directly actionable. Use shared layout, button and navigation components for consistency.
- Keep the active Astro build and its localized copy module. Starting a second framework project would fragment the deployment.

## Risks / Trade-offs

- Cropped subjects and weak text contrast on phones → tune focal points and text placement independently at narrow widths. Check screenshots on different aspect ratios.
- Motion or scripting unavailable → retain poster, static copy, navigation and contact links. Test reduced motion and keyboard access.
- Artwork mistaken for real deployments → use illustrative visuals, identify examples as illustrative and retain the in-progress status of the first scene.

## Migration Plan

Build and check all four static routes before release. Roll back the page templates, shared components, CSS, content and new artwork together if needed. No data migration.
