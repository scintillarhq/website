import { execFileSync } from 'node:child_process'
import { mkdtempSync, cpSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
// Run via npm to reuse its CLI path without a platform-specific shell.
const sandbox = mkdtempSync(join(tmpdir(), 'scint-clean-'))
const root = join(sandbox, 'apps')
function npm(cwd, ...args) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, stdio: 'inherit' })
}
try {
  mkdirSync(root)
  cpSync('../contracts', join(root, 'contracts'), { recursive: true })
  for (const [name, entries] of Object.entries({
    admin: ['src', 'index.html', 'tsconfig.json'],
    'inquiry-api': ['src', 'test', 'scripts', 'browser', 'playwright.config.mjs', 'tsconfig.json'],
    web: ['public', 'src', 'test', 'tsconfig.json', 'astro.config.mjs', 'tailwind.config.mjs'],
  })) {
    const dest = join(root, name)
    mkdirSync(dest)
    for (const file of [...entries, 'package.json', 'package-lock.json'])
      cpSync(join('..', name, file), join(dest, file), { recursive: true })
    npm(
      dest,
      'ci',
      '--no-audit',
      '--no-fund',
      '--prefer-offline',
      '--fetch-retries=1',
      '--registry=https://registry.npmjs.org',
      '--replace-registry-host=always',
    )
  }
  const api = join(root, 'inquiry-api')
  npm(api, 'run', 'check')
  npm(api, 'test')
  execFileSync(process.execPath, ['scripts/sites.mjs', '--test'], { cwd: api, stdio: 'inherit' })
  npm(api, 'run', 'browser')
} finally {
  rmSync(sandbox, { recursive: true, force: true, maxRetries: 5 })
}
