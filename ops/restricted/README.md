# 官网 PR 检查与受限站自动部署

日常开发默认在当前工作区完成本地验证和 OpenSpec 归档，无需推送、创建 PR 或查看远端 CI。下述 PR、合并与部署步骤仅在用户明确要求相应远端交付时适用。

向 `master` 交付时从功能分支发起 PR。GitHub 要求分支跟上最新的 `master`，且 GitHub Actions 的 **Website CI** 通过。有合并权限的作者可以自行合并。合并后在 [Actions](https://github.com/scintillarhq/website/actions/workflows/restricted.yml) 核对实际合并提交的 SHA，**Website CI** 和 **deliver** 均成功才算交付到受限站。公网生产站保持原状。

| 事件 | Website CI | 上传与交付 |
|---|---|---|
| 打开、更新、重新打开 PR，或将目标分支改为 `master` | 验证模拟合并结果，包括仅改文档的 PR。同一个 PR 更新时取消过期构建 | 跳过，不读取部署密钥 |
| 关闭 PR 未合并，或只推送普通分支 | 不触发新的运行 | 无 |
| 合并使 `master` 更新 | 重新验证实际提交，上传此次构建的包 | 仅当前主分支版本可交付，串行执行 |

两次构建均安装三个锁文件指定的依赖，执行类型检查、应用测试、双版本站点构建、Playwright、敏感文件扫描、接收端测试和打包校验。构建只有仓库读取权限。交付任务不签出代码，独立核对包摘要、提交号、当前主分支和主机身份。接收端检查服务就绪、六个页面、后台隔离和视频分段响应后才返回成功。

## 明确授权远端交付后用 Codex 创建或更新 PR

1. 在干净工作区先执行 `git fetch origin`，再从 `origin/master` 创建 `codex/<主题>` 分支，按 [AGENTS.md](../../AGENTS.md) 完成 OpenSpec 流程。让 Codex 把验证结果、影响范围和回退方式写进 PR。
2. 推送功能分支并创建 PR。用 `gh pr checks --watch` 查看结果。分支落后时用 GitHub 的 **Update branch** 或合入最新 `origin/master`，解决冲突并重新验证。避免在提交、PR 标题与合并消息中加入 [跳过 CI 的指令](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs)。
3. 复核最终差异。已连接仓库时可在 PR 评论中使用 `@codex review`，也可在 [Codex 审查设置](https://chatgpt.com/settings/code-review) 为本仓库启用自动审查。[Codex 审查](https://learn.chatgpt.com/docs/third-party/github) 参考仓库中的 Code Review Rules。此功能单独授权，未设为必选检查。公开 PR 的构建无需 OpenAI API 密钥。
4. 仅在用户明确授权合并后按受保护流程合并。用 `gh run list --workflow restricted.yml --event push --branch master --limit 5` 找到对应的运行，再用 `gh run watch <运行编号> --exit-status` 查看结果。若检查失败，让 Codex 阅读失败步骤并在原 PR 修复，已合并的改动另开修复 PR。

### 为什么这样分工

| 方式 | 本仓库的选择 | 原因 |
|---|---|---|
| Codex 本地开发与排障 | 默认使用 | 在当前工作区复现、修复、验证并归档。远端交付另行授权。无需让 CI 拥有仓库写权限。 |
| [Codex GitHub 审查](https://learn.chatgpt.com/docs/third-party/github) | 按需开启 | 适合关注隐私、权限边界和主机兼容性等需要判断的风险。按需审查不会让模型配额或响应时间阻塞合并。 |
| [Codex GitHub Action](https://learn.chatgpt.com/docs/github-action) | 暂不接入 | 自定义提示、自动补丁等需要额外凭据与权限隔离。若后续引入，应独立评估 API 用量，避免向不受信任的 PR 代码提供凭据。 |
| [GitHub 规则集](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) 与 Actions | 强制执行 | 由 GitHub 限制合并。无论作者使用哪个开发工具，都执行相同的发布验证。 |

排障时可直接交给 Codex 这样的任务，替换 PR 编号即可。

> 检查 PR #123 最近一次 Website CI 失败的步骤，在原分支复现并修复，补充回归测试，推送后确认检查结果。不要合并，不要输出密钥、客户数据或完整原始日志。

## 维护主分支规则

[规则集配置](master-ruleset.json) 对应 [GitHub Rulesets](https://github.com/scintillarhq/website/settings/rules)。它只匹配 `refs/heads/master`，要求 PR、最新基线、指定来源的检查，禁止强推和删除，管理员同样受约束。**提交 JSON 不会更新 GitHub 设置**。审批数为零，合并权限仍取决于仓库角色。特别留意工作流和发布脚本的改动，有写入权限的作者可自行合并这些文件。

使用以下只读命令核对[生效规则](https://docs.github.com/en/rest/repos/rules#get-rules-for-a-branch)及部署环境。预期检查来源为 GitHub Actions 应用 `15368`，环境仅允许 `master` 分支。

```bash
gh api repos/scintillarhq/website/rules/branches/master
gh api repos/scintillarhq/website/rulesets
gh api repos/scintillarhq/website/environments/scin-restricted/deployment-branch-policies
```

首次配置时，管理员先在真实 PR 核验检查名和来源，确认没有同名规则后，执行 `gh api --method POST repos/scintillarhq/website/rulesets --input ops/restricted/master-ruleset.json`。后续经授权更新时，先按 ID 读取现有配置并比较差异，避免覆盖额外规则。检查改名应先同时产生新旧检查，在 GitHub 更新规则后再清理旧名。工作流文件路径须保持稳定，接收端依赖递增的运行序号。

[PR 触发器](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request) 使用合并结果。禁止将不受信任的 PR 代码带入特权工作流，参见 [GitHub Actions 安全指南](https://docs.github.com/en/actions/reference/security/secure-use)。加入合并队列前需先支持 `merge_group` 检查。

## 变更范围

- 云端使用官方 npm 源、三个锁文件、固定 Node 版和 Chrome。本机 Playwright 优先使用 `CHROME_HEADLESS_SHELL` 指向的独立浏览器。macOS 未设置时使用 `$HOME/.local/share/codex-web-tests/current/chrome-headless-shell`。公开仓库不保存首屏影片，干净构建时用 FFmpeg 生成四秒测试片。只在没有母片的临时工作区执行 `fixture.cjs`。
- 发布包只带页面、管理端、服务代码及校验信息，不含业务库、密钥、影片和管理后台维护的媒体。受限站沿用主机独立库、已核验的授权素材、解码器和运行依赖。上传的视频及图片通过后台「媒体管理」发布。
- 修改服务依赖、运行时、存储实现或媒体位置时需先兼容性复核并更新主机基线。重点检查 `apps/inquiry-api/` 下的 `package.json`、`package-lock.json`、`.nvmrc` 和 `src/store.ts`、`src/slots.ts` 的编译结果。PR 只做本地包验证，主机仍会拒绝与基线不兼容的包。主机安装脚本和服务配置不随应用包更新。自动部署不修改正式域名、证书或公网入口。
- 仅 `scin-restricted` 环境供投递使用。只允许名为 `master` 的分支。环境中保管 `SCIN_STAGE_KEY`、`SCIN_STAGE_HOST`、`SCIN_STAGE_HOST_KEY`。最后一项必须通过独立的可信控制台核对。维护者应审查所有影响工作流和主分支写权限的变更。

## 首次安装与核验

1. 核对 `receiver.py` 和 `install.sh` 的既有受限版本、两份服务单元、状态目录、回环端口和磁盘余量。先做可恢复的状态快照。仅在匹配的 Ubuntu 主机上安装。
2. 生成专用 Ed25519 密钥，私钥通过环境密钥存储，服务器只放公钥。将不带注释的单行公钥命名为 `stage.pub`，与核验过的工具放到独立、受保护的安装目录。由运维人员执行一次 `bash install.sh`。无需新增公网监听或配置管理员密钥。
3. 受限用户只接受固定探测或有界投递。主机本地套接字串行接收，拒绝未知路径、错误摘要、旧序号和非预览包。检查 `systemctl is-active scin-drop.socket scin-stage scin-proxy scin-stage-check.timer`、当前指针下的 `receipt.json` 和受限站健康状态。验收时复核公网原站指针和内容。
4. 先生成本地演练包，再从仓库根目录运行 `python3 -B -m unittest discover -s ops/restricted -v`。Linux 执行全部测试，Windows 跳过依赖 Linux 目录链接的 2 项，交付必须通过 Linux 检查。

## 发现文档兼容性

上线前须另行审查并更新接收器和静态代理。旧接收器会拒收含新路径的包。新包必须包含 `site/llms.txt`、`site/openapi.json`、`site/.well-known/api-catalog`，代理精确提供对应的站点根路径，分别返回 `text/plain`、`application/json`、`application/linkset+json`。仅放行这一个隐藏路径，避免把其他隐藏文件、管理域或鉴权接口暴露给访客。新包健康检查核对三者的正文和响应类型，无这些文件的旧基线仍可回退。

演练构建只读取用于公开展示的仓库变量 `RESTRICTED_SITE_ORIGIN`、`RESTRICTED_IAM_ORIGIN` 和 `RESTRICTED_OBJECTSTORE_ORIGIN`，分别对应[官网配置](../../apps/web/README.md#服务发现)中的三个源。默认值为受限主机自检入口 `http://localhost:14177`，外部服务默认省略。禁止在这些变量中存放私有域名、凭据或客户信息。核实目标站点源与反向代理一致。涉及域名、端口或模式的调整需重新生成并验证文档。仓库中的主机侧改动不会自动安装。

## 故障处理

- PR 检查一直等待时，先排查合并冲突、外部贡献者运行审批、跳过 CI 的提交指令和检查名称。若合并消息带有跳过指令导致没有主分支运行，须通过新的修复 PR 触发发布，重跑 PR 检查无法交付。网络中断可重跑仍是最新主分支的工作流。若同一运行已经交付，会复验健康状态。不要通过重跑旧提交降级。需要撤销改动时，从最新主分支创建回退分支，提交 revert 并走完整 PR 流程。
- 暂停时先禁用这条工作流，等待正在交付的任务结束，再停用 `scin-drop.socket`。紧急撤权时同步撤除专用公钥并删除对应环境私钥。不得更改管理员 SSH 配置。
- 自动切换失败会还原旧指针并再次重启受限服务。若进程意外中断或仍失败，保持暂停，核实 `auto/previous` 及其发布摘要，将 `auto/current` 原子切回可信版本，重启 `scin-stage` 与 `scin-proxy`，复核就绪、六页、后台隔离、视频 206 和巡检。禁止回滚数据库或媒体目录。日常回退优先用新提交撤销代码改动。
- 主机保留已交付版本用于回退，定期检查磁盘和旧版本，低于 6 GiB 可用空间停止接收。不得移除基线、巡检依赖、当前或回退目标。

## 正式域名放行后的接入

当前使用 GitHub Actions 的 push 事件。备案放行并核实证书后再配置仓库原生 HTTPS Webhook。保持 TLS 校验，订阅 push，用独立密钥核验原始请求体的 HMAC-SHA256，限制仓库标识和 master 分支，按投递标识及提交去重，及时回应后排队。验证错误签名、重放、过期提交与故障回退。切换时只保留一条部署触发路径。生产使用独立配置和验收流程。

## schema 4 和受限站基线

受限站演练只使用合成资料、模拟网关、演练影片及私有入口，不能启用正式通道。现有主机务必同步更新服务单元，增加 `UnsetEnvironment=ALERT_APPROVED ALERT_GATEWAY_SOCKET ALERT_ENVIRONMENT`，不得配置生产号码密钥、云凭据或真实供应商。复核受限账号无网关套接字权限。安装脚本只适合全新主机，已运行的主机须按变更窗口核对单元差异。

1. 停止自动接收并冻结写入。核验旧服务、受限代理、旧版库和删除日志。用匹配旧版的工具备份，保留原只读副本、素材、原接收器与回退指针，先在隔离副本验证恢复。主机初次升级不能依赖自动投递。已授权维护人员在隔离目录核对新版包、Node 固定版本、依赖锁和运行清单。
2. 在服务目录用 `node dist/ops.js preflight` 确认旧库版本、磁盘余量、完整性和外键。仅对备份副本演练 `node dist/ops.js migrate`，复核 schema 4、原询盘编号、跟进、历史投递、11 个文件及 18 处引用。旧负责人必须进入人工复核，不得按姓名继承。迁移前后盘点客户、联系人、关联、提醒及媒体数量，确认旧账号、旧会话不能放行。测试预检失败、事务中断及重复执行。
3. 更新接收器及已审核主机基线。`FIXED` 包含 service 下的 package.json、package-lock.json、.nvmrc 和 dist 中的 store.js、sales-schema.js、slots.js。任何变更须重新人工核验。旧基线或 schema 3 不能接收新版包，禁止自动改写基线、绕过摘要或重用不匹配的依赖。确认服务与代理先通过就绪及负向路径检查，再恢复受限站自动交付。
4. 授权升级若在恢复写入前失败，保持停写，用经核实且互相兼容的旧程序、库和媒体副本还原原站。恢复写入后只允许同 schema 且已经验证兼容的版本回退，保留最新业务数据、媒体和删除日志。不能让 schema 3 服务访问新版库。未确认兼容时停止写入和投递，切至纯邮箱应急站。通过对账和修复恢复服务。

## 官网切换与旧渠道退役

受限站成功与公网发布独立。以下检查只在获得对应授权后执行。用不含链接参数、号码或客户资料的记录留存核准人、版本、时间、数量和核验结论。

| 原四页八处入口 | 来源键 | 站内版与应急版目标 |
| --- | --- | --- |
| 首页、产品、团队、联系页头 | header-index、header-products、header-tech、header-about | 站内版进入 `/inquiry/?from=来源键`。应急版均使用销售邮箱 |
| 首页首屏、工业智能体概览、手机中框检测、联系正文 | home、overview、scene、contact | 同上 |

另核对咨询和隐私页头的 header-inquiry、header-privacy，以及新增平台入口 data-management。直接访问使用 direct。保留所有既有来源，禁止外部表单和历史群通知。两版均确认客户登录仅到已核准 IAM 业务根地址，无来源、无自助开户或后台链接。

1. 联验六页与两个产品锚点。桌面、手机、键盘和无脚本环境检查邮箱、告知版本、默认未同意、来源和方向。验证模拟提交、响应遗失后重试、同一编号、内部收件、唯一指定值班员工模拟提醒、分派和到期跟进。真实渠道必须保持关闭。核对匿名访客不能访问管理业务，管理站未登录只能进入登录流程。
2. 清点旧依赖及归属。与旧表单负责人确认历史资料是否需要、是否获准迁移及保留期限。无资料记录零迁移。有授权的受控 CSV 仅在隔离目录用 `preview-import` 预检，以同一来源表 ID 和 record_id 执行全量。新增、跳过和异常之和必须等于总量。保留原提交时间，无核实同意不补写，不自动并档、投递或开户。异常记录未核对前不得删除旧数据。
3. 复核生产独立包和备案、证书、影片及素材权利、隐私、保留期限、主机余量、备份恢复、管理站访问限制、IAM 回调和正式值守人。确认新旧发送端均暂停，冻结变更。另行取得正式切换和旧渠道停用授权后，关闭旧分享链接和外部表单收件，核对冻结时刻并导出末次增量，按同样规则对账，确认已收到的记录全部可追溯。
4. 对旧渠道逐项停用并核验。撤除表单嵌入与短链接，停用机器人、群投递、Webhook 和回调，停止定时任务及双向同步，隔离旧队列与死信，禁止消费和重放。撤销权限并轮换或吊销旧凭据，清理环境注入、部署模板及恢复脚本。核对停用状态和无新增请求，保留受控历史对账记录。岗位无权操作某一外部系统时保持切换阻断，不能以本地测试代替停用证明。
5. 站内版切换后清除旧 HTML、静态代理和 CDN 缓存，分别从源站、边缘及移动菜单复核上述入口、媒体、回执、私有路径、OpenAPI、llms.txt 和服务目录及实际响应类型。核对后台收到记录，旧渠道没有新请求。真实内部短信仅在独立批准并完成网关、签名、模板、配额、员工号码和供应商对账验收之后，按[受控步骤](../../apps/inquiry-api/README.md#内部待办提醒)单独启用。
6. 回执、收件、权限、静态内容、依赖或对账有误时，暂停任务、确认在途结果，设置 `INQUIRY_WRITES=off` 并重启，核验 503 后关闭访客写路由。切换同批 `legacy` 静态站和三份发现文件，核对全部联系入口只发起邮箱操作，预览 API 不再受理提交。保留全部确认的咨询、媒体、删除日志与受限管理能力，核对应急期间收到的邮件。不得恢复旧表单、机器人、同步、队列或凭据。修复、复验和重新批准后才恢复收件。
