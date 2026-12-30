## 1. Media swap

- [x] 1.1 Copy `assets/ban_pc.mp4` over `apps/web/public/videos/hero.mp4` and verify file size/timestamp match the authorized source (~9.5MB)
- [x] 1.2 Extract a representative frame from the new hero video into `apps/web/public/images/hero-poster.jpg` and verify the poster depicts industrial QC (not the previous architecture Unsplash)
- [x] 1.3 Rewrite `apps/web/public/videos/LICENSE.md` and `apps/web/public/images/LICENSE.md` to document written commercial authorization + self-host only; verify Mixkit/Unsplash are no longer listed as active hero sources

## 2. Wiring check

- [x] 2.1 Confirm `HeroVideo.astro` still defaults to `/videos/hero.mp4` and `/images/hero-poster.jpg` (no path change required unless copy used a different name); verify homepage still references `<HeroVideo />` without overrides

## 3. Verify

- [x] 3.1 On desktop homepage: muted looping hero video plays after idle/defer, brand + positioning remain readable over scrim
- [x] 3.2 On narrow viewport or `prefers-reduced-motion`: video does not autoplay as spectacle; poster shows on-theme QC scene
- [x] 3.3 Confirm no runtime hotlink to `smartmore-com.oss-cn-shenzhen.aliyuncs.com` or `cn.smartmore.com` for hero media (network/page source check)
