## ADDED Requirements

### Requirement: 按实际开放接口发布服务发现

官网 SHALL 通过匿名 GET 提供 /llms.txt Markdown 索引、/openapi.json OpenAPI 描述和 /.well-known/api-catalog 目录。目录 SHALL 使用 application/linkset+json，每个服务使用绝对 anchor、service-doc、service-desc，外部 IAM 与数据资产服务仅使用可信公开源配置。文档 SHALL 说明访客例外、人员和机器凭据边界，排除内部接口、凭据和业务记录。

#### Scenario: 站内咨询模式
- **WHEN** 使用站内表单且配置 IAM 与数据资产服务
- **THEN** 公开索引和目录列出三项服务，本站 OpenAPI 列出发现路径与匿名咨询的来源、字段、限制、权限、响应及错误

#### Scenario: 旧版和未配置的服务
- **WHEN** 构建旧版站点并未配置外部服务
- **THEN** 目录只包含本站，文档不声明站内咨询接口，旧版预览不接受该请求

#### Scenario: 不可信配置或请求头
- **WHEN** 配置非源地址、不安全的外部 HTTP 或发布时的回环地址，或请求带有任意 Host
- **THEN** 无效配置被拒，文档地址不从请求推导

### Requirement: 接口维护同步与可执行检查

项目 SHALL 明确接口增删改须同步公开描述、索引、目录、相关说明与测试。常规检查 SHALL 核对路由方法、公开权限、响应媒体类型、文档引用和敏感信息。

#### Scenario: 运行例行检查
- **WHEN** 接口与文档不同步、访问范围改变、链接失效或发现文件混入敏感内容
- **THEN** 检查失败，要求核查实现和全部发现材料
