## MODIFIED Requirements

### Requirement: Multi-page Chinese site structure
The system SHALL provide a Chinese marketing site with four primary pages reachable from a persistent top navigation: 首页, 智能体, 关于我们, and 联系我们. Navigation labels MUST use those Chinese names; route paths MAY remain `/`, `/products`, `/tech`, and `/about`. The system MUST NOT include 解决方案 or 加入我们 navigation items in this change.

#### Scenario: Visitor uses primary navigation
- **WHEN** a visitor views any primary page
- **THEN** the top navigation lists exactly 首页, 智能体, 关于我们, and 联系我们 as primary destinations
- **AND** activating each item navigates to the corresponding page

#### Scenario: Excluded sections are absent
- **WHEN** a visitor inspects primary navigation and footer primary links
- **THEN** no 解决方案 or 加入我们 primary destination is offered

### Requirement: Core technology page with team credibility
The 关于我们 page (route MAY remain `/tech`) SHALL explain capability points that support industrial AI agents for industrial QC (感知、判断、产线协同 / engineering deliverability) and SHALL present the three founders with locked roles: 谢思阳 = 创始人; 刘梦宇 = 联合创始人 · 首席科学家; 陈润 = 联合创始人. The page title / nav label MUST be **关于我们** (not 核心能力). Presentation SHALL use a polished equal-weight visual grid with entrance motion consistent with site cinematics. Team copy MUST NOT use the word 股东. For Liu Mengyu / 刘梦宇, public YOLO wording SHALL use **YOLO26 原作者** and MUST NOT claim YOLO27. Huawei landing claims MAY include user-confirmed wafer/Ascend, campus face recognition at million-user scale, and CBG cracked-screen detection at million-device after-sales automation, with algorithm emphasis on 刘梦宇 and architecture/HA/concurrency emphasis on 谢思阳 and 陈润. Capability copy MUST NOT center the retired QC-cost value line as the page thesis.

#### Scenario: Team roles render correctly
- **WHEN** a visitor views the team block on 关于我们
- **THEN** the three people appear with the locked role labels
- **AND** the word 股东 does not appear
- **AND** layout treats the three people with comparable prominence

#### Scenario: YOLO26 original-author claim is used without YOLO27
- **WHEN** a visitor reads 刘梦宇 credentials on 关于我们
- **THEN** YOLO26 is described as 原作者 (or equivalent “original author” Chinese phrasing approved in copy)
- **AND** YOLO27 is not mentioned

#### Scenario: Capabilities support agent framing
- **WHEN** a visitor reads the capability points on 关于我们
- **THEN** the points describe industrial AI agent / QC-agent delivery capabilities
- **AND** the page thesis is not the retired line「让工业质检定制，不再高成本、高门槛。」
- **AND** the page is titled or headed 关于我们
