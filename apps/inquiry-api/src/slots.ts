export const slots = [
  ['images/hero-poster.jpg', '首屏海报', '首页 · 影片海报'],
  ['videos/hero.mp4', '首页影片', '首页 · 第 1 幅'],
  ['images/optics.webp', '光学检测', '首页 · 第 2 幅'],
  [
    'images/midframe.webp',
    '手机中框',
    '首页 · 第 3 幅',
    '首页 · 判断',
    '产品 · 页头',
    '产品 · 判断',
  ],
  ['images/inspection.webp', '质检相机', '首页 · 感知', '产品 · 感知'],
  [
    'images/assembly.webp',
    '自动化产线',
    '首页 · 产线协同',
    '首页 · 核心能力',
    '产品 · 产线协同',
    '团队 · 页头',
  ],
  ['images/shenzhen.webp', '深圳', '联系 · 页头'],
  ['team/xie-siyang.jpg', '谢思阳', '团队 · 谢思阳'],
  ['team/liu-mengyu.jpg', '刘梦宇', '团队 · 刘梦宇'],
  ['team/chen-run.jpg', '陈润', '团队 · 陈润'],
  ['team/xie-haijun.jpg', '谢海军', '团队 · 谢海军'],
]
export const files = slots.map(([file]) => file)
export function verifySlots(pages: Record<string, string>, live: boolean, list = slots) {
  const keys = list.map(([file]) => file)
  const places = list.flatMap((row) => row.slice(2))
  if (
    keys.length !== 11 ||
    new Set(keys).size !== 11 ||
    new Set(places).size !== 18 ||
    places.length !== 18
  )
    throw Error('检查媒体清单，位置重复或缺失')
  for (const page of ['首页', '产品', '团队', '联系']) {
    const expected = list.flatMap(([file, _, ...refs]) =>
      refs.filter((x) => x.startsWith(page + ' ·')).map(() => (live ? '/media/' : '/') + file),
    )
    const actual = Array.from(
      pages[page].matchAll(/(?:data-)?src="(\/(?:media\/)?(?:images|videos|team)\/[^"]+)"/g),
      (m) => m[1],
    )
    if (actual.sort().join() !== expected.sort().join())
      throw Error(page + ' 媒体引用与清单不匹配 ' + actual.join())
  }
}
export const actions: Record<string, string> = {
  home: '首页 · 给我们留言',
  overview: '产品 · 咨询工业智能体',
  scene: '产品 · 咨询检测需求',
  'data-management': '产品 · 咨询数据管理平台',
  contact: '联系 · 给我们留言',
  direct: '直接访问',
  ...Object.fromEntries(
    ['index', 'products', 'tech', 'about', 'inquiry', 'privacy'].map((p, i) => [
      'header-' + p,
      ['首页', '产品页', '团队页', '联系页', '咨询页', '隐私页'][i] + ' · 业务咨询',
    ]),
  ),
}
