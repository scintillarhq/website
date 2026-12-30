# Agent instructions

This repository uses a **vendor-neutral** agent setup. Do not rely on Cursor-only paths.

## 默认在本地完成

- 直接在当前工作区开发，保留当前分支和已有改动。完成适用的本地验证、OpenSpec 同步与归档后，报告结果即可。功能、修复、文档和本地回退均遵循此规则。
- 除非用户明确要求，不创建或切换分支，不执行 fetch 或 pull，不暂存、提交、推送、创建或更新 PR、查询或等待远端 CI、合并或部署。
- 只执行用户授权范围内的操作。例如仅要求本地提交时，核对并提交本次指定内容，到此结束。

## 仅在明确要求远端交付时

- 向 `master` 交付时，使用跟上最新 `origin/master` 的主题分支，Codex 分支采用 `codex/<topic>`。通过 PR 合并，禁止直推主分支、绕过保护或使用跳过 CI 的指令。
- 获准创建或更新 PR 时，说明本地验证结果和部署影响。按[受限交付手册](ops/restricted/README.md)核对最新提交的 `Website CI`，在获准范围内修复并复验。
- 只有用户明确授权合并时，才可合并或开启自动合并。自动合并须锁定已核对的提交，例如 `gh pr merge <number> --auto --squash --match-head-commit <reviewed-head-sha>`。GitHub 仍须强制执行必需检查。
- 合并后在 [Actions](https://github.com/scintillarhq/website/actions/workflows/restricted.yml) 核对实际主分支提交的 `Website CI` 和 `deliver`，通过后再处理下一次合并。公网发布另行授权。保留当前工作区，[可选的分支清理任务](ops/local/README.md)会跳过在用分支。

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
- 自动确认仅适用于 OpenSpec 在本次请求范围内的操作，不隐含 Git 提交或远端交付授权。

## 接口与公开发现

- 新增、修改或删除 HTTP 接口时，同步核对请求方法、参数、响应、错误、身份类型与所需权限。更新 `apps/inquiry-api/src/discovery.ts` 生成的 `/openapi.json`、`/llms.txt` 和 `/.well-known/api-catalog`，以及相关手册和测试。私有路径只更新内部清单和访问检查，禁止把员工、内部鉴权、运维接口、客户数据或凭据写入公开材料。
- 同时验证 onsite 与 legacy。运行 `npm --prefix apps/inquiry-api test` 和 `npm --prefix apps/inquiry-api run sites`，核对 Fastify 注册路由、Astro 构建、链接、访问范围和响应类型。发布检查按[受限交付说明](ops/restricted/README.md)执行。新增公开路径需同步检查静态代理与接收器精确路径。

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
