import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { tools, skills, run, npm, python, windows } from './.tools/runtime.mjs'

const [command, ...args] = process.argv.slice(2)
const modules = resolve(tools, 'node_modules')
const programs = {
  openspec: '@fission-ai/openspec/bin/openspec.js',
  'playwright-cli': '@playwright/cli/playwright-cli.js',
  browsers: 'playwright/cli.js',
}
const packages = {
  autoreview: resolve(tools, 'autoreview'),
  impeccable: resolve(tools, 'frontend-skills/impeccable'),
}

function execute(name, argv) {
  if (Object.hasOwn(programs, name)) {
    const file = resolve(modules, programs[name])
    if (!existsSync(file)) npm('ci', tools)
    return run(process.execPath, [file, ...argv])
  }
  if (name === 'musepool') return python(resolve(skills, 'musepool/scripts/muse_local.py'), ...argv)
  if (!Object.hasOwn(packages, name)) throw Error('Unknown tool: ' + name)
  const dir = packages[name]
  if (!existsSync(resolve(dir, 'SKILL.md'))) python(resolve(tools, 'archive.py'), name, dir)
  if (name === 'autoreview') return python(resolve(dir, 'scripts/autoreview'), ...argv)
  const os = windows ? 'windows' : process.platform
  const arch = windows ? 'x64' : process.arch
  const binary = resolve(dir, 'scripts/bin', os + '-' + arch, windows ? 'impeccable.exe' : 'impeccable')
  if (!existsSync(binary)) python(resolve(tools, 'engine.py'), binary)
  run(binary, argv)
}

function doctor() {
  const names = readdirSync(skills).filter((n) => existsSync(resolve(skills, n, 'SKILL.md')))
  if (names.length < 19) throw Error('Missing skill entries')
  for (const name of names) {
    const text = readFileSync(resolve(skills, name, 'SKILL.md'), 'utf8')
    if (!text.split(/\r?\n/).includes('name: ' + name)) throw Error('Invalid entry: ' + name)
  }
  console.log(names.length + ' skill entries found')
  for (const tool of ['openspec', 'playwright-cli', 'autoreview', 'impeccable'])
    execute(tool, ['--version'])
  execute('musepool', ['status'])
}

try {
  if (command === 'setup' || command === 'doctor') {
    doctor()
    if (command === 'setup') execute('browsers', ['install', 'chromium'])
  } else if (command === 'webapp-building' || command === 'backend-building') {
    const { scaffold } = await import('./.tools/scaffold.mjs')
    scaffold(command, args)
  } else if (!command || command === '--help') {
    console.log(
      'node skills.mjs setup | doctor | openspec | playwright-cli | browsers | musepool | autoreview | impeccable | webapp-building | backend-building',
    )
  } else execute(command, args)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
