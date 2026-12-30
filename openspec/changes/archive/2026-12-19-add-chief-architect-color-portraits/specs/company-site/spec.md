## MODIFIED Requirements

### Requirement: Core technology page with team credibility
The 关于我们 page (route MAY remain `/tech`) SHALL explain capability points that support industrial AI agents for industrial QC (感知、判断、产线协同 / engineering deliverability) and SHALL present the three founders with locked roles: 谢思阳 = 创始人; 刘梦宇 = 联合创始人 · 首席科学家; 陈润 = 联合创始人. The 核心团队 section MUST also present 谢海军 as 首席架构师 and use the supplied portraits in their original colors. The page title / nav label MUST be **关于我们** (not 核心能力). Presentation SHALL use a polished equal-weight visual grid with entrance motion consistent with site cinematics. Team copy MUST NOT use the word 股东. For Liu Mengyu / 刘梦宇, public YOLO wording SHALL use **YOLO26 论文共同作者** and MUST NOT claim YOLO27. Huawei landing claims MAY include user-confirmed wafer/Ascend, campus face recognition at million-user scale, and CBG cracked-screen detection at million-device after-sales automation, with algorithm emphasis on 刘梦宇 and architecture/HA/concurrency emphasis on 谢思阳 and 陈润. Capability copy MUST NOT center the retired QC-cost value line as the page thesis.

#### Scenario: Team roles render correctly
- **WHEN** a visitor views the team block on 关于我们
- **THEN** all four people appear with the locked role labels
- **AND** the word 股东 does not appear
- **AND** layout treats all four people with comparable prominence

#### Scenario: YOLO26 co-authorship is stated without YOLO27
- **WHEN** a visitor reads the updated 刘梦宇 credentials on 关于我们 in place of the former original-author claim
- **THEN** YOLO26 is described as 论文共同作者
- **AND** YOLO27 is not mentioned

#### Scenario: Capabilities support agent framing
- **WHEN** a visitor reads the capability points on 关于我们
- **THEN** the points describe industrial AI agent / QC-agent delivery capabilities
- **AND** the page thesis is not the retired line「让工业质检定制，不再高成本、高门槛。」
- **AND** the page is titled or headed 关于我们

#### Scenario: Chief architect profile and color portraits
- **WHEN** a visitor views 核心团队 on a phone, tablet or desktop
- **THEN** all four color portraits appear alongside the correct names and roles without horizontal scrolling
- **AND** 谢海军 appears as 首席架构师 with three career points covering 20 余年 of experience, machine learning, operations research and optimization, large language models, intelligent agents, 10 余项技术专利, his algorithm scientist roles at IBM, 华为 and 诺基亚, and his leadership of enterprise AI product delivery
- **AND** the three existing founder profiles retain their biographies and roles
