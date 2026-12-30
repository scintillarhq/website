## 1. Scaffold

- [x] 1.1 Scaffold Astro + TypeScript + Tailwind (static output) at the chosen root (`apps/web` or `web/`), optionally add React integration for islands only; verify `npm install` + `npm run dev` start successfully
- [x] 1.2 Add Astro file routes for `/`, `/products`, `/tech`, `/about` and verify each URL serves distinct static page HTML (not a client SPA shell)
- [x] 1.3 Add i18n hook structure (e.g. `content/zh` module + locale-ready layout slot) with Chinese as the only filled locale; verify no English marketing route is shipped

## 2. Brand system

- [x] 2.1 Implement CSS variables for brand tokens from `brand-system` spec and verify hero/canvas/CTA sample uses `#0A0E13` / `#F0A500` family (not purple-primary)
- [x] 2.2 Wire Sora + Source Han Sans SC (self-host or CDN) and verify homepage English brand name + Chinese headline use the declared fonts when loaded
- [x] 2.3 Create aperture/spark SVG logo lockup (Scintillar + 星提莱尔) and verify it appears in the site header on dark background
- [x] 2.4 Add copyright-safe hero/section imagery (licensed stock or original) with a short license note in-repo; verify no SmartMore/competitor assets are referenced

## 3. Shared chrome

- [x] 3.1 Build header nav with labels 首页 · 产品服务 · 核心技术 · 关于我们 linking to the four routes; verify 解决方案 / 加入我们 are absent
- [x] 3.2 Build footer with company full Chinese name and email; verify no WeCom QR image
- [x] 3.3 Implement primary mailto CTA component targeting `sales@scintillar.cn` and verify click opens mail client / mailto URL
- [x] 3.4 Add 2–3 restrained motions (hero presence, nav scroll state, CTA hover) preferring CSS; any motion library only via a scoped island; verify no global motion bundle on every route and no chat/sidebar widgets

## 4. Content module

- [x] 4.1 Create typed Chinese content module from context briefs with positioning line locked; verify mid-frame numeric metrics are not present in the module
- [x] 4.2 Encode team bios with locked roles, YOLO26「原作者」only (no YOLO27), no「股东」; verify strings match `company-site` claim rules
- [x] 4.3 Copy team portraits from `openspec/context/assets/team/` into the app assets path and verify filenames map to 谢思阳 / 刘梦宇 / 陈润

## 5. Pages

- [x] 5.1 Implement homepage hero composition (full-bleed atmosphere, brand-first, positioning line, short 智能制造·工业质检 support, email CTA) and verify no project names/metrics/team wall in the first viewport
- [x] 5.2 Implement 产品服务 page for 外观缺陷 AI 检测平台 + 手机中框 qualitative scene and verify qualitative advantages render without numeric KPIs
- [x] 5.3 Implement 核心技术 page (capability points + equal-weight three-person team) and verify roles, YOLO26 原作者, and Huawei claim wording per specs
- [x] 5.4 Implement 关于我们 page (company names, address, email CTA) and verify required contact fields are visible without WeCom QR

## 6. Verify and build

- [x] 6.1 Walk all four pages against `company-site` and `brand-system` scenario checklists (nav, claims, CTA, imagery, fonts) and record any gaps fixed
- [x] 6.2 Run `astro build` (or project script) and verify static `dist/` emits per-route HTML plus hashed assets; spot-check homepage JS payload stays island-scoped
