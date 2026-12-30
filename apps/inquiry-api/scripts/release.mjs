import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { hash } from '../dist/store.js'
import { slots, files } from '../dist/slots.js'
import { paths, verify } from './check.mjs'
import { reports } from './reports.mjs'
import { runNpm } from './npm.mjs'

const prod = process.argv.includes('--production')
const engine = readFileSync('.nvmrc', 'utf8').trim()
if (process.versions.node !== engine) throw Error('Use Node ' + engine)
const target = 'release'
mkdirSync(reports.tests, { recursive: true })
mkdirSync(target, { recursive: true })

function check(args, report) {
  try {
    const output = runNpm(args, { stdio: report ? 'pipe' : 'inherit', encoding: 'utf8' })
    if (report) {
      writeFileSync(join(reports.tests, report), output)
      console.log('Passed ' + report)
    }
  } catch {
    throw Error('Review failed step ' + (report || args.at(-1)))
  }
}

function buildSites(...args) {
  try {
    execFileSync(process.execPath, ['scripts/sites.mjs', ...args], {
      windowsHide: true,
      stdio: 'inherit',
    })
  } catch {
    throw Error('Review failed step sites')
  }
}

check(['run', 'check'])
check(['test'], 'results.txt')
buildSites('--test')
check(['run', 'browser'], 'browser.txt')
verify()
if (prod) {
  buildSites()
  verify()
}

const json = (data) => JSON.stringify(data, null, 2) + '\n'
const material = files.map((file) => {
  const content = readFileSync('../web/public/' + file)
  return { file, bytes: content.length, sha256: hash(content) }
})
const inputs = new Map()
function include(source, name) {
  if (inputs.has(name)) throw Error('duplicate output')
  inputs.set(name, readFileSync(source))
}
function tree(source, dest, exclude = []) {
  for (const full of paths(source)) {
    const name = relative(source, full).replaceAll('\\', '/')
    if (!exclude.includes(name)) include(full, dest + '/' + name)
  }
}
tree('release/site', 'site', files)
tree('release/legacy', 'legacy', [files[1]])
tree('../admin/dist', 'admin')
tree('dist', 'service/dist')
for (const name of ['package.json', 'package-lock.json', '.env.example', '.nvmrc'])
  include(name, 'service/' + name)
for (const name of ['web', 'admin'])
  include('../' + name + '/package-lock.json', 'meta/' + name + '-lock.json')
for (const name of ['README.md', 'VERIFICATION.md']) include(name, 'meta/' + name)
include('../web/.env.example', 'meta/web.env.example')
include('../web/public/' + files[1], 'independent/' + files[1])
inputs.set(
  'meta/material.json',
  Buffer.from(json({ slots, material, film: files[1], poster: files[0] })),
)
const checksum = () =>
  [...inputs.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([file, bytes]) => hash(bytes) + '  ' + file + '\n')
    .join('')
const version = (prod ? 'production-' : 'rehearsal-') + hash(checksum()).slice(0, 16)
const dest = join(target, 'packages', version)
const meta = {
  version,
  production: prod,
  node: engine,
  schema: 4,
  slots: slots.length,
  checks: ['check', 'test', 'sites', 'browser', 'artifact inspection'],
}
inputs.set('meta/version.json', Buffer.from(json(meta)))
inputs.set('SHA256SUMS', Buffer.from(checksum()))
for (const [name, contents] of inputs) {
  const path = join(dest, name)
  mkdirSync(dirname(path), { recursive: true })
  if (!existsSync(path)) writeFileSync(path, contents, { flag: 'wx' })
  if (!readFileSync(path).equals(contents)) throw Error('Mismatch ' + name)
}
if (paths(dest).length !== inputs.size) throw Error('unexpected package file')
writeFileSync('release/latest.json', json({ ...meta, sha256sums: hash(inputs.get('SHA256SUMS')) }))
console.log('Verified ' + inputs.size + ' files in ' + dest)
