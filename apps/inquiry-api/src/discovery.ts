// Used by both the static Astro pages and the local HTTP service. Never read request headers here.
export type Discovery = {
  origin: string
  notice: string
  onsite?: boolean
  release?: boolean
  publicIAM?: string
  objectStore?: string
}

export function publicOrigin(name: string, input: string | undefined, release: boolean) {
  const value = input?.trim()
  if (!value) return
  const url = URL.parse(value)
  // Validate before URL normalization can hide a path or userinfo.
  if (!url || !/^https?:\/\/[^@/?#\\\s]+\/?$/i.test(value)) throw Error('Invalid ' + name)
  const host = url.hostname.replace(/\.$/, '')
  const loopback =
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    /^127\.\d+\.\d+\.\d+$/.test(host) ||
    host === '[::1]'
  if ((release && loopback) || (url.protocol === 'http:' && !loopback))
    throw Error('Invalid ' + name)
  if (name === 'PUBLIC_IAM_ORIGIN') {
    // The browser and discovery catalog use the same explicit authority.
    // URL normalization alone would silently change abbreviated IPs or ports.
    const authority = value
      .slice(value.indexOf('//') + 2)
      .replace(/\/$/, '')
      .toLowerCase()
    const defaultPort = url.protocol === 'https:' ? '443' : '80'
    const canonical =
      authority === url.host || (!url.port && authority === url.hostname + ':' + defaultPort)
    const preview = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (!canonical || url.port === '0' || (url.protocol === 'http:' && !preview))
      throw Error('Invalid ' + name)
  }
  return url.origin
}

const uri = { type: 'string', format: 'uri' }
function record(properties: Record<string, unknown>, required = Object.keys(properties)) {
  return { type: 'object', required, properties }
}
const links = { type: 'array', minItems: 1, items: record({ href: uri, type: { type: 'string' } }) }
const catalog = record({
  linkset: {
    type: 'array',
    minItems: 1,
    items: record({ anchor: uri, 'service-doc': links, 'service-desc': links }),
  },
})
function response(description: string, schema: object, type = 'application/json') {
  return { description, content: { [type]: { schema } } }
}
function failure(description: string, ...errors: string[]) {
  return response(description, record({ error: { type: 'string', enum: errors } }))
}
function metadata(operationId: string, summary: string, type: string, schema: object) {
  return {
    get: {
      operationId,
      summary,
      description: '公开文档，无须登录或业务权限。',
      security: [],
      'x-access': 'public',
      responses: { 200: response(summary, schema, type) },
    },
  }
}

const uuid = {
  type: 'string',
  format: 'uuid',
  pattern: '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$',
}
function inquiry(origin: string, notice: string) {
  const input = record(
    {
      id: { ...uuid, description: '客户端生成的小写 UUID。重复提交相同内容沿用该值。' },
      source: {
        type: 'string',
        enum: [
          'home',
          'overview',
          'scene',
          'data-management',
          'contact',
          'direct',
          'header-index',
          'header-products',
          'header-tech',
          'header-about',
          'header-inquiry',
          'header-privacy',
        ],
      },
      name: { type: 'string', minLength: 1, maxLength: 60 },
      company: { type: 'string', minLength: 1, maxLength: 120 },
      contact: {
        type: 'string',
        minLength: 1,
        maxLength: 160,
        description: '邮箱或 7 至 15 位电话号码，可有前导加号、空格和连字符。',
      },
      industry: { type: ['string', 'null'], maxLength: 60 },
      topic: {
        enum: [null, '', '工业智能体', '手机中框外观缺陷检测', '数据管理平台', '商务合作', '其他'],
      },
      message: { type: ['string', 'null'], maxLength: 2000 },
      consent: { type: 'boolean', const: true, description: '访客阅读并同意当前隐私告知。' },
      version: { type: 'string', const: notice, description: '当前告知版本。' },
    },
    ['id', 'source', 'name', 'company', 'contact', 'consent', 'version'],
  )
  return {
    post: {
      operationId: 'submitInquiry',
      summary: '访客提交业务咨询',
      description:
        '仅限访客在官网同源表单提交，无须账户或业务权限。每个来源 IP 每分钟最多 20 次，JSON 上限 16384 字节。请勿发送任何身份凭据。',
      'x-access': 'visitor',
      security: [],
      parameters: [
        { in: 'header', name: 'Origin', required: true, schema: { type: 'string', const: origin } },
      ],
      requestBody: { required: true, content: { 'application/json': { schema: input } } },
      responses: {
        200: response('提交成功或幂等重试', record({ reference: uuid })),
        400: failure('字段或请求体无效', 'invalid'),
        401: failure('携带了不允许的凭据', 'unauthorized'),
        403: failure('请求来源无效', 'origin'),
        409: failure('告知版本变化或同一提交编号的内容冲突', 'notice', 'conflict'),
        413: failure('请求体过大', 'invalid'),
        415: failure('不支持的媒体类型', 'invalid', 'format'),
        429: failure('请求过于频繁', 'limited'),
        503: failure('暂停接收或服务暂不可用', 'paused', 'unavailable'),
      },
    },
  }
}

export function discovery(options: Discovery) {
  const release = options.release ?? false
  const site = publicOrigin('PUBLIC_SITE_ORIGIN', options.origin, release)
  if (!site) throw Error('Missing PUBLIC_SITE_ORIGIN')
  const services = [{ title: '星提莱尔官网', origin: site }]
  const iam = publicOrigin('PUBLIC_IAM_ORIGIN', options.publicIAM, release)
  const storage = publicOrigin('PUBLIC_OBJECTSTORE_ORIGIN', options.objectStore, release)
  const origins = [site, iam, storage].filter(Boolean)
  if (new Set(origins).size !== origins.length) throw Error('Duplicate public service origin')
  if (iam) services.push({ title: 'IAM 身份与服务选择', origin: iam })
  if (storage) services.push({ title: 'ObjectStorage 数据资产服务', origin: storage })
  const onsite = options.onsite !== false
  const index = [
    '# 星提莱尔官网',
    '',
    '> 官网介绍工业智能体和数据管理平台，提供业务咨询。人员通过 IAM 登录，使用 HttpOnly 会话 Cookie。客户账号由平台开通，本站不提供公开注册。',
    '',
    '本站没有机器业务接口。调用其他服务的机器接口时，服务账号使用 AK/SK 执行 client_credentials 换取 Bearer 访问令牌。不得与人员会话混用。',
    '',
    '## 访客服务',
    '',
    '- [官网首页](' + site + '/)：公开网页及已发布素材。',
    '- [业务咨询](' +
      site +
      '/inquiry/)：' +
      (onsite
        ? '同源访客可阅读并同意隐私告知后提交 POST /api/inquiries，无须登录，成功仅返回网页回执编号。'
        : '通过公司邮箱联系。'),
    '- [隐私告知](' + site + '/privacy/)',
    '',
    '## 公开接口与文档',
    '',
    '- [服务目录](' + site + '/.well-known/api-catalog)：RFC 9727。',
    '- [官网 OpenAPI](' + site + '/openapi.json)：公开接口的参数、权限和响应。',
    ...services
      .slice(1)
      .flatMap(({ title, origin }) => [
        '- [' + title + '说明](' + origin + '/llms.txt)',
        '- [' + title + ' OpenAPI](' + origin + '/openapi.json)',
        '- [' + title + '目录](' + origin + '/.well-known/api-catalog)',
      ]),
    '',
  ].join('\n')
  const api = {
    openapi: '3.1.0',
    info: {
      title: '星提莱尔官网公开接口',
      version: '1.1.0',
      description: '公开发现文档和已启用的访客功能均无须账户或授权。本站不提供机器业务接口。',
    },
    servers: [{ url: site }],
    security: [],
    externalDocs: { url: site + '/llms.txt' },
    paths: {
      '/llms.txt': metadata('readIndex', 'Markdown 服务索引', 'text/plain', { type: 'string' }),
      '/openapi.json': metadata('readAPI', 'OpenAPI 描述', 'application/json', {
        type: 'object',
        required: ['openapi', 'info', 'paths'],
      }),
      '/.well-known/api-catalog': metadata(
        'readCatalog',
        '服务目录',
        'application/linkset+json',
        catalog,
      ),
      ...(onsite ? { '/api/inquiries': inquiry(site, options.notice) } : {}),
    },
  }
  const linkset = services.map(({ origin }) => ({
    anchor: origin + '/',
    'service-desc': [{ href: origin + '/openapi.json', type: 'application/json' }],
    'service-doc': [{ href: origin + '/llms.txt', type: 'text/plain' }],
  }))
  return [
    { path: '/llms.txt', type: 'text/plain', body: index },
    { path: '/openapi.json', type: 'application/json', body: JSON.stringify(api, null, 2) + '\n' },
    {
      path: '/.well-known/api-catalog',
      type: 'application/linkset+json',
      body: JSON.stringify({ linkset }, null, 2) + '\n',
    },
  ]
}
