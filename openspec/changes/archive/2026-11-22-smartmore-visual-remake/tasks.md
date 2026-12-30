## 1. Media & cinematics foundation

- [x] 1.1 Source commercially licensed (or original) industrial hero video + poster; place under `apps/web/public/videos` and `public/images` with LICENSE notes; verify no SmartMore-hosted files are used
- [x] 1.2 Implement HeroVideo Astro component (muted loop, playsinline, poster, reduced-motion → poster only) and verify homepage first viewport is full-bleed media
- [x] 1.3 Add scroll-entrance utility (Intersection Observer island or CSS) and verify at least one below-fold section animates on scroll without a global motion bundle on every route
- [x] 1.4 Confirm header transparent-over-hero + scrolled solid state still works with video behind it

## 2. Homepage SmartMore-density remake

- [x] 2.1 Rebuild homepage hero copy overlay (brand-first, positioning line, support, mailto CTA) on video; verify no project names/metrics/team wall/chat widgets in first viewport
- [x] 2.2 Add homepage “产品体系/能力” full-width showcase stage with large media + Scintillar platform narrative; verify visual density is clearly richer than the prior sparse landing
- [x] 2.3 Add a second below-fold atmosphere/capability stage with motion; verify ≥2 showcase stages after hero
- [x] 2.4 Add closing CTA band (email only); verify no trial sidebar / 400 / WeCom QR

## 3. Inner pages visual upgrade

- [x] 3.1 Redesign 产品服务 as large media+copy layout for 外观缺陷 AI 检测平台 + 中框 qualitative scene; verify no numeric KPIs
- [x] 3.2 Upgrade 核心技术 capability panels + equal-weight team grid with entrance motion; verify YOLO26 原作者 and roles unchanged
- [x] 3.3 Polish 关于我们 to match darker cinematic chrome while keeping company/address/email fields

## 4. Verify

- [x] 4.1 Manually walk homepage + three inner pages against `site-cinematics`, modified `company-site`, and `brand-system` scenarios (video, density, reduced-motion, claims)
- [x] 4.2 Run `npm run build` in `apps/web` and verify static output; spot-check that motion JS is not forced onto every route’s critical path
