# Scintillar 官网

[![master 检查与受限站部署](https://github.com/scintillarhq/website/actions/workflows/restricted.yml/badge.svg?branch=master&event=push)](https://github.com/scintillarhq/website/actions/workflows/restricted.yml?query=branch%3Amaster+event%3Apush)

本仓库包含 [Scintillar 官网](https://www.scintillar.cn)、访客咨询服务和内部管理中心。访客通过官网提交咨询，团队在管理中心跟进。

[官网与咨询管理产品白皮书](docs/product-whitepaper.md)介绍访客收件、销售分派、客户关联与试点验收。

[总体设计、接口与用例时序图](docs/website-architecture.md) · [查看 PR 检查](https://github.com/scintillarhq/website/actions/workflows/restricted.yml?query=event%3Apull_request) · [部署与回退](ops/restricted/README.md) · [协作规则](AGENTS.md)

## 本地预览官网

使用 [CI 固定的 Node.js 版本](apps/inquiry-api/.nvmrc) 和随附的 npm。在仓库根目录运行以下命令，打开终端显示的本地地址。

```sh
npm ci --prefix apps/web
npm run dev --prefix apps/web -- --background
```

预览结束后运行 `npm run dev --prefix apps/web -- stop`。构建和测试命令见[官网开发指南](apps/web/README.md)。

首屏视频单独交付。如需预览视频，将已授权的文件放在 `apps/web/public/videos/hero.mp4`。请勿提交私有媒体、客户数据、导出文件或密钥。

需要联调咨询表单和后台时，按[咨询服务指南](apps/inquiry-api/README.md)安装三个应用的依赖、初始化本地数据并启动同源服务。运行浏览器测试前，确认 `CHROME_HEADLESS_SHELL` 指向独立的 Chrome Headless Shell。

要联调客户服务中心，在官网构建时设置 `PUBLIC_IAM_ORIGIN`，参见[客户登录与本机联调](apps/web/README.md#客户登录与本机联调)。默认隐藏该入口。客户身份由 IAM 管理，官网管理中心仍使用原有的同源会话。

## 代码导航

准备修改时，按[贡献指南](CONTRIBUTING.md)选择实现目录、回归命令和交付步骤。

| 目录 | 主要用途 |
| --- | --- |
| [apps/web](apps/web/) | Astro 和 Tailwind 官网页面、组件与静态资源 |
| [apps/admin](apps/admin/README.md) | React 管理中心，按登录、咨询与媒体划分界面和请求 |
| [apps/contracts](apps/contracts/) | 管理中心和服务共用的接口类型，只参与编译 |
| [apps/inquiry-api](apps/inquiry-api/) | Node.js 服务、SQLite 存储、应用测试和发布演练，详见[模块导航](apps/inquiry-api/README.md#模块导航) |
| [openspec](openspec/) | 功能规格、变更计划与归档 |
| [ops/restricted](ops/restricted/) | 受限站打包、部署与验收 |
| [ops/local](ops/local/README.md) | 本地分支清理工具 |

## 本地测试报告

原始报告按需写到仓库根目录的 `docs/reports/`，Git 会忽略该目录。压测和资源测量使用 `benchmarks/`，自动化测试使用 `tests/`，覆盖率使用 `coverage/`，测试截图使用 `screenshots/`。各类别下按应用分目录。新检出没有这些文件也可正常开发。

[生成咨询服务报告](apps/inquiry-api/README.md#本地测试报告) · [查阅正式验收记录](apps/inquiry-api/VERIFICATION.md)

测试源码、视觉基准、正式文档和 OpenSpec 验收结论继续纳入版本管理。仅用合成数据复测，勿将原始报告加入 Git、发布包或公开附件。

## 提交与交付

默认直接在当前工作区按 [OpenSpec 流程](AGENTS.md#openspec)完成开发、本地验证和归档。无需新建分支、拉取远端、提交、推送、创建 PR 或检查远端 CI。

仅在用户明确要求远端交付时，按[协作规则](AGENTS.md)使用主题分支，向 `master` 提交 PR。远端检查和合并保护如下。

| 阶段 | 如何确认结果 |
| --- | --- |
| PR 创建或更新 | 在该 PR 的 **Checks** 查看最新提交的 **Website CI**。检查涵盖类型、应用测试、站点构建、浏览器测试、敏感文件扫描和打包校验。失败时修复并重新推送。此阶段跳过 **deliver**。 |
| 获准合并且检查通过后 | 合并到 `master` 后，在 [Actions](https://github.com/scintillarhq/website/actions/workflows/restricted.yml) 找到合并后的提交 SHA。**Website CI** 和 **deliver** 均成功，才算交付到受限站。公网生产站保持不变。 |

页首徽章显示 `master` 推送触发的[工作流](.github/workflows/restricted.yml)整体状态。核对某次交付时，请以对应 SHA 的任务结果为准。
