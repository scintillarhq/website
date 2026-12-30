## Context

AGENTS.md、README.md、CONTRIBUTING.md 和受限部署手册混用了日常开发与 GitHub 交付步骤。现有主分支保护只约束合并和部署，不要求本地改动立即外发。

## Goals / Non-Goals

统一上述入口的默认行为。保留本地 OpenSpec 验收要求、已授权操作的范围，以及现有远端保护。不变更 Git 配置、分支规则、自动化任务和工作流。

## Decisions

- 在 AGENTS.md 先写本地默认范围，将交付步骤放入明确授权的独立小节。贡献说明与受限部署手册使用相同边界，避免读者只看一处就执行推送。
- 在 change-workflow 中新增可核对的本地交付场景。restricted-deployment 已将 PR 验证限制在实际 PR 上，保持原样。历史验收记录继续反映当时行为。
- 只修改与要求冲突的段落，保留同一工作区中的其他未提交改动。

## Risks / Trade-offs

本地验证无法证明远端 CI 或受限站状态。报告只体现实际完成的本地检查，远端交付和合并分别按用户授权及保护规则执行。
