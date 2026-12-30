import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { discovery, type Discovery } from './discovery.js'
import { requireThat } from './store.js'
import { verifySlots } from './slots.js'

// Production only: check the actual static tree before opening the database or accepting traffic.
export function verifySite(options: Discovery & { days: number }, directory: string) {
  const read = (file: string) => readFileSync(join(directory, file), 'utf8')
  for (const doc of discovery(options)) requireThat(read(doc.path) === doc.body, 'site_discovery')
  const live = !!options.onsite
  const pages: Record<string, string> = {}
  for (const [title, folder] of [
    ['首页', ''],
    ['产品', 'products'],
    ['团队', 'tech'],
    ['联系', 'about'],
    ['咨询', 'inquiry'],
    ['隐私', 'privacy'],
  ]) {
    const html = (pages[title] = read(join(folder, 'index.html')))
    const links = [...html.matchAll(/<a [^>]*?href="([^"]+)"[^>]*?data-inquiry="([^"]+)"[^>]*>/g)]
    requireThat(
      links.length > 0 &&
        links.every(
          ([, href, source]) =>
            href === (live ? '/inquiry/?from=' + source : 'mailto:sales@scintillar.cn'),
        ),
      'site_mode',
    )
    requireThat(/<form\b/.test(html) === (live && folder === 'inquiry'), 'site_mode')
  }
  requireThat(
    pages['隐私'].includes('data-notice="' + options.notice + '"') &&
      pages['隐私'].includes('data-days="' + options.days + '"'),
    'site_notice',
  )
  if (live)
    requireThat(
      pages['咨询'].includes('data-version="' + options.notice + '"') &&
        pages['咨询'].includes('action="/api/inquiries"'),
      'site_notice',
    )
  verifySlots(pages, live)
}
