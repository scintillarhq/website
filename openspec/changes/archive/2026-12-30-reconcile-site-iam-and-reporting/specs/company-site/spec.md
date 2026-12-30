## MODIFIED Requirements

### Requirement: Customer sign-in through IAM

官网 SHALL 在构建时使用同一个已验证的 IAM 源生成客户登录链接和公开服务发现信息。六个页面在两种咨询模式下均保留四个主导航和既有咨询操作。官网 MUST NOT 提供公开注册、收集客户凭据或把客户引向员工控制台。

#### Scenario: A customer follows the link
- **WHEN** 配置了有效的 HTTPS 源，或非发布预览明确配置了本机回环 HTTP 源
- **THEN** 桌面和窄屏导航分别提供一个“客户登录”链接。即使禁用脚本，也能在当前标签页进入配置源的根路径，不附带来源、查询、片段或身份信息
- **AND** 公开目录如需列出该服务，使用相同的规范化源

#### Scenario: IAM is not configured
- **WHEN** 客户 IAM 源为空或未配置
- **THEN** 六个页面均隐藏客户登录，服务发现省略 IAM，站内咨询和旧版入口保持原有行为

#### Scenario: Invalid configuration
- **WHEN** 源含凭据、非根路径、查询、片段、不规范的主机或端口，采用非回环 HTTP 或不受支持的协议，或在发布模式使用回环地址或 HTTP
- **THEN** 页面构建和服务发现配置均拒绝该值，只指出出错的配置项

## REMOVED Requirements

### Requirement: 可配置的客户服务中心入口
**Reason**: 两个分支分别描述同一入口，合并为一条覆盖桌面、移动、键盘和无脚本的约定。
**Migration**: 继续使用原有的 `PUBLIC_IAM_ORIGIN`，遵循 Customer sign-in through IAM 的完整约定。
