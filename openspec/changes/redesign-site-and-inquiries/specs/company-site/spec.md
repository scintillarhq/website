## MODIFIED Requirements

### Requirement: Multi-page Chinese site structure

官网 SHALL 使用中文导航「首页」「产品与服务」「关于我们」「联系我们」，分别保留 `/`、`/products/`、`/tech/`、`/about/`。另保留 `/inquiry/` 和 `/privacy/`，客户登录和业务咨询独立于主导航。所有页面 SHALL 保留移动菜单、地址可直接访问及可索引的静态正文。

#### Scenario: Visitor uses primary navigation
- **WHEN** 访客使用任一主页面的桌面或移动导航
- **THEN** 四个入口按指定名称和顺序展示，旧产品链接仍打开产品与服务，两项服务均可到达

#### Scenario: Excluded sections are absent
- **WHEN** 查看页首与页脚导航
- **THEN** 不新增解决方案、加入我们、自助开户、员工管理等入口

### Requirement: Homepage brand attraction without project specifics

首页 SHALL 使用全幅工业影片和海报、星提莱尔品牌及现有定位「全球领先的工业 AI 智能体公司」，用简短文案连接工业质检和数据管理。首屏 SHALL 提供「给我们留言」和「了解产品与服务」。后续至少两个完整展示区分别介绍工业智能体和数据管理平台，均有可直接到达的产品内容。

#### Scenario: Homepage communicates identity in one viewport
- **WHEN** 首次进入首页或影片无法播放
- **THEN** 首屏仍清晰呈现品牌、定位、业务价值和两个入口，不放具体项目、性能数字、团队履历或已停用的成本宣传语

#### Scenario: Homepage primary CTA opens inquiry form when configured
- **WHEN** 在站内版选择「给我们留言」
- **THEN** 打开本站咨询页并保留首页来源，另一个入口打开服务总览

#### Scenario: Homepage excludes heavy conversion chrome
- **WHEN** 浏览首页
- **THEN** 不出现聊天弹窗、试用浮栏、热线挂件、企微二维码或虚构背书

#### Scenario: Homepage has multi-stage visual density
- **WHEN** 访客滚动首屏以下区域
- **THEN** 能分别辨认工业智能体的感知、判断、产线协同流程和数据管理平台的图像归集、标注与数据集管理，各有独立图示和入口

### Requirement: Product service page for appearance defect platform

产品与服务页 SHALL 并列提供工业智能体和数据管理平台的可定位章节，说明适用对象、工作内容和咨询路径。工业智能体保留研发中的手机中框外观缺陷检测场景。数据管理平台 SHALL 说明面向已开通企业的产品、图像、标注和数据集管理，不承诺未交付功能。

#### Scenario: Platform and first scene are visible
- **WHEN** 进入产品页或直接访问两项产品的锚点
- **THEN** 能从总览分别定位图文说明、场景和咨询入口，手机中框检测仍属于工业智能体，数据管理平台有独立标题和工作流程

#### Scenario: Sales-only metrics stay off the site
- **WHEN** 访客查看任一场景
- **THEN** 不展示销售专用指标、虚构客户、认证或案例结果，研发内容不标作已投产，不以旧产品别名替代工业智能体

### Requirement: Industrial agent pipeline system visual

首页和产品与服务页的工业智能体章节 SHALL 共享完整的感知、判断、产线协同图示。数据管理平台另用无客户数据的示意图展示从导入到导出的流程，禁止用空白占位卡、虚构性能或未授权素材。

#### Scenario: Homepage system stage uses pipeline surface
- **WHEN** 查看工业智能体展示区
- **THEN** 图文一致，体现采集、缺陷判断和产线交接，无弹窗或伪造结果

#### Scenario: 智能体 overview uses the same pipeline surface
- **WHEN** 进入产品与服务页
- **THEN** 工业智能体延续首页三阶段图示，访客能将其与数据管理平台的操作示意清晰区分

### Requirement: Explore the inspection workflow

首页和产品与服务页 SHALL 支持触摸与键盘切换感知、判断和产线协同，保留无脚本说明与链接。

#### Scenario: An inspection phase is selected
- **WHEN** 切换阶段
- **THEN** 选中状态、说明和示意一致，不暗示实际客户部署或实测结果

#### Scenario: Compact screen
- **WHEN** 手机访问六个页面
- **THEN** 导航、场景控制、两项产品、联系和表单无需横向滚动

### Requirement: Company contact entry points

站内版 SHALL 将所有业务咨询引导到自有表单，静态应急版只提供公司邮箱。旧外部表单配置、页面跳转和飞书通知 MUST 始终失效。

#### Scenario: Static fallback
- **WHEN** 选择静态应急版本或独立静态预览未指定收件模式，即使留有旧表单地址
- **THEN** 所有咨询入口使用 sales@scintillar.cn，四个主页面和邮箱链接无需应用服务即可访问，表单不可提交

### Requirement: Configurable inquiry entry points

官网 SHALL 覆盖六页页头、首页首屏、工业智能体概览、检测场景、数据管理平台和联系页的咨询入口。页脚和联系页保留销售邮箱。来源与咨询方向分开保存，不传递原页面参数或个人资料。

#### Scenario: On-site collection selected with a legacy URL still present
- **WHEN** 从任一入口进入站内咨询，即使部署曾设置旧表单地址
- **THEN** 页面只进入本站表单，按已知来源预选方向，改选后保留原来源，未知来源视为直接访问

### Requirement: Accessible on-site inquiry experience

官网 SHALL 提供全新中文原生表单，姓名、公司、有效电话或邮箱和主动同意当前隐私告知为必填，行业、方向、留言选填。方向包括工业智能体、手机中框外观缺陷检测、数据管理平台、商务合作、其他。告知 SHALL 说明运营方、处理目的和方式、范围、保存期限、联系与权利请求渠道。个人资料不得进入 URL、分析事件、普通日志或第三方表单。

#### Scenario: Completing an inquiry with a keyboard or phone
- **WHEN** 使用键盘或 360px 宽度填写表单
- **THEN** 标签、字段错误、提交状态和默认未勾选的隐私同意均可访问，无横向滚动。保存成功后清空输入、聚焦网页回执，仅展示咨询编号及提示，不向访客发短信或邮件，不开户，不提供匿名查单

#### Scenario: Submission cannot be confirmed
- **WHEN** 输入无效、告知版本变化、限流、超时或保存失败
- **THEN** 保留输入并给出针对性恢复建议和邮箱，不显示成功。告知变化须重新确认，原样重试可取得同一编号，修改后再次提交使用新请求标识

#### Scenario: Scripts fail to load
- **WHEN** 脚本不可用
- **THEN** 本站仍可访问邮箱和隐私说明，表单不会以查询参数提交或回退至外部服务

### Requirement: Customer sign-in through IAM

两种站点均 SHALL 在配置可信 IAM 业务源时于六页桌面页头及移动菜单提供独立「客户登录」。明确账号由平台超管开通，官网不收凭据、不自助注册、不链接员工后台，咨询与账号开通无关。

#### Scenario: A customer follows the link
- **WHEN** 使用鼠标或键盘点击登录，即使来源页带查询参数或禁用脚本
- **THEN** 在当前标签进入 IAM 业务根地址，无查询串、片段和来源信息。首次激活、认证、服务选择及权限均由 IAM 处理

#### Scenario: IAM is not configured
- **WHEN** 未配置或留空
- **THEN** 隐藏入口，保留咨询。首次正式切换前应验证客户登录可用

#### Scenario: Invalid configuration
- **WHEN** 目标带用户信息、路径、查询串、片段或不支持的协议
- **THEN** 构建失败且不回显配置。仅本机回环预览允许 HTTP，正式发布要求非回环 HTTPS

### Requirement: 按实际开放接口发布服务发现

官网 SHALL 通过匿名 GET 提供 Markdown 索引 `/llms.txt`、`/openapi.json` 和 `application/linkset+json` 的 `/.well-known/api-catalog`。目录使用绝对 anchor、service-doc、service-desc，仅从受信公开源配置导出链接。说明访客例外、人员及机器凭据边界，排除内部接口、凭据和业务记录。

#### Scenario: 站内咨询模式
- **WHEN** 使用站内表单且已配置 IAM 与数据管理平台
- **THEN** 索引和目录列出三项服务，本站契约准确列出发现接口及匿名 POST /api/inquiries 的来源和方向、校验、限制、回执和错误，排除销售记录与通知管理

#### Scenario: 旧版和未配置的服务
- **WHEN** 使用静态邮箱应急版且未配置外部服务
- **THEN** 目录只包含本站，文档不声明咨询提交，同模式预览不接收该请求

#### Scenario: 不可信配置或请求头
- **WHEN** 配置非源地址、不安全外部 HTTP、发布时的回环地址或请求带任意 Host
- **THEN** 拒绝无效配置，文档地址不从请求推导
