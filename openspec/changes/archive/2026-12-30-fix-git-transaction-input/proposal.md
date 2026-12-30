## Why

Windows 运行网站随附的本地分支工具测试时，Git 拒绝了原本合规的事务。相同测试在 Linux 通过。开发者需要在本机核对预览、压缩合并和并发保护，不应受平台文本换行方式的影响。

## What Changes

- 在各平台以相同的字节格式向 Git 提交已有的引用事务，保持原有核验条件和错误处理。
- 为事务输入和校验失败时的保留行为补充回归测试，隔离临时仓库的 Git 配置。
- 说明如何在一次性测试仓库中验证，保留 macOS 安装边界。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `local-branch-cleanup` 明确事务在不同平台的执行结果及校验失败时的行为。

## Impact

限于 `ops/local` 的命令适配、测试与使用说明。沿用 Git 和 Python 标准库。安装程序、计划任务、分支资格和远端操作保持原样。验收只操作自动创建的合成仓库。
