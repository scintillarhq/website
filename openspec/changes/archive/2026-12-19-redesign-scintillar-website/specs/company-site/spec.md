## MODIFIED Requirements

### Requirement: Core technology page with team credibility
The 关于我们 page (route MAY remain `/tech`) SHALL explain capability points that support industrial AI agents for industrial QC (感知、判断、产线协同 / engineering deliverability) and SHALL present the three founders with locked roles: 谢思阳 = 创始人; 刘梦宇 = 联合创始人 · 首席科学家; 陈润 = 联合创始人. The page title / nav label MUST be **关于我们** (not 核心能力). Presentation SHALL use a polished equal-weight visual grid with entrance motion consistent with site cinematics. Team copy MUST NOT use the word 股东. For Liu Mengyu / 刘梦宇, public YOLO wording SHALL use **YOLO26 论文共同作者** and MUST NOT claim YOLO27. Huawei landing claims MAY include user-confirmed wafer/Ascend, campus face recognition at million-user scale, and CBG cracked-screen detection at million-device after-sales automation, with algorithm emphasis on 刘梦宇 and architecture/HA/concurrency emphasis on 谢思阳 and 陈润. Capability copy MUST NOT center the retired QC-cost value line as the page thesis.

#### Scenario: Team roles render correctly
- **WHEN** a visitor views the team block on 关于我们
- **THEN** the three people appear with the locked role labels
- **AND** the word 股东 does not appear
- **AND** layout treats the three people with comparable prominence

#### Scenario: YOLO26 co-authorship is stated without YOLO27
- **WHEN** a visitor reads the updated 刘梦宇 credentials on 关于我们 in place of the former original-author claim
- **THEN** YOLO26 is described as 论文共同作者
- **AND** YOLO27 is not mentioned

#### Scenario: Capabilities support agent framing
- **WHEN** a visitor reads the capability points on 关于我们
- **THEN** the points describe industrial AI agent / QC-agent delivery capabilities
- **AND** the page thesis is not the retired line「让工业质检定制，不再高成本、高门槛。」
- **AND** the page is titled or headed 关于我们

## ADDED Requirements

### Requirement: Explore the inspection workflow
Visitors on 首页 and 智能体 SHALL be able to select 感知, 判断 and 产线协同 to explore the same illustrative workflow using touch or keyboard. Each selection MUST present its own explanation and corresponding industrial visual. The basic explanation and links MUST remain accessible with scripting disabled.

#### Scenario: An inspection phase is selected
- **WHEN** a visitor selects a phase of the inspection workflow
- **THEN** the selected phase, visual and explanation correspond
- **AND** the illustration does not claim a measured result or customer installation

#### Scenario: Compact screen
- **WHEN** a visitor browses the four pages at phone width
- **THEN** navigation, scene controls, workflow labels and contact information fit without horizontal scrolling
