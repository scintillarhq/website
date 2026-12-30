import { execFileSync } from 'node:child_process'
import { win32 } from 'node:path'

// npm prepends each ancestor's .bin on every run. Repeating them in cmd.exe
// can drop PATH entirely on deep checkouts. Keep unrelated entries in order.
export function npmEnvironment(cwd, env, platform) {
  if (platform !== 'win32') return env
  const key = Object.keys(env).find((name) => name.toLowerCase() === 'path')
  if (!key || !env[key]) return env

  const bins = new Set()
  let directory = win32.resolve(cwd)
  while (true) {
    bins.add(win32.join(directory, 'node_modules', '.bin').toLowerCase())
    const parent = win32.dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  const entries = env[key].split(win32.delimiter)
  const kept = entries.filter((entry) => !bins.has(win32.normalize(entry).toLowerCase()))
  return { ...env, [key]: kept.join(win32.delimiter) }
}

export function runNpm(args, options = {}) {
  const { cwd = process.cwd(), env = process.env } = options
  return execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    windowsHide: true,
    ...options,
    env: npmEnvironment(cwd, env, process.platform),
  })
}
