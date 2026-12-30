import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync, lstatSync, existsSync } from 'node:fs'
import { basename, join, resolve, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { reports } from './reports.mjs'
export function paths(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name))
    .sort()
}
export function inspect(name, bytes, publicOutput = false) {
  if (/(?:^|\/)docs\/reports\//i.test(name)) throw Error('unexpected local report ' + name)
  if (
    /(?:^|\/)(?:uploads?|state|backups?|dist|node_modules|private|test-results|release)\//i.test(
      name,
    ) &&
    !publicOutput
  )
    throw Error('unexpected material ' + name)
  if (
    /(?:\.mp4|\.mov|\.avi|\.sqlite(?:-wal|-shm)?|\.ndjson|\.pem|\.pfx|\.key|\.db|\/\.env(?:\..+)?)$/i.test(
      name,
    ) &&
    !name.endsWith('.env.example')
  )
    throw Error('restricted file ' + name)
  if (
    bytes.toString('ascii', 4, 8) === 'ftyp' ||
    bytes.toString('ascii', 0, 15) === 'SQLite format 3'
  )
    throw Error('unexpected file type ' + name)
  if (bytes.subarray(0, 512).includes(0)) return
  const content = bytes.toString('utf8')
  const rules = [
    /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----/,
    /https?:\/\/open\.feishu\.cn\/open-apis\/bot\/v2\/hook\/[\da-f-]{20,}/i,
    /LTAI[a-zA-Z\d]{16,}/,
    /otpauth:\/\/totp\/[^\s]+secret=[a-zA-Z\d]{16,}/i,
    /^FEISHU_(?:HOOK|SIGNING_KEY)[ \t]*=[ \t]*\S{8}/m,
  ]
  if (
    !publicOutput &&
    !name.includes('/test/fixture') &&
    !name.match(/\/inquiry-api\/(?:browser|test|scripts)\//)
  )
    rules.push(
      /\b1[3-9]\d{9}\b/,
      /(?:^|\n)(?:record_id,|姓名,公司,联系方式)|"(?:contact|联系方式)"\s*:\s*"[^"]{7}/,
    )
  if (publicOutput) {
    rules.push(
      /测试成员|离线样本|sample@example\.invalid|qa@example\.invalid|下周回访|13800000000|FEISHU_HOOK|FEISHU_SIGNING_KEY|feishu\.cn|forms\.example\.invalid|飞书|群通知/i,
      /\b1[3-9]\d{9}\b/,
      /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi,
    )
    for (const key of ['FEISHU_HOOK', 'FEISHU_SIGNING_KEY'])
      if (process.env[key] && content.includes(process.env[key]))
        throw Error('protected setting ' + name)
  }
  for (const pattern of rules) {
    const hits = content.match(pattern) || []
    if (hits.some((value) => value !== 'sales@scintillar.cn'))
      throw Error('sensitive output ' + name)
  }
}
// tsc and esbuild can leave files behind after a rename. The receiver accepts only flat output.
export function verifyOutput(directory, expected) {
  if (!lstatSync(directory).isDirectory()) throw Error('invalid build directory')
  const remaining = new Set(expected)
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !remaining.delete(entry.name)) {
      throw Error('unexpected build output in ' + directory + ' (rebuild from a clean directory)')
    }
  }
  if (remaining.size) throw Error('incomplete build output in ' + directory)
}

export function verifyReports(dirs = reports) {
  for (const file of [
    join(dirs.tests, 'results.txt'),
    join(dirs.tests, 'browser.txt'),
    join(dirs.benchmarks, 'rss.json'),
    join(dirs.tests, 'clean.txt'),
  ]) {
    if (basename(file) === 'clean.txt' && !existsSync(file)) continue
    const stat = lstatSync(file)
    if (!stat.isFile() || !stat.size) throw Error('invalid test report ' + basename(file))
    inspect(basename(file), readFileSync(file), true)
  }
}

export function verify() {
  const modules = readdirSync('src', { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^[A-Za-z0-9_-]+\.ts$/.test(entry.name))
    .map((entry) => entry.name.replace(/\.ts$/, '.js'))
  verifyOutput('dist', modules)
  verifyOutput('../admin/dist', ['index.html', 'main.js', 'main.css'])
  for (const name of modules) inspect('service/' + name, readFileSync(join('dist', name)))

  const root = resolve('../..')
  const list = (args) =>
    execFileSync('git', ['ls-files', '-z', ...args], { cwd: root, encoding: 'utf8' })
      .split('\0')
      .filter(Boolean)
  const names = new Set([
    ...list(['--cached']),
    ...list(['--others', '--exclude-standard', '--', 'apps']),
  ])
  for (const name of names) {
    const file = resolve(root, name)
    if (existsSync(file) && statSync(file).isFile()) inspect(name, readFileSync(file))
  }
  let count = 0
  for (const dir of ['../admin/dist', 'release/site', 'release/legacy']) {
    for (const file of paths(dir)) {
      const name = relative(dir, file).replaceAll('\\', '/')
      const bytes = readFileSync(file)
      // Astro copies the separately supplied film into its local preview.
      if (name === 'videos/hero.mp4' && bytes.equals(readFileSync('../web/public/videos/hero.mp4')))
        continue
      inspect(name, bytes, true)
      count++
    }
  }
  verifyReports()
  console.log(
    'Checked ' + names.size + ' repository paths and ' + count + ' bundled files plus test reports',
  )
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) verify()
