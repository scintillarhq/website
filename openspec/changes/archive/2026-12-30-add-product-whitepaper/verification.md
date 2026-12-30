# Scintillar 官网与咨询管理产品白皮书验收

## 业务核对

- 以同一家企业两位联系人为例，按 `apps/web/src/pages/inquiry/index.astro`、`apps/inquiry-api/src/inbox.ts` 区分原样重试与独立提交。核实邮箱版、入口与咨询方向、同意记录、无公开查单和客户登录的边界。
- 对照 `inquiry-list.ts`、`inquiry-record.ts`、`customers.ts` 和销售规格，复核不同视图可重叠、无到期时间不会逾期、记录转交和客户关联。按网站架构核对通知默认关闭、未知结果对账、整套媒体回退和删除决定重放。
- 仓库首页与白皮书的 28 个本地链接及锚点均有效。核对原工作副本，首页只追加白皮书入口，未改页面、服务或配置。

## 适用验证

在隔离目录编译咨询服务，使用本地 Node.js 24.22.3 运行 `node --test --test-concurrency=1 test/inbox.test.mjs test/sales.test.mjs`。首次恢复演练缺少临时媒体，补齐合成图片与项目演练片后原样复跑，16 项全部通过。未访问真实网关或业务资料。该补充检查未使用发布锁定的 Node.js 22.23.5，未执行整站构建、浏览器和发布演练。

## 归档核对

`docs/product-whitepaper.md` 已按设计提供场景、职责分界、限制、验收方法及阅读入口。通过 Markdown 解析核对标题、表格、相对路径和章节，`git diff --check` 通过。仅维护文档，不改变产品行为，工作流确认 `skip_specs: true`，无增量需要同步。严格校验通过，无遗留阻断。
