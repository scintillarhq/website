## Context

See proposal.md for motivation. Today the marketing site and OpenSpec hard rules still lock QC-vendor positioning (`company.positioning`, `themeLine`, homepage/product/tech/about copy, `company-website-brief.md`, `openspec/config.yaml`). Visual systems (`brand-system`, `site-cinematics`) already treat “positioning headline” generically and do not need a visual redesign for this change—only copy and requirement text.

Assumptions recorded from explore (user-confirmed direction; thin naming choices fixed here for implementation):

| Topic | Decision |
|-------|----------|
| Product name | **工业质检智能体** (hard upgrade from 外观缺陷 AI 检测平台) |
| Nav labels | **智能体** (`/products`), **核心能力** (`/tech`) |
| Hero support | Capability anchor; recommended line below |
| 「全球领先」 | Assertive public identity; not ranking/cert chrome |

## Goals / Non-Goals

**Goals:**

- Single content pass that makes company identity, hero, nav, product, capability, and about coherent under industrial AI agents.
- Update brief + config hard rules so future agents do not re-lock the retired QC-cost line.
- Preserve existing page structure, cinematic hero media, email CTA, team roles, and claim guardrails (no fabricated customers/metrics).

**Non-Goals:**

- New design tokens, logo, or hero video replacement.
- Renaming URL paths or adding pages.
- English locale / i18n content.
- Inventing proof assets for “全球领先”.
- Soft-keep dual messaging (QC-first homepage + agent About)—explicitly rejected.

## Decisions

### 1. Content source of truth stays `zh.ts`

- **Choice:** Rewrite strings in `apps/web/src/content/zh.ts`; pages keep composing from that catalog.
- **Why:** Existing pattern; lowest blast radius; matches archive of prior company-website work.
- **Alternatives:** Inline Astro copy (rejected—duplicates); new MD content collection (out of scope).

### 2. Canonical string map

| Key | New locked / recommended copy |
|-----|-------------------------------|
| `company.positioning` | 全球领先的工业 AI 智能体公司 |
| `company.themeLine` | 面向智能制造的工业 AI 智能体 |
| Hero support (`home.support`) | 感知、判断与产线协同，一体交付工业质检智能体 |
| `home.heroTag` | 工业 AI · 智能体 |
| Product name | 工业质检智能体 |
| Nav | 首页 / 智能体 / 核心能力 / 关于我们 |
| Retired (must not remain) | 让工业质检定制，不再高成本、高门槛。；外观缺陷 AI 检测平台 as primary product title |

Exact secondary sentences (system lead, capability points, CTA band) MAY be edited for tone during apply as long as they obey the delta specs.

### 3. Nesting model on product + homepage stages

```
Company identity: 工业 AI 智能体公司
        └─ Product: 工业质检智能体
                └─ Scene: 手机中框外观缺陷检测
```

Homepage below-fold stages reframe “system” as the QC agent product nest and “capability” as agent delivery (not cost-barrier thesis).

### 4. 「全球领先」handling

- **Choice:** Allow the exact assertive phrase on hero / positioning / about identity; forbid ranking tables, award badges, or invented certifications that “prove” it.
- **Why:** User required assertive claim on the site; brief still forbids fabricated proof—treat claim as strategic identity, trust via existing team/Huawei/YOLO copy only.
- **Alternatives:** 致力于成为… (rejected); narrowed vertical claim (rejected for this change).

### 5. Context file updates in the same change

- Bump brief positioning, 主营 framing, and visitor-goal language to industrial AI agents; mark「全球领先」as user-approved strategic public claim.
- Replace `openspec/config.yaml` hard rule that locks the retired QC-cost line with the new positioning + claim-handling note.
- Do not invent new customers/metrics while editing the brief.

### 6. Spec surface

- Delta only `company-site`. Leave `brand-system` / `site-cinematics` unchanged (composition still: brand + positioning + support + CTA over full-bleed media).

## Risks / Trade-offs

- **[Risk] Assertive “全球领先” without third-party proof** → Mitigation: identity-only presentation; no ranking chrome; keep evidence rules for customers/metrics; document claim type in brief/config.
- **[Risk] Product rename vs visitor expectation of “检测平台”** → Mitigation: keep 手机中框 scene and qualitative advantages so concrete QC reality remains visible under the agent product name.
- **[Risk] Stale agent context reintroduces old line after archive** → Mitigation: update brief + config in tasks before/with copy rewrite; verify with repo-wide string search for the retired line.
- **[Trade-off] Nav label change without path change** → Bookmarks stay valid; slight label/path semantic mismatch accepted to avoid redirects this change.

## Migration Plan

1. Update brief + `config.yaml` hard rules.
2. Rewrite `zh.ts` and skim pages for hard-coded retired phrases.
3. Grep for retired positioning / old product title; fix leftovers.
4. Visual spot-check homepage / 智能体 / 核心能力 / 关于我们 in Chinese.
5. Rollback = revert content + context files (no data migration).

## Open Questions

None that block specs or tasks; secondary sentence polish can happen during apply within the locked map above.
