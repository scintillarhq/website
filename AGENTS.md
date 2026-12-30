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

### OpenSpec 全流程

本仓库的任何改动都必须走完整的 OpenSpec 流程，包括功能、修复、重构、测试、文档、配置、依赖、脚本和本规则本身。按一个独立需求组织一次变更，不按文件拆分。只读咨询、排查和探索无需创建变更。

收到改动请求后，自动按以下顺序推进到归档完成，无需用户逐步触发命令。遵循 `openspec/config.yaml` 和当前工作流的指令。

1. **确认范围**。运行 `openspec list --json`，查看相关主规格与活动变更。仅在范围一致时继续现有变更，否则使用 `openspec new change <name>` 创建独立变更。不修改或归档无关变更。
2. **准备提案和规格**。用 `openspec status --change <name> --json` 确认依赖顺序，按 `openspec instructions <artifact-id> --change <name> --json` 完成提案、增量规格、设计和任务清单。仅当工作流明确允许且条件不适用时跳过相应产物，记录原因。
3. **校验并实施**。实施前运行 `openspec validate <name> --type change --strict --no-interactive`。通过后按 `openspec instructions apply --change <name> --json` 逐项实施，完成一项勾选一项。需求变化时同步更新相关产物并重新校验。
4. **验证结果**。按 `openspec-verify-change` 核查实现与规格、场景、设计和任务的一致性，执行适用的构建、测试或其他可复现检查，再次严格校验变更。发现问题自动修复并复验。任务未完成或必要验证未通过时不得归档。
5. **同步与归档**。核对增量规格后运行 `openspec archive <name> --yes`，由归档命令同步主规格。确认归档结果，运行 `openspec validate --specs --strict --no-interactive` 检查主规格，汇报变更名称、验证结果和归档位置。不得通过关闭校验来绕过失败。

### 自动确认

- 用户已授权在请求范围内自动选取并确认 OpenSpec 推荐项，包括方案选择、阶段推进、规格同步与归档。多个可行选项没有明确推荐时，优先选择符合现有约定、影响范围最小且可回退的方案，简要记录重要决定。
- 用户明确限定只讨论、只写提案或暂停时，遵守指定边界。缺少无法合理推断的关键信息、存在未授权的破坏性操作或必须获得额外权限时，仅询问必要事项，并继续可独立完成的工作。
- 自动确认不扩大用户授权范围。提交、推送、PR 和合并仍遵循上方 Pull requests and delivery 规则。

## 接口与公开发现

- 新增、修改或删除 HTTP 接口时，同步核对请求方法、参数、响应、错误、身份类型与所需权限。更新 `apps/inquiry-api/src/discovery.ts` 生成的 `/openapi.json`、`/llms.txt` 和 `/.well-known/api-catalog`，以及相关手册和测试。私有路径只更新内部清单和访问检查，禁止把员工、内部鉴权、运维接口、客户数据或凭据写入公开材料。
- 同时验证 onsite 与 legacy。运行 `npm --prefix apps/inquiry-api test` 和 `npm --prefix apps/inquiry-api run sites`，核对 Fastify 注册路由、Astro 构建、链接、访问范围和响应类型。发布检查按[受限交付说明](ops/restricted/README.md)执行。新增公开路径需同步检查静态代理与接收器精确路径。

## Updating agent tooling

To refresh shared skills without bringing back Cursor paths:

```bash
openspec init --tools agents --force
```

Do not pass `cursor` to `--tools` for this repo.
