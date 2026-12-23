# 代码验收与上线交接

本次执行范围为 build-inquiry-management。仅在 Windows 本地演练，生产上线需单独验收。沿用已验收的四个主页面、中文导航、品牌样式与独立授权视频。

| 交付项 | 验收结果 |
| --- | --- |
| 演练包 | `apps/inquiry-api/release/packages/rehearsal-a144004a4157140a/`，production=false，禁止上线 |
| 摘要 | SHA256SUMS 的 SHA-256 为 `6f94ed25090a219d663c2253bd4f3990bd45e042a3afae54b92863b727982967`，打包后另用 PowerShell 复核 74 个文件及清单，全部一致 |
| 运行环境 | Node.js 22.23.5，SQLite 结构版本 3，系统 FFmpeg 与 FFprobe，独立服务和管理站，三套 npm 锁文件 |
| 重现 | 干净目录重新安装并通过类型检查、构建、15 项 Node 测试及 3 组浏览器测试。最终演练打包再次全部通过 |
| 媒体 | 11 个可管理文件，18 处引用。独立 hero.mp4 为 9456926 字节。初始素材和摘要见包内 meta/material.json |
| 边界检查 | 扫描 353 个仓库路径、95 个客户端文件和测试文本。未发现命中限制规则的交付物。未将运行库、截图、视频和打包目录纳入 Git |
| 资源 | 最终浏览器验收中承载服务的 Node 测试进程峰值 RSS 为 284952 KiB，约 278 MiB。其他进程、生产负载和带宽另测 |

[运行手册与接口契约](../../../../apps/inquiry-api/README.md)及[测试与审查记录](../../../../apps/inquiry-api/VERIFICATION.md)随包提供。可运行 `npm run release` 重新生成本地演练交付物，版本由实际内容决定。未接触正式飞书记录、服务器或付费资源。上线前仍需核验正式隐私文案、保留期限、备案信息、成员授权、机外备份和回退包。

后续[独立收件版本验收](../2026-12-20-release-standalone-inquiries/verification.md)确认站内提交只保存一条记录，静态回退使用公司邮箱，新咨询不排队外发，历史通知不补发。
