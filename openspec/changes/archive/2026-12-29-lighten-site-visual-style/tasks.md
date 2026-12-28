## 1. Tokens & utilities

- [x] 1.1 Update `apps/web` semantic CSS variables (and Tailwind color map if present) to the light-dominant token set plus `--hero-canvas` / `--hero-text`; verify `:root` values match `brand-system` delta hexes
- [x] 1.2 Remap section utilities (`.section-dark` → hero-only / light shells, `.section-panel`, `.nav-scrolled`, CTA classes) for light chrome; verify utilities no longer force an all-site dark body

## 2. Chrome & navigation

- [x] 2.1 Restyle `Header` / `Logo` for dual contrast (light wordmark over hero, dark wordmark on scrolled/light chrome); verify both states are legible on homepage scroll and on an inner page
- [x] 2.2 Restyle `Footer` and `BaseLayout` body for light canvas + dark ink; verify footer does not sit on near-black background

## 3. Pages & media

- [x] 3.1 Convert homepage below-fold showcase stages to light/pale surfaces; keep only the hero on dark cinematic treatment; verify scroll past hero reads bright
- [x] 3.2 Soften hero video/poster scrim so media stays visibly bright while brand + positioning remain readable; verify reduced-motion still uses poster without autoplay spectacle
- [x] 3.5 Further brighten homepage hero playback: cut left/bottom scrim opacity and lift video/poster brightness so the media field is clearly visible (user: 首页播放太暗); keep brand/positioning readable
- [x] 3.3 Restyle 智能体 / 核心能力 / 关于我们 page shells and inline dark gradients to light surfaces; verify each route’s primary body is light with dark text
- [x] 3.4 Retune `PlatformVisual` (and any hard-coded dark SVG fills) for light backgrounds with amber accent retained; verify illustration contrast on white/pale panels

## 4. Verification

- [x] 4.1 Run the site build for `apps/web` and confirm it succeeds
- [x] 4.2 Spot-check desktop + mobile: hero bright enough, below-fold/inner pages light-dominant, amber CTA intact, no chat/hotline/WeCom chrome, no purple/cyan primary brand swap
