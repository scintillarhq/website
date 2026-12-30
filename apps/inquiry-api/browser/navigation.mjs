import { expect } from '@playwright/test'

const issuer = 'http://127.0.0.1:8090/'

export async function checkCustomerLogin(browser, origin, javaScriptEnabled) {
  const page = await browser.newPage({ javaScriptEnabled })
  const requests = []
  // This test exercises the static link without requiring an IAM service.
  await page.route(issuer + '**', async (route) => {
    const request = route.request()
    requests.push({ url: request.url(), from: request.headers().referer })
    await route.fulfill({ contentType: 'text/html', body: '<main>Service center</main>' })
  })
  try {
    for (const width of [1366, 901, 900, 390, 320]) {
      const mobile = width <= 900
      await page.setViewportSize({ width, height: width === 900 ? 320 : 780 })
      await page.goto(origin + '/products/?from=sample')
      const header = page.locator('#site-header')
      const login = header.getByRole('link', { name: '客户登录' })
      if (mobile) {
        await expect(login).toHaveCount(0)
        await header.getByLabel('导航菜单').press('Enter')
      }
      const nav = header.getByRole('navigation', { name: mobile ? '移动导航' : '主导航' })
      await expect(nav.getByRole('link')).toHaveCount(4)
      const active = nav.locator('[aria-current="page"]')
      await expect(active).toHaveText('产品与服务')
      await expect(login).toHaveCount(1)
      await expect(login).toHaveAttribute('href', issuer)
      await expect(login).toHaveAttribute('referrerpolicy', 'no-referrer')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      if (!mobile) {
        const last = await nav.getByRole('link').last().boundingBox()
        const action = await login.boundingBox()
        const inquiry = await header.getByRole('link', { name: '业务咨询' }).boundingBox()
        expect(last.x + last.width).toBeLessThanOrEqual(action.x)
        expect(action.x + action.width).toBeLessThanOrEqual(inquiry.x)
      }
      await nav.getByRole('link').last().focus()
      await page.keyboard.press('Tab')
      await expect(login).toBeFocused()
      await expect(login).toBeInViewport()
      const before = requests.length
      if (width === 390) await login.click()
      else await page.keyboard.press('Enter')
      await expect(page).toHaveURL(issuer)
      expect(requests.slice(before)).toEqual([{ url: issuer, from: undefined }])
    }
  } finally {
    await page.close()
  }
}
