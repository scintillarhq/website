import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import ffprobe from '@ffprobe-installer/ffprobe'
import { Store, hash } from '../dist/store.js'
import { application } from '../dist/app.js'
import { preview } from '../dist/preview.js'
import { seed } from '../dist/media.js'
import { reports } from '../scripts/reports.mjs'
import { fakeIAM } from '../test/iam.mjs'
import { rememberOwner } from '../dist/accounts.js'
import { message } from '../test/fixture.mjs'
import { checkCustomerLogin } from './navigation.mjs'

let root, db, app, base
const iam = fakeIAM()
const manager = iam.register('manager', 'admin')
const sales = iam.register('sales')
const originalFetch = globalThis.fetch
let signingIn
const issuer = createServer((req, res) => {
  if (!signingIn || !req.url.startsWith('/oauth/authorize?')) return res.writeHead(404).end()
  const location = iam.redirect(iam.config.issuer + req.url, signingIn)
  signingIn = undefined
  res.writeHead(303, { location }).end()
})
const opt = {
  iam: iam.config,
  notice: 'preview',
  days: 180,
  ffmpeg: ffmpeg.path,
  ffprobe: ffprobe.path,
  reserve: 1,
}
async function serve(site = 'site') {
  const options = { ...opt, origin: 'http://127.0.0.1', onsite: site !== 'legacy' }
  const server = application(db, options)
  preview(server, db, 'release/' + site)
  options.origin = await server.listen({ port: 0, host: '127.0.0.1' })
  return [server, options.origin]
}
test.beforeAll(async () => {
  mkdirSync(reports.screenshots, { recursive: true })
  mkdirSync(reports.benchmarks, { recursive: true })
  root = mkdtempSync(join(tmpdir(), 'scint-browser-'))
  db = new Store(root)
  await seed(db, '../web/public', opt, '测试素材')
  issuer.listen(0, '127.0.0.1')
  await once(issuer, 'listening')
  iam.config.issuer = 'http://127.0.0.1:' + issuer.address().port
  globalThis.fetch = iam.fetch
  rememberOwner(db, sales)
  ;[app, base] = await serve()
})
test.afterAll(async () => {
  globalThis.fetch = originalFetch
  issuer.close()
  await app?.close()
  db?.close()
  if (root) rmSync(root, { recursive: true, force: true, maxRetries: 3 })
  writeFileSync(
    join(reports.benchmarks, 'rss.json'),
    JSON.stringify({ workerPeakKiB: process.resourceUsage().maxRSS }),
  )
})

for (const scripts of [true, false]) {
  const mode = scripts ? 'on' : 'off'
  test(`customer login and navigation with scripts ${mode}`, async ({ browser }) => {
    const [server, origin] = await serve('portal-preview')
    try {
      await checkCustomerLogin(browser, origin, scripts)
    } finally {
      await server.close()
    }
  })
}

const input = (page, name) => page.locator('[name="' + name + '"]')
async function fill(page, contact) {
  const sample = message()
  for (const name of ['name', 'company', 'message']) await input(page, name).fill(sample[name])
  await input(page, 'contact').fill(contact)
  await input(page, 'consent').check()
}
async function signIn(page, person) {
  signingIn = person
  await expect(page.locator('input[type=password]')).toHaveCount(0)
  const callback = page.waitForResponse('**/api/admin/callback?*')
  await page.getByRole('button', { name: '使用 IAM 登录' }).click()
  expect((await callback).status()).toBe(303)
  await page.waitForURL(base + '/admin/')
  await expect(page.getByRole('heading', { name: '业务咨询' })).toBeVisible()
}
async function viewport(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}
test('desktop and 360px, version rejection, invalid input, lost response and keyboard retry', async ({
  page,
}) => {
  for (const path of ['/', '/tech/', '/about/', '/products/']) {
    const res = await page.goto(base + path)
    expect(res.status()).toBe(200)
    await expect(page.locator('a[data-inquiry]').first()).toHaveAttribute('href', /^\/inquiry\//)
  }
  await page.locator('[data-inquiry=scene]').click()
  await expect(input(page, 'topic')).toHaveValue('手机中框外观缺陷检测')
  await expect(input(page, 'consent')).not.toBeChecked()
  await viewport(page)
  await page.screenshot({ path: join(reports.screenshots, 'form.png'), fullPage: true })
  await page.setViewportSize({ width: 360, height: 800 })
  await viewport(page)
  await page.screenshot({ path: join(reports.screenshots, 'narrow.png'), fullPage: true })
  await input(page, 'name').focus()
  await page.keyboard.press('Tab')
  await expect(input(page, 'company')).toBeFocused()
  await fill(page, 'invalid')
  const submit = page.locator('form button')
  await submit.click()
  await expect(input(page, 'contact')).toBeFocused()
  await input(page, 'contact').fill(message().contact)
  await page.route(
    '**/api/inquiries',
    (route) => route.fulfill({ status: 409, json: { error: 'notice' } }),
    { times: 1 },
  )
  await submit.click()
  await expect(input(page, 'consent')).not.toBeChecked()
  await expect(page.locator('form [role=alert]')).toContainText('已更新')
  await page.reload()
  await fill(page, message().contact)
  await page.route(
    '**/api/inquiries',
    async (route) => {
      await route.fetch()
      await route.abort()
    },
    { times: 1 },
  )
  await submit.click()
  await expect(page.locator('form [role=alert]')).toContainText('重试')
  await expect(input(page, 'company')).toHaveValue(message().company)
  expect(page.url()).toBe(base + '/inquiry/?from=scene')
  await submit.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('section [role=status]')).toBeFocused()
  expect(db.all('SELECT * FROM inquiries').length).toBe(1)
  await page.goto(base + '/privacy/')
  await expect(page.locator('article')).toContainText('180 天')
  await page.goto(base + '/inquiry/')
  await fill(page, '13800000000')
  await page.locator('form button').click()
  await expect(page.locator('section [role=status]')).toBeVisible()
})
test('admin workflow, untrusted text, private previews, shared replacement and full rollback', async ({
  page,
  request,
}) => {
  if (!db.one('SELECT ref FROM inquiries'))
    await request.post(base + '/api/inquiries', { headers: { Origin: base }, data: message() })
  await page.goto(base + '/admin/')
  await signIn(page, manager)
  const row = page.locator('.row').filter({ hasText: message().company }).first()
  await expect(row).toContainText('***')
  await page.screenshot({ path: join(reports.screenshots, 'dashboard.png') })
  await row.click()
  const detail = page.locator('dialog')
  await expect(detail).toContainText('自动通知未启用')
  await expect(detail.getByRole('button', { name: '重新发送' })).toHaveCount(0)
  await expect(detail.locator('.message')).toHaveText(message().message)
  await expect(detail.locator('.message b')).toHaveCount(0)
  await detail.locator('[name=owner]').selectOption(sales.owner)
  await detail.locator('[name=status]').selectOption('跟进中')
  await input(page, 'due').fill('2029-10-10T12:00')
  await input(page, 'note').fill('下周回访')
  await page.getByText('保存跟进').click()
  await expect(detail.locator('article')).toContainText('下周回访')
  await page.getByText('关闭', { exact: true }).click()
  await input(page, 'search').fill(message().company)
  await page.locator('.filters select[name=owner]').selectOption(sales.owner)
  await page.getByText('筛选', { exact: true }).click()
  await expect(row).toContainText('sales')
  await page.getByText('媒体管理', { exact: true }).click()
  await page.getByRole('button', { name: /手机中框/ }).click()
  const url = base + '/media/images/midframe.webp'
  const original = hash(await (await request.get(url)).body())
  await page.locator('input[type=file]').setInputFiles('../web/public/images/assembly.webp')
  await expect(page.getByText('替换预览')).toBeVisible()
  await expect(page.locator('.workspace')).toContainText('产品 · 页头')
  await page.getByText('手机', { exact: true }).click()
  await expect(page.locator('.frame img').last()).toBeVisible()
  await page.getByText('桌面', { exact: true }).click()
  await page.screenshot({ path: join(reports.screenshots, 'media.png'), fullPage: true })
  expect(hash(await (await request.get(url)).body())).toBe(original)
  async function confirm(text) {
    await input(page, 'rights').fill('测试审批')
    await input(page, 'confirm').check()
    await page.getByText(text, { exact: true }).click()
    await expect(page.locator('[role=status]')).toContainText('官网已更新')
  }
  await confirm('确认发布')
  const latest = await request.get(url)
  expect(latest.headers()['cache-control']).toContain('no-store')
  expect(hash(await latest.body())).not.toBe(original)
  await page.locator('.workspace > label select').selectOption('1')
  await confirm('确认整站媒体回退')
  expect(hash(await (await request.get(url)).body())).toBe(original)
  await page.getByRole('button', { name: /谢思阳/ }).click()
  const face = base + '/media/team/xie-siyang.jpg'
  const before = hash(await (await request.get(face)).body())
  await page.locator('input[type=file]').setInputFiles('../web/public/team/xie-siyang.jpg')
  await expect(page.getByText('替换预览')).toBeVisible()
  await confirm('确认发布')
  expect(hash(await (await request.get(face)).body())).not.toBe(before)
  await page.getByRole('button', { name: /首页影片/ }).click()
  await page.locator('input[type=file]').first().setInputFiles('../web/public/videos/hero.mp4')
  await expect(page.getByText('替换预览')).toBeVisible({ timeout: 35000 })
  await expect(page.getByText('确认发布', { exact: true })).toBeDisabled()
  await input(page, 'rights').fill('测试审批')
  await input(page, 'confirm').check()
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles('../web/public/images/hero-poster.jpg')
  await expect(page.getByRole('heading', { name: '配套海报' })).toBeVisible()
  await expect(input(page, 'rights')).toHaveValue('')
  await expect(input(page, 'confirm')).not.toBeChecked()
  await confirm('确认发布')
  await expect
    .poll(() =>
      page
        .locator('.workspace video')
        .first()
        .evaluate((el) => el.videoHeight),
    )
    .toBeGreaterThan(0)
  await page.setViewportSize({ width: 360, height: 800 })
  await viewport(page)
  await page.getByText('退出', { exact: true }).click()
  await expect(page.getByRole('button', { name: '使用 IAM 登录' })).toBeVisible()
})
test('homepage movie and motion controls, portrait and old site fallback', async ({
  page,
  browser,
}) => {
  await page.goto(base + '/')
  const video = page.locator('video')
  await expect(video).toHaveJSProperty('muted', true)
  await expect(video).toHaveJSProperty('loop', true)
  await expect(video).toHaveClass(/loaded/, { timeout: 12000 })
  await page.locator('.playback').click()
  await expect(video).toHaveJSProperty('paused', true)
  await page.locator('.scene-actions .next').click()
  await expect(page.locator('[data-index]')).toHaveText('02')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(video).not.toHaveAttribute('src', /.+/)
  await expect(page.locator('[src$="hero-poster.jpg"]')).toBeVisible()
  await page.goto(base + '/tech/')
  const faces = page.locator('img[src^="/media/team/"]')
  await expect(faces).toHaveCount(4)
  await expect(faces.first()).toHaveCSS('filter', 'none')
  const plain = await browser.newPage({ javaScriptEnabled: false })
  await plain.goto(base + '/inquiry/')
  await expect(plain.locator('.intro a')).toHaveAttribute('href', /^mailto:/)
  await expect(plain.locator('form button')).toBeDisabled()
  await plain.close()
  await page.goto(base + '/privacy/')
  await expect(page.locator('body')).not.toContainText('飞书')
  const [fallback, origin] = await serve('legacy')
  try {
    await page.goto(origin + '/')
    await expect(page.locator('a[data-inquiry]').first()).toHaveAttribute(
      'href',
      'mailto:sales@scintillar.cn',
    )
    await expect(page.locator('[src="/images/hero-poster.jpg"]')).toBeVisible()
    await page.goto(origin + '/inquiry/')
    await expect(page.locator('form')).toHaveCount(0)
  } finally {
    fallback.server.closeAllConnections()
    await fallback.close()
  }
})

test('staff retries, edit conflicts, late responses and session expiry', async ({
  page,
  request,
}) => {
  const first = iam.register('first')
  const next = iam.register('next')
  rememberOwner(db, first)
  const response = await request.post(base + '/api/inquiries', {
    headers: { Origin: base },
    data: message(),
  })
  const { reference } = await response.json()
  db.run('UPDATE inquiries SET owner=? WHERE ref=?', first.owner, reference)
  const path = base + '/api/admin/inquiries/' + reference

  await page.goto(base + '/admin/')
  await signIn(page, first)
  await expect(page.getByRole('button', { name: '媒体管理' })).toHaveCount(0)
  const row = page.locator('button.row')
  await expect(row).toContainText('***')
  await expect(row).not.toContainText(message().contact)
  await input(page, 'search').fill('Absent')
  await page.getByRole('button', { name: '筛选' }).click()
  await expect(page.locator('.empty')).toBeVisible()
  await page.getByRole('button', { name: '重置' }).click()
  await page.route(
    path,
    (route) => route.fulfill({ status: 503, body: 'private upstream error' }),
    { times: 1 },
  )
  await row.click()
  const dialog = page.locator('dialog')
  await expect(dialog).toContainText('请求失败')
  await expect(dialog).not.toContainText('private upstream error')
  await dialog.getByText('重新加载').click()
  await expect(dialog.locator('[name=owner]')).toBeDisabled()
  db.run("UPDATE inquiries SET version=2,status='已联系' WHERE ref=?", reference)
  await input(page, 'note').fill('保留输入')
  await dialog.getByText('保存跟进').click()
  await expect(dialog).toContainText('记录已更新')
  await expect(input(page, 'note')).toHaveValue('保留输入')
  await dialog.getByText('重新加载').click()
  await expect(dialog.locator('[name=status]')).toHaveValue('已联系')
  await input(page, 'due').fill('2029-10-10T12:00')
  await dialog.getByText('保存跟进').click()
  await expect(dialog.locator('article')).toHaveCount(1)
  await expect(input(page, 'due')).toHaveValue('2029-10-10T12:00')
  expect(db.one('SELECT due FROM inquiries WHERE ref=?', reference).due).toBe(
    Date.parse('2029-10-10T04:00Z'),
  )

  // Keep one write outstanding while a different member signs in on the same page.
  const delayed = Promise.withResolvers()
  const intercepted = page.waitForRequest(path)
  const lateResponse = Promise.race([
    page.waitForResponse(path).then((r) => r.status()),
    page
      .waitForEvent('requestfailed', { predicate: (r) => r.url() === path })
      .then(() => 'navigation'),
  ])
  await page.route(
    path,
    async (route) => {
      await delayed.promise
      // A full-page IAM redirect can already have aborted the old document request.
      if (!route.request().failure())
        await route.fulfill({ status: 401, json: { error: 'unauthorized' } })
    },
    { times: 1 },
  )
  try {
    await dialog.getByText('保存跟进').click()
    await intercepted
    await dialog.getByText('关闭', { exact: true }).click()
    await page.getByText('退出', { exact: true }).click()
    await signIn(page, next)
    await expect(page.locator('.empty')).toBeVisible()
  } finally {
    delayed.resolve()
  }
  expect([401, 'navigation']).toContain(await lateResponse)
  const refreshed = page.waitForResponse('**/api/admin/inquiries?*')
  await page.getByText('刷新列表').click()
  expect((await refreshed).status()).toBe(200)
  await expect(page.locator('.account')).toContainText('next')
  next.active = false
  await page.getByText('刷新列表').click()
  await expect(page.getByRole('button', { name: '使用 IAM 登录' })).toBeVisible()
  await expect(page.locator('button.row')).toHaveCount(0)
})

test('a pending logout blocks sign-in across a concurrent session expiry', async ({ page }) => {
  const original = iam.register('leaving')
  const replacement = iam.register('arriving')
  await page.goto(base + '/admin/')
  await signIn(page, original)
  await expect(page.locator('.empty')).toBeVisible()

  const url = base + '/api/admin/logout'
  const logout = page.getByRole('button', { name: '退出' })
  await page.route(url, (route) => route.fulfill({ status: 503, json: { error: 'unavailable' } }), {
    times: 1,
  })
  await logout.click()
  await expect(page.getByText('退出失败，请重试')).toBeVisible()
  await expect(logout).toBeEnabled()

  // Revoke the server session now, but deliver its cookie-clearing response later.
  const revoked = Promise.withResolvers()
  const release = Promise.withResolvers()
  await page.route(
    url,
    async (route) => {
      const response = await route.fetch()
      revoked.resolve(response.status())
      await release.promise
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  const login = page.getByRole('button', { name: '使用 IAM 登录' })
  try {
    await logout.click()
    expect(await revoked.promise).toBe(200)
    await expect(logout).toBeDisabled()
    await page.getByText('刷新列表').click()
    await expect(login).toBeDisabled()
    await expect(page.locator('.account')).toHaveCount(0)
  } finally {
    release.resolve()
  }
  await expect(login).toBeEnabled()
  await signIn(page, replacement)
  await page.reload()
  await expect(page.locator('.account')).toContainText('arriving')
})
