# 参与官网开发

使用 [CI 指定的 Node.js](apps/inquiry-api/.nvmrc) 和配套 npm。所有应用在同一仓库，但各自维护依赖和锁文件。默认直接在当前工作区开发，保留已有分支和改动。先阅读[协作规则](AGENTS.md)，核对[架构与请求时序](docs/website-architecture.md)及适用的 [OpenSpec](openspec/specs/)。

## 按改动选择入口

| 任务 | 源码 | 首先验证 |
| --- | --- | --- |
| 导航、咨询入口、客户登录 | [站点组件](apps/web/src/components/)与[公开构建配置](apps/web/src/config/public-site.ts) | [配置用例](apps/web/test/site.test.mjs)与[浏览器导航](apps/inquiry-api/browser/navigation.mjs) |
| 登录、咨询管理、媒体发布 | [管理端请求入口](apps/admin/src/api.ts)组合各功能请求，[HTTP 层](apps/admin/src/http.ts)管理传输状态 | [管理端测试](apps/admin/test/api.test.mjs)，核对过期、取消和错误提示 |
| 咨询服务与接口契约 | [服务代码](apps/inquiry-api/src/)和[共享声明](apps/contracts/admin.d.ts) | [接口与业务用例](apps/inquiry-api/test/)，核对浏览器流程 |
| 本地工具或交付 | [本地工具](ops/local/README.md)、[受限部署手册](ops/restricted/README.md) | 在临时仓库运行 Python 测试，复核接收器的固定项目和部署影响 |

一次请求经过哪些层，就在相应边界测试输入、输出和失败后的状态。静态页只接收可公开的构建配置，管理端保持同源。客户登录的可选设置见[联调手册](apps/web/README.md#客户登录与本机联调)。

## 风格与职责

- 依照 [Google TypeScript 指南](https://google.github.io/styleguide/tsguide.html)给类型和动作取名，区分类型导入和运行时导入。共享声明只用于编译。新组件优先复用导航、按钮与设计变量。
- 遵循 Clean Code 的单一职责原则。例如页面决定呈现哪些状态，功能模块构造业务请求，传输层统一处理请求及错误。保留调用方需要的错误类型，避免向访客展示服务响应细节。
- [EditorConfig](.editorconfig) 对源码使用 UTF-8 和 LF。前端与 Node 脚本用两空格，运维脚本中的 Python 用四空格。Python 参考 [Google Python 指南](https://google.github.io/styleguide/pyguide.html)。避免批量重排无关文件。

## 在干净副本验证

以下命令从仓库根目录开始。准备独立的 Chrome Headless Shell 并配置 `CHROME_HEADLESS_SHELL`。发布演练需要生成合成视频，务必使用没有本机私有视频的干净副本。

```sh
npm ci --prefix apps/web
npm ci --prefix apps/admin
npm ci --prefix apps/inquiry-api
npm --prefix apps/web test
npm --prefix apps/admin run check
python3 -B -m unittest discover -s ops/local -v
cd apps/inquiry-api
node ../../ops/restricted/fixture.cjs
npm run release
cd ../..
python3 -B -m unittest discover -s ops/restricted -v
git diff --check
```

[咨询服务说明](apps/inquiry-api/README.md)列出单独复验命令。演练验证两种咨询方式、登录预览、浏览器流程及制品。接收器约定的运行时、依赖、存储和媒体位置需要独立兼容方案。不要提交本地库、客户详情、凭据、原始日志或私有素材。

## 完成本地验证

按[协作规则](AGENTS.md)完成本地检查和 OpenSpec 归档，说明修改及验证结果。默认不新建或切换分支、不拉取更新、不暂存、提交、推送、创建 PR 或查询远端 CI。用户只要求本地提交时，核对暂存范围和 `git diff --cached --check` 后提交指定内容。

仅在明确要求远端交付时，按[受限交付手册](ops/restricted/README.md)准备主题分支和面向 `master` 的 PR，核对必需检查。合并仍需单独授权。
