## Context

See `proposal.md`. Labels live in `zh.ts` (`nav` + `about.title`). Route `/about` stays.

## Goals / Non-Goals

**Goals:** Rename visible「关于我们」→「联系我们」in nav and page title.

**Non-Goals:** Renaming the route path; rewriting about body copy beyond the title.

## Decisions

### Label-only rename

**Choice:** Update `nav` label and `about.title` only. Keep `href: '/about'`.

## Risks / Trade-offs

- [Brief still says 关于我们] → Optional later brief sync; site copy is source for this change.
