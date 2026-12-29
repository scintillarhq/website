## Context

See proposal.md — Why. The site is Astro `output: 'static'` with `CtaButton` hard-wired to `mailto:sales@scintillar.cn`. Chosen path: Feishu Base form (store + notify) + site CTA opens the public form URL. No SSR, no paid form-webhook SaaS.

## Goals / Non-Goals

**Goals:**
- Point primary CTAs at a configurable Feishu form share URL.
- Relabel CTAs to 给我们留言 (products page: short equivalent).
- Keep email visible/actionable as secondary contact.
- Document Feishu operator setup so notifications work without code in Feishu.

**Non-Goals:**
- Embedding Feishu UI inside the site (iframe/brand match).
- Self-hosted DB, Astro API routes, or paid Formspree/Web3Forms webhooks.
- Building the Feishu Base inside this repo (operator creates it once).
- Changing footer mailto or adding WeCom QR.

## Decisions

1. **Conversion backend = Feishu Base form view (not custom API)**  
   - Rationale: $0 storage + native「有人提交后发送通知」; matches prior research recommendation.  
   - Alternatives: mailto-only (rejected); Formspree+webhook (paid); self-hosted SQLite (ops cost).

2. **CTA opens form URL in a new tab**  
   - Rationale: Feishu form is external; new tab keeps marketing context.  
   - Alternatives: same-tab navigate; modal iframe (iframe often blocked / ugly).

3. **URL via `PUBLIC_FEISHU_CONTACT_FORM_URL`**  
   - Rationale: Astro public env for static build; no secrets in client URL.  
   - Fallback: mailto when unset (local/dev).  
   - Alternatives: hardcode in `zh.ts` (worse for env-specific deploys).

4. **Scope of CTA swap**  
   - All `CtaButton` usages (home, about, products) share one component → one href source.  
   - Inline email link on 联系我们 and Footer stay mailto.

## Feishu operator checklist (outside code)

1. Create Base「官网询盘」with fields: 姓名, 公司, 联系方式, 留言 (optional: 来源).
2. Add **表单视图**; title e.g. 给我们留言.
3. Share: **互联网上获得链接的人可填写**; copy **表单** share link (not the Base doc URL).
4. 填写设置 → enable **有人提交后发送通知** → select yourself or inquiry group.
5. Paste the form URL into `apps/web/.env` as `PUBLIC_FEISHU_CONTACT_FORM_URL=...` and rebuild/redeploy.

## Risks / Trade-offs

- [Feishu UI ≠ brand] → Accept for cost; revisit branded form later.
- [Missing env in prod] → CTAs silently mailto; mitigate with `.env.example` + deploy checklist.
- [Form link revoked / login wall] → Operator must keep「互联网可填写」and test submit + notify.
- [Spam] → Rely on Feishu form controls; revisit if volume spikes.

## Migration Plan

1. Operator creates Feishu form + notification; supplies URL.
2. Ship site change with env var; set URL in deploy env; rebuild.
3. Smoke-test CTA → form → submit → Feishu notify.
4. Rollback: unset env or revert CTA commit (mailto returns).
