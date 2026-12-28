import fs from 'node:fs'
import { resolve, join } from 'node:path'
import { parseArgs } from 'node:util'
import { spawnSync } from 'node:child_process'
import { tools, skills, run, npm, python } from './runtime.mjs'

const read = (path) => fs.readFileSync(path, 'utf8')
const json = (path) => JSON.parse(read(path))
const writeJson = (path, value) => fs.writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
const templates = join(skills, 'webapp-building/templates')

function frontend(dir, title, template = '0-origin') {
  const zip = join(templates, template, template + '.zip')
  if (!/^[\w-]+$/.test(template) || !fs.existsSync(zip)) throw Error('Unknown template: ' + template)
  python(join(tools, 'archive.py'), zip, dir)
  const manifest = join(dir, '.backend-features.json')
  if (fs.existsSync(manifest)) {
    const data = json(manifest)
    delete data.app_id
    writeJson(manifest, data)
    portableStart(join(dir, 'package.json'))
  }
  const html = join(dir, 'index.html')
  const escaped = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  fs.writeFileSync(
    html,
    read(html).replace(/<title>.*?<\/title>/is, () => '<title>' + escaped + '</title>'),
  )
  const info = join(templates, template, 'info.md')
  fs.copyFileSync(info, join(dir, 'info.md'))
  fs.appendFileSync(join(dir, '.gitignore'), '\nnode_modules/\n.env\n.env.local\n')
  console.log('Template notes:', join(dir, 'info.md'))
}

// Copy individual files to keep non-ASCII paths intact on Windows Node 22.
function copyTree(src, dest, force) {
  if (fs.lstatSync(src).isDirectory()) {
    fs.mkdirSync(dest, { recursive: true })
    for (const name of fs.readdirSync(src)) copyTree(join(src, name), join(dest, name), force)
  } else if (force || !fs.existsSync(dest)) {
    fs.copyFileSync(src, dest)
  }
}
function portableStart(pkg) {
  const data = json(pkg)
  data.scripts.start =
    "node --input-type=module -e \"process.env.NODE_ENV='production'; await import('./dist/boot.js')\""
  writeJson(pkg, data)
}

function backend(dir, feature) {
  const base = join(skills, 'backend-building/scripts')
  const manifest = join(dir, '.backend-features.json')
  const previous = fs.existsSync(manifest) ? json(manifest) : null
  const pkg = join(dir, 'package.json')
  if (!fs.existsSync(pkg) || !fs.existsSync(join(dir, 'src/main.tsx')))
    throw Error('Create a webapp-building project first.')
  if (!['db', 'auth', 'db,auth'].includes(feature)) throw Error('Use --features db or auth')
  const features = new Set(previous?.features ?? [])
  const patch = (name, ...args) => run(process.execPath, [join(base, 'lib', name + '.mjs'), dir, ...args])
  const wire = (name) => {
    const result = spawnSync(process.execPath, [join(base, 'lib', 'wire-' + name + '-tsx.mjs'), dir], {
      stdio: 'inherit',
    })
    if (result.status !== 0) console.warn('Check manual React wiring for ' + name)
  }
  if (!previous && ['api', 'contracts', 'db'].some((p) => fs.existsSync(join(dir, p)))) {
    throw Error('Existing backend found. Refusing to replace it.')
  }
  if (previous && feature !== 'db' && !features.has('auth')) {
    for (const file of ['api/context.ts', 'api/middleware.ts', 'contracts/types.ts']) {
      const original = read(join(base, 'template/base', file)).replaceAll('\r\n', '\n')
      if (read(join(dir, file)).replaceAll('\r\n', '\n') !== original)
        throw Error('Preserve local edits before adding auth: ' + file)
    }
  }
  const stages = previous ? [] : ['base']
  if (!features.has('db')) stages.push('db')
  if (feature !== 'db' && !features.has('auth')) stages.push('auth')
  if (!stages.length) return
  for (const stage of stages) {
    const src = join(base, 'template', stage)
    const copy = (from, to = from, force = false) => copyTree(join(src, from), join(dir, to), force)
    copy('api', 'api', stage === 'auth')
    if (stage !== 'db') {
      copy('contracts', 'contracts', stage === 'auth')
      copy('client-patches', 'src')
    }
    for (const file of fs.readdirSync(join(src, 'configs'))) {
      if (file === '.gitignore')
        fs.appendFileSync(join(dir, file), '\n' + read(join(src, 'configs', file)))
      else if (file !== 'package.json.feat') copy('configs/' + file, file)
    }
    fs.appendFileSync(join(dir, '.env.example'), '\n' + read(join(src, '.env.example')))
    patch('merge-package-json', join(src, 'configs/package.json.feat'))
    if (stage === 'base') {
      patch('patch-vite-config')
      patch('merge-tsconfig')
      wire('main')
    } else if (stage === 'db') {
      copy('db')
      patch('patch-env-ts', JSON.stringify({ databaseUrl: 'required("DATABASE_URL")' }))
      features.add('db')
    } else {
      patch('merge-schema', join(src, 'db/schema.users.ts'))
      patch('patch-router-auth')
      patch('patch-boot-auth')
      patch(
        'patch-env-ts',
        JSON.stringify({
          kimiAuthUrl: 'required("KIMI_AUTH_URL")',
          kimiOpenUrl: 'required("KIMI_OPEN_URL")',
          ownerUnionId: 'process.env.OWNER_UNION_ID ?? ""',
        }),
      )
      wire('app')
      features.add('auth')
    }
  }
  portableStart(pkg)
  writeJson(manifest, { version: 1, ...previous, features: [...features] })
  console.log('Configure local services using .env.example before starting the backend.')
}

export function scaffold(command, args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      dir: { type: 'string' },
      features: { type: 'string' },
      'skip-install': { type: 'boolean' },
      list: { type: 'boolean' },
    },
  })
  const web = command === 'webapp-building'
  if (web && values.list) {
    console.log(
      fs
        .readdirSync(templates)
        .filter((n) => fs.existsSync(join(templates, n, n + '.zip')))
        .join('\n'),
    )
    return
  }
  if (!positionals[0] || positionals.length > (web ? 2 : 1))
    throw Error('Provide a title, optional web template and --dir <path>.')
  const dir = resolve(values.dir || process.env.PROJECT_PATH || 'app')
  if (web) frontend(dir, ...positionals)
  else backend(dir, values.features || 'auth')
  if (!values['skip-install']) npm('install', dir)
}
