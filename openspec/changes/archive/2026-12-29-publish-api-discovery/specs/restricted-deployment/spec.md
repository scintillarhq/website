## ADDED Requirements

### Requirement: 仅接纳官网发现文件

受限交付 SHALL 要求站点的 llms.txt、openapi.json 和 .well-known/api-catalog 三个精确路径，不扩大隐藏路径或任意扩展名范围。接收器 SHALL 保留原有包校验、健康检查与回退约束。

#### Scenario: 缺少或伪造文件
- **WHEN** 发现文件缺失、摘要有误或包引入其他隐藏路径
- **THEN** 在切换前拒绝该包

#### Scenario: 兼容回退
- **WHEN** 新版在预览站的发现正文或媒体类型有误
- **THEN** 健康检查失败，可以回退到尚无发现文件的旧基线
