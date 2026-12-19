import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'browser',
  workers: 1,
  timeout: 60000,
  retries: 0,
  reporter: 'list',
  use: {
    actionTimeout: 8000,
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
    viewport: { width: 1366, height: 900 },
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  },
})
