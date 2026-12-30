## 1. Config and CTA wiring

- [x] 1.1 Add `apps/web/.env.example` with `PUBLIC_FEISHU_CONTACT_FORM_URL=` and a one-line comment pointing to design Feishu checklist; verify the file exists in the web app root
- [x] 1.2 Update `CtaButton.astro` to use the public Feishu form URL when set (new tab + `rel="noopener noreferrer"`), else mailto fallback; verify both branches by inspecting rendered `href` with and without the env var
- [x] 1.3 Update `zh.ts` CTA labels to 给我们留言 (home + about); update products page CTA labels away from 发邮件/邮件; verify Chinese labels on `/`, `/about`, `/products`

## 2. Verify

- [x] 2.1 Run `npm run build` in `apps/web` and verify build succeeds
- [x] 2.2 Spot-check homepage hero CTA label and that footer/about email mailto remain; verify no WeCom QR introduced
