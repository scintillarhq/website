## Why

官网仓库的协作说明要求每次开发都创建分支、提交、推送并等待远端 CI，导致本地需求自动扩大到公开交付。用户要求直接在本地完成工作。

## What Changes

- 在当前工作区完成开发、适用验证和 OpenSpec 归档，默认不操作分支、不拉取或提交，也不推送、创建 PR 或查询远端 CI。
- 仅在用户明确要求某项 Git 或远端操作时执行获准的步骤。保留远端合并和部署保护。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `change-workflow` 将本地验证和归档定义为默认交付边界，区分本地提交、远端交付与合并。

## Impact

更新 AGENTS.md、根目录开发说明及受限交付手册中冲突的要求。应用、依赖、GitHub 规则、工作流和部署行为保持不变。
