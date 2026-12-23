## Why

GitHub 删除已合并 PR 的源分支后，本机仍会留有对应分支。压缩合并改变了提交历史，仅凭 Git 的祖先关系或远端分支消失都无法判断是否应删除。

## What Changes

- 为本仓库提供可选择安装的 macOS 本地清理任务。登录后每五分钟检查一次，支持直接执行和预览。
- 只清理能从 GitHub 证实已合入 master、源分支已消失且本地提交未变的闲置分支。保留工作树占用的分支和未推送的工作。
- 提供自动化测试、安装核验、停用和恢复说明。

## Capabilities

### New Capabilities

- `local-branch-cleanup` 管理已合并 PR 的本地分支。

### Modified Capabilities

无。

## Impact

仅影响明确选择安装的用户及其指定克隆。沿用现有 Git 和 GitHub CLI 访问权限，不写入远端或改变站点发布方式。

## Non-goals

不自动切换工作分支、重置工作树、删除工作树、更新本地 master 或修改其他仓库。
