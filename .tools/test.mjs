import assert from 'node:assert/strict'
import fs from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { skills, root } from './runtime.mjs'

function cli(...args) {
  const result = spawnSync(process.execPath, ['skills.mjs', ...args], { cwd: root, encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr || result.stdout)
  return result.stdout
}
const entries = fs.readdirSync(skills).filter((n) => fs.existsSync(join(skills, n, 'SKILL.md')))
assert.equal(entries.filter((n) => n.startsWith('openspec-')).length, 12)
for (const n of [
  'musepool',
  'impeccable',
  'autoreview',
  'webapp-building',
  'backend-building',
  'playwright-cli',
  'content-creation',
])
  assert(entries.includes(n))
const temp = fs.mkdtempSync(join(root, '.tools/.setup-test-'))
const dir = join(temp, '示例 app')
const read = (file) => fs.readFileSync(join(dir, file), 'utf8')
const flags = ['--dir', dir, '--skip-install']
try {
  const list = cli('webapp-building', '--list').trim().split(/\r?\n/)
  assert(list.includes('0-origin') && list.length >= 24)
  cli('webapp-building', '例 & <demo>', ...flags)
  assert.match(read('index.html'), /例 &amp; &lt;demo&gt;/)
  assert.throws(() => cli('webapp-building', 'again', ...flags), /FileExistsError/)
  cli('backend-building', 'example', '--features', 'db', ...flags)
  assert.deepEqual(JSON.parse(read('.backend-features.json')).features, ['db'])
  assert(!fs.existsSync(join(dir, '.env')))
  fs.writeFileSync(join(dir, '.env'), 'TEST_MARKER=keep')
  cli('backend-building', 'example', ...flags)
  const schema = read('db/schema.ts')
  cli('backend-building', 'example', ...flags)
  assert.equal(read('db/schema.ts'), schema)
  assert.equal(read('.env'), 'TEST_MARKER=keep')
  assert.match(read('src/main.tsx'), /<TRPCProvider>/)
  assert.match(read('src/App.tsx'), /<Login/)
  assert.match(read('api/lib/env.ts'), /KIMI_AUTH_URL/)
  assert.match(read('.env.example'), /DATABASE_URL/)
  assert(!fs.existsSync(join(dir, 'node_modules')))
  cli('webapp-building', 'other', '1-cyber-rain-frontend', '--dir', join(temp, 'other'), '--skip-install')
  const full = join(temp, 'full')
  cli('webapp-building', 'full', '9-moon-note-fullstack', '--dir', full, '--skip-install')
  assert(!JSON.parse(fs.readFileSync(join(full, '.backend-features.json'), 'utf8')).app_id)
  console.log('Skill discovery, template extraction and incremental backend checks passed.')
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
