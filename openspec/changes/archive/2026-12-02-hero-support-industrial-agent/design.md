## Context

See `proposal.md`. All user-facing **工业质检智能体** product-name tokens in `apps/web/src/content/zh.ts` (and matching aria-label if present) become **工业智能体**. Scene and QC-domain wording that is not the product title stays.

## Goals / Non-Goals

**Goals:**

- Site marketing copy presents the product as **工业智能体**.
- Hero support:「感知、判断与产线协同，一体交付工业智能体」.
- Hero/system CTA:「了解工业智能体」.
- Homepage system headline + 智能体 `platformName`:「工业智能体」.

**Non-Goals:**

- Renaming scene「手机中框外观缺陷检测」.
- Scrubbing every occurrence of the characters「质检」in capability body copy.
- Visual remake of `PlatformVisual` (`upgrade-platform-visual`).

## Decisions

### Full product-name sweep in `zh.ts`

**Choice:** Replace the product-name phrase `工业质检智能体` → `工业智能体` in:

| Field | Notes |
|-------|--------|
| `home.support` | Hero support |
| `home.systemCta` | Hero ghost + system CTA |
| `home.systemHeadline` | Homepage product nest title |
| `home.capabilityLead` | Descriptive |
| `home.ctaBandTitle` | Descriptive |
| `products.platformName` | 智能体 page title |
| `products.platformLead` | Descriptive |
| `products.scene.lead` | Descriptive product reference |
| `about.lead` | Descriptive |
| `PlatformVisual` aria-label | If it still says 工业质检智能体 |

**Alternative considered:** Keep `platformName` / `systemHeadline` as 工业质检智能体 — rejected; user confirmed product page title must also be 工业智能体.

### Leave QC domain language

Strings like「外观质检」「工业质检场景」「交付工业质检」that describe the domain (not the product proper name) MAY remain unless they contain the exact token `工业质检智能体`.

## Risks / Trade-offs

- [Brief still says 工业质检智能体] → Mitigation: note in proposal; optional follow-up to sync `company-website-brief.md`.
- [Partial miss in SVG/aria] → Mitigation: grep task for residual `工业质检智能体` under `apps/web`.
