import { defineConfig } from '@playwright/test'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { reports } from './scripts/reports.mjs'

// On macOS use the isolated shell even when the test runner did not inherit the environment.
const executablePath =
  process.env.CHROME_HEADLESS_SHELL ||
  (process.platform === 'darwin'
    ? join(homedir(), '.local/share/codex-web-tests/current/chrome-headless-shell')
    : undefined)

export default defineConfig({
  testDir: 'browser',
  outputDir: reports.playwright,
  workers: 1,
  timeout: 60000,
  retries: 0,
  reporter: 'list',
  use: {
    actionTimeout: 8000,
    ...(executablePath
      ? { launchOptions: { executablePath } }
      : { channel: process.env.BROWSER_CHANNEL || 'chrome' }),
    headless: true,
    viewport: { width: 1366, height: 900 },
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  },
})
