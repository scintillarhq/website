## Why

贡献者需要从一处判断改动属于静态站、管理端、咨询服务还是运维脚本，避免将开发目录布局带入固定的交付目录。

## What Changes

- 在根目录提供 `CONTRIBUTING.md`，从根 README 链接。说明 Astro 网站、React 管理端、Fastify 服务、测试和运维脚本的归属和复验方法。
- 提供仓库级 `.editorconfig`，使常见编辑器对新文件采用一致的基本格式。TypeScript、Astro、React 和 Node 脚本使用两空格，Python 工具使用四空格。
- 结合现有工具解释 Google 风格和 Clean Code 如何应用于命名、模块边界、错误处理及测试。

## Capabilities

### New Capabilities

- `repository-conventions` 维护网站多应用仓库的贡献入口与可验证的编辑约定。

### Modified Capabilities

无。

## Impact

范围为 `.editorconfig`、`CONTRIBUTING.md`、`README.md`。保留应用运行时、锁文件、工作流和受限部署契约。不批量改写历史文件，不引入运行依赖。
