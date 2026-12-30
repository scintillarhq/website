/**
 * Chinese marketing copy — sources:
 * openspec/context/company-website-brief.md
 * openspec/context/team-background.md
 */

export const locale = 'zh' as const;

export const company = {
  nameZh: '深圳星提莱尔科技有限公司',
  nameEn: 'Scintillar',
  brandZh: '星提莱尔',
  domain: 'www.scintillar.cn',
  email: 'sales@scintillar.cn',
  address: '深圳市南山区粤海街道登良路恒大天璟 A 座 1807',
  positioning: '全球领先的工业 AI 智能体公司',
  themeLine: '面向智能制造的工业 AI 智能体',
} as const;

export const nav = [
  { href: '/', label: '首页' },
  { href: '/products', label: '产品与服务' },
  { href: '/tech', label: '关于我们' },
  { href: '/about', label: '联系我们' },
] as const;

export const home = {
  support: ['让工业智能体识别产线缺陷，', '用数据管理平台整理每一批质检图像。'],
  ctaLabel: '给我们留言',
  systemCta: '了解产品与服务',
  scenes: ['产线检测', '光学检测', '表面细节'],
  capabilityTitle: '核心能力',
  capabilityHeadline: '从视觉算法到产线协同',
  capabilityLead: '我们将视觉算法与系统工程结合，让检测结果跟上产线节拍，支持现场复核与后续处理。',
} as const;

export const workflow = [
  {
    name: '感知',
    title: '看清表面细节',
    body: '金属表面的反光会掩盖细微划痕。工业智能体从不同光照条件下的图像中提取表面特征，定位可疑区域。',
    image: 'inspection',
    caption: '采集工件表面图像',
  },
  {
    name: '判断',
    title: '分辨划痕与反光',
    body: '结合材质纹理、边缘和形状，区分反光与真实缺陷，标出需要复核的部位。',
    image: 'midframe',
    caption: '定位疑似划痕',
  },
  {
    name: '产线协同',
    title: '把判断交给下一工序',
    body: '将检测结果与对应工件关联，按现场节拍传给产线系统，供后续工序分流或人工复核。',
    image: 'assembly',
    caption: '传递检测结果',
  },
] as const;

export const products = {
  title: '智能体',
  platformName: '工业智能体',
  platformLead: '面向制造业外观质检，从采集图像到判断缺陷，再将检测结果传给产线。',
  scene: {
    name: '手机中框外观缺陷检测',
    lead: '我们正在开发手机中框检测应用，重点识别金属强反光区域的细小划痕与外观异常。',
    advantages: [
      { title: '适配多种中框', body: '针对不同外形与表面工艺，提取中框边缘、开孔和转角处的细节。' },
      { title: '无需二次训练', body: '复用模型已有的判断能力，减少更换中框品类时重复采集和标注样本的工作。' },
      { title: '抗强反光干扰', body: '区分金属表面的高光和真实划痕，减小光照变化对判断的影响。' },
    ],
  },
} as const;

export const tech = {
  title: '关于我们',
  lead: '星提莱尔是一家工业 AI 智能体公司。我们从外观质检出发，将计算机视觉与产线自动化相结合。',
  capabilities: [
    { title: '视觉感知', body: '从材质、光源和工件形态出发，捕捉表面的细微变化。' },
    { title: '缺陷判断', body: '结合工艺要求与视觉模型，识别需要复核的异常。' },
    { title: '产线协同', body: '围绕设备接口、生产节拍和系统可用性，设计检测结果的交付方式。' },
  ],
  team: [
    {
      name: '谢思阳',
      role: '创始人',
      portrait: '/team/xie-siyang.jpg',
      bio: '曾任华为场景视觉·信息提取产品负责人，专注高可用、高并发系统架构。参与晶圆质检、园区人脸识别与碎屏检测项目。',
    },
    {
      name: '刘梦宇',
      role: '联合创始人 · 首席科学家',
      portrait: '/team/liu-mengyu.jpg',
      bio: 'YOLO26 论文共同作者。曾在华为计算系统部和 Ultralytics 从事算法研究，参与的晶圆缺陷检测项目已应用于昇腾系列工艺。',
      links: [{ label: 'YOLO26 论文', href: 'https://arxiv.org/abs/2606.03748' }],
    },
    {
      name: '陈润',
      role: '联合创始人',
      portrait: '/team/chen-run.jpg',
      bio: '曾任华为智能搜索·企业搜索产品负责人，专注高可用、高并发系统架构。参与晶圆质检与碎屏检测，主导 W3 搜索向 RAG 演进。',
    },
    {
      name: '谢海军',
      role: '联合创始人 · 首席架构师',
      portrait: '/team/xie-haijun.jpg',
      bio: '曾任 IBM、华为、诺基亚算法科学家，专注机器学习、运筹优化、大模型与智能体。拥有 20 余年技术经验和 10 余项专利，主导多款企业级 AI 产品落地。',
    },
  ],
} as const;

export const about = {
  title: '联系我们',
  lead: '星提莱尔是全球领先的工业 AI 智能体公司。欢迎与我们交流产线质检需求与合作机会。',
  ctaLabel: '给我们留言',
} as const;
