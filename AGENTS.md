# Agent instructions

This repository uses a **vendor-neutral** agent setup. Do not rely on Cursor-only paths.

## Pull requests and delivery

- Start each change from an up-to-date `origin/master` on a topic branch. Use `codex/<topic>` for Codex work. All changes, including docs and rollbacks, go through a PR targeting `master`. Never push to master directly or bypass its rules.
- After local verification, commit the changes, push with `git push -u origin HEAD`, and open or update the PR. Include verification results and deployment impact. Never stop at a local commit or use CI skip directives in commits or PR titles.
- After every PR push, monitor remote `Website CI` for the latest PR commit. Fix failures on the topic branch, push again and recheck. Report the PR link and check results, including any blockers.
- Only when the user has authorized merging the PR, enable GitHub auto-merge with `gh pr merge <number> --auto --squash --match-head-commit <reviewed-head-sha>`. This can merge immediately if all requirements are met. Keep the branch current and let GitHub enforce the required `Website CI` check.
- After merging, verify `Website CI` and `deliver` for the resulting master SHA in [Actions](https://github.com/scintillarhq/website/actions/workflows/restricted.yml) before merging the next PR. See the [runbook](ops/restricted/README.md).
- After merge, return a clean worktree to `master` and fast-forward it. The [optional local cleanup task](ops/local/README.md) skips branches checked out in any worktree.

## Code Review Rules

- Flag changes that expose deployment credentials to PR code, reuse PR artifacts for deployment, or let a ref other than the current master enter the restricted deployment job.
- Flag a change to the receiver's fixed runtime, dependencies, storage or media slots without a host compatibility plan. See `FIXED` in `ops/restricted/receiver.py`.
- Flag customer details, private media, credentials or live business data in source, build artifacts, CI logs or public test evidence.

## Where things live

| Path | Purpose |
|------|---------|
| `.agents/skills/` | Shared OpenSpec skills (source of truth for agent workflows) |
| `openspec/` | Specs, changes, and project OpenSpec config |
| `AGENTS.md` | This file — cross-agent orientation |

## Do not use `.cursor`

This project **does not** use a `.cursor/` directory for skills, commands, rules, or MCP config.

- Prefer `.agents/skills/` over any `.cursor/skills` or `.cursor/commands` paths.
- Do not recreate `.cursor` for OpenSpec or project agent instructions.
- Tool-specific config (MCP, IDE settings) belongs in that tool’s own config, not in `.cursor`.

## OpenSpec

Workflow skills are under `.agents/skills/` (for example `openspec-propose`, `openspec-apply-change`, `openspec-explore`).

Typical entry points:

- Propose a change: use the `openspec-propose` skill (or `/openspec-propose "your idea"` when your agent supports that form).
- Apply / continue / archive: use the matching `openspec-*` skill in `.agents/skills/`.

Specs and change artifacts live in `openspec/`. Keep that directory as the shared source of truth across agents.

### Mandatory workflow (requirements & bug fixes)

All **feature requests** and **bug fixes** MUST go through the **full OpenSpec flow**. Do not jump straight to code edits for those requests.

**When the work needs code changes**, run the flow **end-to-end in one continuous pass** without stopping to ask the user to “apply” or “archive”:

1. **Propose** — create the change and all planning artifacts
2. **Apply** — implement tasks and land the code
3. **Verify** — check the implementation against the change and its tests
4. **Archive** — sync delta specs (recommended) and archive the change

Do **not** stop after planning-only artifacts when implementation is clearly in scope. State each auto-chosen option briefly and continue.

**Exception:** If the user **explicitly** names an OpenSpec skill/command (e.g. `/openspec-explore`, `/openspec-apply-change`, `openspec-propose`, `/openspec-archive-change`), follow that skill as specified and do not substitute a different OpenSpec entry point. Pure explore / planning-only asks still stop at artifacts.

### Risk & confirmation

When OpenSpec (or related skills) presents options:

| Risk | Agent behavior |
|------|----------------|
| **Low** | Choose the **recommended** option and proceed **without** asking for confirmation. State the choice briefly. |
| **High** | Stop and get **explicit human confirmation** before proceeding. |

Treat as **high risk** when the choice would materially affect: production data, auth/security, public API contracts, irreversible migrations, billing, or broad breaking changes. Everything else defaults to **low risk** (take the recommendation and continue).

**Default for this repo’s OpenSpec gates** (schema choice, sync-now vs skip, archive prompts, low-risk design alternatives): always take the **recommended** option and proceed — do not pause for confirmation unless the choice is **high risk** as defined above.

## Updating agent tooling

To refresh shared skills without bringing back Cursor paths:

```bash
openspec init --tools agents --force
```

Do not pass `cursor` to `--tools` for this repo.

## Portable skill commands

Run commands from the checkout root with Node.js 22.13+ (including npm) and Python 3.11+ on PATH. Windows also supports the Python launcher or a uv-managed Python 3.13. Initial setup needs npm registry, GitHub and Playwright download access.

- `node skills.mjs setup` prepares the pinned local CLIs, Autoreview and Impeccable, checks discovery, then installs Chromium. `node skills.mjs doctor` skips the browser download. Individual commands prepare missing tools on demand.
- In all OpenSpec examples replace the initial `openspec` with `node skills.mjs openspec`, retaining all arguments. Use native file operations for shell examples such as mkdir and mv. The CLI reads the local openspec directory.
- Use `node skills.mjs playwright-cli open about:blank --browser=chromium` after setup. On a minimal Linux machine install the Playwright system libraries first (`node skills.mjs browsers install-deps chromium`, may require an administrator).
- Run `node skills.mjs musepool status`, `node skills.mjs autoreview --version` or `node skills.mjs impeccable --version`. Actual external review providers require their own configured accounts. Content Creation is a text-only guide.
- Use `node skills.mjs webapp-building "Demo" --dir app` then `node skills.mjs backend-building "Demo" --dir app`. Use a new directory for the frontend. Add `--skip-install` to both commands for offline scaffolding, then run npm install inside the project. Supply authorized local settings from .env.example before running services. The older Bash scripts are for their original hosted Portal environment only.
- Run `node .tools/test.mjs` for the offline smoke tests. The portable skills workflow runs on Windows, Ubuntu and macOS. Generated dependencies, native binaries and downloaded references stay outside Git.
