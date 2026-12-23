## Why

官网已有 master 推送后的自动交付，但直推也能发布，测试失败往往在合并后才暴露。需要让人和 Codex 提交的每项改动都经过同一套 PR 检查。

## What Changes

- 针对 master 启用仓库规则，要求 PR、基于最新主分支且通过指定 GitHub Actions 检查，禁止强推和删除，不设绕过名单。允许作者自行合并。
- PR 验证模拟合并结果。合并后再验证实际主分支版本，仅此时上传和交付受限站。
- 在 AGENTS.md、PR 模板和运维文档中明确 Codex 开发、复核、合并及失败恢复流程。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `restricted-deployment` 增加主分支的合并条件与 PR 隔离要求。

## Impact

涉及 GitHub Actions、仓库规则、测试启动配置和开发流程。保留现有受限环境、接收端和发布序号，不修改公网入口、业务接口、数据库或密钥。

## Non-goals

不自动批准或合并后续 PR，不将付费模型接入必选检查，不启用公网生产部署。
