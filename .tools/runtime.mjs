import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const tools = dirname(fileURLToPath(import.meta.url))
export const root = resolve(tools, '..')
export const skills = resolve(root, '.agents/skills')
export const windows = process.platform === 'win32'

export function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(command + ' exited with ' + (result.signal ?? result.status))
}

export function npm(action, cwd) {
  const args = [action, '--no-audit', '--no-fund']
  if (windows) run('cmd.exe', ['/d', '/c', 'npm', ...args], cwd)
  else run('npm', args, cwd)
}

export function python(...args) {
  const choices = [['python3'], ['python'], ['py', '-3'], ['python3.13'], ['python3.12']]
  const uv = spawnSync('uv', ['--offline', '--no-cache', 'python', 'find', '3.13'], { encoding: 'utf8' })
  if (uv.status === 0) choices.push([uv.stdout.trim()])
  for (const [cmd, ...prefix] of choices) {
    const flags = [...prefix, '-I', '-B', '-X', 'utf8']
    const probe = spawnSync(cmd, [...flags, '-c', 'import sys; sys.exit(sys.version_info < (3,11))'])
    if (probe.status === 0) return run(cmd, [...flags, ...args])
  }
  throw Error('Install Python 3.11+ or uv.')
}
