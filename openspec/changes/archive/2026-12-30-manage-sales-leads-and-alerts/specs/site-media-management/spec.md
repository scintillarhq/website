## MODIFIED Requirements

### Requirement: Online media authorization

每项媒体业务 SHALL 使用 website 员工会话并在线核实具体资源的媒体读取、上传或发布权限。仅媒体员工可独立建立后台会话，销售分派与通知管理均不隐含媒体权限。

#### Scenario: Revoked during processing
- **WHEN** 上传处理期间权限过期或撤销
- **THEN** 拒绝持久化、清除临时文件且不改变活动版本

#### Scenario: Separate media actions
- **WHEN** 仅有销售权限或仅有媒体读取权限的员工尝试上传、发布或回退
- **THEN** 拒绝操作且不改已发布文件

#### Scenario: 仅媒体入口
- **WHEN** 仅持媒体读取权限的员工登录管理中心
- **THEN** 可访问获准的媒体列表，不能获取销售计数、客户记录、询盘详情或通知设置
