## ADDED Requirements

### Requirement: 本地原始报告与正式验收材料分开管理
仓库 SHALL 将本机生成的原始压测、自动化测试、覆盖率和测试截图按需写入 `docs/reports/` 下的 `benchmarks/`、`tests/`、`coverage/` 和 `screenshots/`，由根目录 Git 忽略规则排除该树。测试源码、视觉基准、正式文档和 OpenSpec 验收结论继续纳入版本管理。

#### Scenario: 新检出和本地复测
- **WHEN** 新检出的仓库中没有任何本地报告
- **THEN** 正式文档导航依然可用，复测按需创建报告目录，生成的原件不会成为待提交文件

#### Scenario: 发布演练和验收
- **WHEN** 运行官网发布演练
- **THEN** 检查程序从统一目录核对测试文本和资源峰值，缺少必需文件或发现敏感输出时拒绝交付，演练包与部署包均不含原始报告和测试截图
