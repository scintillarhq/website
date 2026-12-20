import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { slots, verifySlots } from '../dist/slots.js'
const fixture = process.argv.includes('--test')
function build(name, live, settings = {}) {
  const env = {
    ...process.env,
    ASTRO_TELEMETRY_DISABLED: '1',
    PUBLIC_INQUIRY_MODE: live ? 'onsite' : 'legacy',
    PUBLIC_FEISHU_CONTACT_FORM_URL: fixture ? 'https://forms.example.invalid/unused' : ' ',
    PUBLIC_RELEASE: fixture ? 'no' : 'yes',
    ...(fixture
      ? {
          PUBLIC_APPROVED: 'no',
          PUBLIC_NOTICE_VERSION: 'preview',
          PUBLIC_RETENTION_DAYS: '180',
          PUBLIC_ICP: ' ',
          PUBLIC_POLICE_ID: ' ',
        }
      : {}),
    ...settings,
  }
  delete env.FEISHU_HOOK
  delete env.FEISHU_SIGNING_KEY
  // Astro stages out-of-root builds under web/.astro. Failed fixtures must not share it.
  const web = fs.realpathSync('../web')
  const negative = name === 'invalid' ? fs.mkdtempSync(resolve(web, '.inquiry-test-')) : null
  const outDir = negative ? relative(web, negative) : '../inquiry-api/release/' + name
  try {
    execFileSync(process.execPath, ['node_modules/astro/astro.js', 'build', '--outDir', outDir], {
      cwd: web,
      env,
      stdio: 'pipe',
    })
  } finally {
    if (negative && dirname(fs.realpathSync(negative)) === web) {
      fs.rmSync(negative, { recursive: true, force: true, maxRetries: 3 })
    }
  }
  assert(!fs.readdirSync('release/' + name).some((file) => /^(chunks$|manifest.*\.mjs$)/.test(file)))
  const pages = {}
  for (const [label, path, actions] of [
    ['首页', 'index', ['home']],
    ['产品', 'products', ['overview', 'scene']],
    ['团队', 'tech', []],
    ['联系', 'about', ['contact']],
  ]) {
    const html = (pages[label] = fs.readFileSync(
      'release/' + name + '/' + (path === 'index' ? '' : path + '/') + 'index.html',
      'utf8',
    ))
    for (const title of ['首页', '智能体', '关于我们', '联系我们']) assert.ok(html.includes(title))
    const links = [...html.matchAll(/<a [^>]*?href="([^"]+)"[^>]*?data-inquiry="([^"]+)"/g)]
    assert.deepEqual(
      links.map((x) => x[2]),
      ['header-' + path, ...actions],
    )
    for (const [, href, source] of links)
      assert.ok(
        href === (live ? '/inquiry/?from=' + source : 'mailto:sales@scintillar.cn'),
        'unexpected action ' + source,
      )
    if (env.PUBLIC_ICP?.trim())
      assert.ok(html.includes(env.PUBLIC_ICP) && html.includes('https://beian.miit.gov.cn/'))
    else assert.ok(!html.includes('ICP备'))
    if (env.PUBLIC_POLICE_ID?.trim())
      assert.ok(html.includes('https://beian.mps.gov.cn/#/query/webSearch?code=' + env.PUBLIC_POLICE_ID))
    assert.doesNotMatch(html, /feishu\.cn|forms\.example\.invalid|飞书/i)
    assert.ok(
      links.every((link) =>
        html
          .slice(link.index, html.indexOf('>', link.index))
          .includes(link[2].startsWith('header-') ? 'button-outline' : 'button-brand'),
      ),
    )
  }
  verifySlots(pages, live)
  console.log('Checked ' + name + ' / 4 pages / ' + slots.length + ' files')
}
if (fixture) {
  for (const extra of [
    { PUBLIC_ICP: ' ' },
    { PUBLIC_ICP: '测试ICP备00000000号-0', PUBLIC_APPROVED: 'no' },
  ]) {
    assert.throws(
      () => build('invalid', true, { ...extra, PUBLIC_RELEASE: 'yes' }),
      (e) => /Missing (verified|approved)/.test(String(e.stderr) + String(e.stdout)),
    )
  }
}
build('legacy', false)
build('site', true)
fs.writeFileSync('release/placements.json', JSON.stringify(slots, null, 2))
