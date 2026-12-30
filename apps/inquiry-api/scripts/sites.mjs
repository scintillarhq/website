import assert from 'node:assert/strict'
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { runNpm } from './npm.mjs'
import { slots, verifySlots } from '../dist/slots.js'
import { verifySite } from '../dist/site-check.js'
import { discovery } from '../dist/discovery.js'
import { paths } from './check.mjs'

const web = realpathSync('../web')
const fixture = process.argv.includes('--test')
const routes = [
  ['首页', 'index', ['home']],
  ['产品', 'products', ['overview', 'scene', 'data-management']],
  ['团队', 'tech', []],
  ['联系', 'about', ['contact']],
  ['咨询', 'inquiry', []],
  ['隐私', 'privacy', []],
]

function buildEnvironment(live, settings = {}) {
  const env = {
    ...process.env,
    ASTRO_TELEMETRY_DISABLED: '1',
    PUBLIC_INQUIRY_MODE: live ? 'onsite' : 'legacy',
    PUBLIC_FEISHU_CONTACT_FORM_URL: fixture ? 'https://forms.example.invalid/unused' : ' ',
    PUBLIC_RELEASE: fixture ? 'no' : 'yes',
    PUBLIC_SITE_ORIGIN: process.env.PUBLIC_SITE_ORIGIN || (fixture ? 'http://localhost:4175' : ''),
    ...(fixture
      ? {
          PUBLIC_APPROVED: 'no',
          PUBLIC_NOTICE_VERSION: 'preview',
          PUBLIC_RETENTION_DAYS: '180',
          PUBLIC_ICP: undefined,
          PUBLIC_POLICE_ID: ' ',
          PUBLIC_IAM_ORIGIN: ' ',
        }
      : {}),
    ...settings,
  }
  delete env.FEISHU_HOOK
  delete env.FEISHU_SIGNING_KEY
  return env
}

function runWeb(args, env, stdio = 'pipe') {
  runNpm(args, { cwd: web, env, stdio })
}

function compile(output, env) {
  runWeb(['run', 'build', '--', '--outDir', relative(web, output)], env)
}

function assertReleaseRejected(settings, expected) {
  // Keep intentionally failed builds separate from both deployable outputs.
  const scratch = mkdtempSync(resolve(web, '.inquiry-test-'))
  try {
    // Local IAM previews must not mask the configuration error under test.
    const env = buildEnvironment(true, {
      PUBLIC_SITE_ORIGIN: 'https://website.example.org',
      PUBLIC_IAM_ORIGIN: '',
      PUBLIC_OBJECTSTORE_ORIGIN: '',
      ...settings,
      PUBLIC_RELEASE: 'yes',
    })
    assert.throws(
      () => compile(scratch, env),
      (error) => expected.test(String(error.stderr) + String(error.stdout)),
    )
  } finally {
    if (dirname(realpathSync(scratch)) === web)
      rmSync(scratch, { recursive: true, force: true, maxRetries: 3 })
  }
}

function checkActions(html, path, actions, live) {
  const links = [...html.matchAll(/<a [^>]*?href="([^"]+)"[^>]*?data-inquiry="([^"]+)"[^>]*>/g)]
  assert.deepEqual(
    links.map((link) => link[2]),
    ['header-' + path, ...actions],
  )
  for (const [tag, href, source] of links) {
    assert.equal(href, live ? '/inquiry/?from=' + source : 'mailto:sales@scintillar.cn', source)
    assert.ok(tag.includes(source.startsWith('header-') ? 'button-outline' : 'button-brand'))
  }
}

function checkForm(html, path, live) {
  const forms = html.match(/<form\b[^>]*>/g) ?? []
  assert.equal(forms.length, live && path === 'inquiry' ? 1 : 0, 'unexpected forms on ' + path)
  if (!forms.length) return

  assert.match(forms[0], / method="post"/)
  assert.match(forms[0], / action="\/api\/inquiries"/)
  // The footer also links to the policy. Check the form itself.
  const form = html.match(/<form\b[^>]*>([\s\S]*?)<\/form>/)?.[1] ?? ''
  const consent = form.match(/<input\b[^>]* name="consent"[^>]*>/)?.[0] ?? ''
  assert.match(consent, / type="checkbox"/)
  assert.match(consent, / required\b/)
  assert.doesNotMatch(consent, / checked\b/)
  assert.ok(form.includes('href="/privacy/"'), 'Missing privacy policy link in the inquiry form')
}

function checkLogin(html, origin) {
  const login = [...html.matchAll(/<a\b([^>]*)>\s*客户登录\s*<\/a>/g)]
  assert.equal(login.length, origin ? 2 : 0)
  for (const [, attributes] of login) {
    assert.ok(attributes.includes('href="' + new URL(origin).origin + '/"'))
    assert.ok(attributes.includes('referrerpolicy="no-referrer"'))
  }
}

function checkLayout(html, env) {
  for (const title of ['首页', '产品与服务', '关于我们', '联系我们'])
    assert.ok(html.includes(title))
  checkLogin(html, env.PUBLIC_IAM_ORIGIN?.trim())

  const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? ''
  const icp = env.PUBLIC_ICP?.trim() ?? '粤ICP备2026217751号-1'
  const links = [
    ...footer.matchAll(/<a\b[^>]*href="https:\/\/beian\.miit\.gov\.cn\/"[^>]*>([^<]*)<\/a>/g),
  ]
  assert.deepEqual(
    links.map((link) => link[1]),
    icp ? [icp] : [],
  )
  if (env.PUBLIC_POLICE_ID?.trim())
    assert.ok(
      html.includes('https://beian.mps.gov.cn/#/query/webSearch?code=' + env.PUBLIC_POLICE_ID),
    )
  else assert.doesNotMatch(footer, /beian\.mps\.gov\.cn|公网安备/)
  assert.doesNotMatch(html, /feishu\.cn|forms\.example\.invalid|飞书/i)
}

function buildSite(name, live, settings) {
  const env = buildEnvironment(live, settings)
  const source = join(web, 'src/pages')
  assert.deepEqual(
    paths(source)
      .map((file) => relative(source, file).replaceAll('\\', '/'))
      .sort(),
    [
      '[...discovery].ts',
      ...routes.map(([, page]) => (page === 'index' ? 'index.astro' : page + '/index.astro')),
    ].sort(),
    'Review new or removed Astro routes against the public discovery contract',
  )
  const output = resolve('release', name)
  compile(output, env)
  const documents = discovery({
    origin: env.PUBLIC_SITE_ORIGIN,
    publicIAM: env.PUBLIC_IAM_ORIGIN,
    objectStore: env.PUBLIC_OBJECTSTORE_ORIGIN,
    release: !fixture,
    onsite: live,
    notice: env.PUBLIC_NOTICE_VERSION?.trim() || 'preview',
  })
  for (const { path, body } of documents)
    assert.equal(readFileSync(join(output, path), 'utf8'), body, 'Discovery mismatch ' + path)
  assert(!readdirSync(output).some((file) => /^(chunks$|manifest.*\.mjs$)/.test(file)))
  const pages = {}
  for (const [label, path, actions] of routes) {
    const file = join(output, path === 'index' ? '' : path, 'index.html')
    const html = readFileSync(file, 'utf8')
    checkLayout(html, env)
    if (path === 'index' || path === 'products') {
      for (const anchor of ['industrial-agent', 'data-management']) {
        assert.ok(
          html.includes('href="' + (path === 'index' ? '/products/' : '') + '#' + anchor + '"'),
        )
        if (path === 'products') assert.ok(html.includes('id="' + anchor + '"'))
      }
      assert.ok(html.includes('数据管理平台操作示意'))
    }
    checkActions(html, path, actions, live)
    checkForm(html, path, live)
    pages[label] = html
  }
  verifySlots(pages, live)
  const config = {
    origin: env.PUBLIC_SITE_ORIGIN,
    publicIAM: env.PUBLIC_IAM_ORIGIN,
    objectStore: env.PUBLIC_OBJECTSTORE_ORIGIN,
    release: !fixture,
    onsite: live,
    notice: env.PUBLIC_NOTICE_VERSION?.trim() || 'preview',
    days: Number(env.PUBLIC_RETENTION_DAYS || 180),
  }
  verifySite(config, output)
  assert.throws(() => verifySite({ ...config, onsite: !live }, output))
  assert.throws(() => verifySite({ ...config, days: config.days + 1 }, output))
  assert.throws(() => verifySite({ ...config, notice: 'mismatch' }, output))

  console.log('Checked ' + name + ' / ' + routes.length + ' pages / ' + slots.length + ' files')
}

if (fixture) {
  runWeb(['test'], buildEnvironment(false), 'inherit')
  assertReleaseRejected({ PUBLIC_ICP: ' ' }, /Missing verified PUBLIC_ICP/)
  assertReleaseRejected({ PUBLIC_INQUIRY_MODE: '' }, /Missing PUBLIC_INQUIRY_MODE/)
  const notice = {
    PUBLIC_ICP: '测试ICP备00000000号-0',
    PUBLIC_APPROVED: 'yes',
    PUBLIC_NOTICE_VERSION: 'synthetic-v1',
  }
  assertReleaseRejected({ ...notice, PUBLIC_SITE_ORIGIN: '' }, /Missing PUBLIC_SITE_ORIGIN/)
  assertReleaseRejected(
    { ...notice, PUBLIC_OBJECTSTORE_ORIGIN: 'http://localhost:8789' },
    /Invalid PUBLIC_OBJECTSTORE_ORIGIN/,
  )
  assertReleaseRejected(
    { ...notice, PUBLIC_IAM_ORIGIN: 'http://127.0.0.1:8090' },
    /Invalid PUBLIC_IAM_ORIGIN/,
  )
  for (const invalid of [
    { PUBLIC_APPROVED: 'no' },
    { PUBLIC_NOTICE_VERSION: 'preview' },
    { PUBLIC_RETENTION_DAYS: '' },
  ]) {
    assertReleaseRejected({ ...notice, ...invalid }, /Missing approved notice and retention/)
  }
  // Separate from both deliverable sites and excluded from the package.
  buildSite('portal-preview', true, { PUBLIC_IAM_ORIGIN: 'http://127.0.0.1:8090' })
}
buildSite('legacy', false)
buildSite('site', true)
writeFileSync('release/placements.json', JSON.stringify(slots, null, 2))
