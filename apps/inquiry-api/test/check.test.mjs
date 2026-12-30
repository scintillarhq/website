import test from 'node:test'
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { inspect, verifyOutput, verifyReports } from '../scripts/check.mjs'
import { reportPaths, reports } from '../scripts/reports.mjs'
import { context, message } from './fixture.mjs'

test('release refuses stale, incomplete or nested builds', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'scint-build-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const expected = ['app.js', 'server.js']
  writeFileSync(join(directory, 'app.js'), '')
  assert.throws(() => verifyOutput(directory, expected), /incomplete build/)
  writeFileSync(join(directory, 'server.js'), '')
  assert.doesNotThrow(() => verifyOutput(directory, expected))
  writeFileSync(join(directory, 'retired.js'), '')
  assert.throws(() => verifyOutput(directory, expected), /unexpected build/)
  mkdirSync(join(directory, 'nested'))
  assert.throws(
    () => verifyOutput(directory, [...expected, 'retired.js', 'nested']),
    /unexpected build/,
  )
})

test('artifact scan rejects private material and recognizes the public mailbox', () => {
  for (const file of [
    'apps/web/public/videos/raw.mp4',
    'state/site.sqlite',
    'uploads/draft',
    'apps/admin/.env',
  ]) {
    assert.throws(() => inspect(file, Buffer.from('test')))
  }
  assert.throws(() => inspect('output', Buffer.from(message().contact), true))
  assert.throws(() => inspect('output', Buffer.from('FEISHU_' + 'SIGNING_KEY=' + 'x'.repeat(32))))
  assert.throws(() =>
    inspect('index.html', Buffer.from('https://forms.example.invalid/unused'), true),
  )
  assert.throws(() => inspect('privacy.html', Buffer.from('飞书'), true))
  assert.doesNotThrow(() => inspect('index.html', Buffer.from('sales@scintillar.cn'), true))
})
test('rollback switch refuses new writes and preserves prior inquiries', async (t) => {
  const { opt, submit, request, db } = context(t)
  const ref = await submit()
  opt.paused = true
  assert.equal((await request('/api/inquiries', message())).statusCode, 503)
  assert.equal(db.one('SELECT 1 FROM delivery'), undefined)
  assert.deepEqual(
    db.all('SELECT ref FROM inquiries').map((row) => row.ref),
    [ref],
  )
})

test('local report paths keep test output, screenshots and resource measurements separate', () => {
  const root = resolve(import.meta.dirname, '../../../docs/reports')
  assert.equal(reports.tests, join(root, 'tests/inquiry-api'))
  assert.equal(reports.playwright, join(reports.tests, 'playwright'))
  assert.equal(reports.screenshots, join(root, 'screenshots/inquiry-api'))
  assert.equal(reports.benchmarks, join(root, 'benchmarks/inquiry-api'))
  const image = 'docs/reports/screenshots/inquiry-api/form.png'
  assert.throws(() => inspect(image, Buffer.from('test')), /local report/)
  assert.throws(() => inspect('site/' + image, Buffer.from('test'), true), /local report/)
})

test('release requires current nonempty test reports and inspects optional clean output', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'scint-report-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dirs = reportPaths(root)
  mkdirSync(dirs.tests, { recursive: true })
  mkdirSync(dirs.benchmarks, { recursive: true })
  for (const [dir, name] of [
    [dirs.tests, 'results.txt'],
    [dirs.tests, 'browser.txt'],
    [dirs.benchmarks, 'rss.json'],
  ]) {
    assert.throws(() => verifyReports(dirs), /ENOENT/)
    const file = join(dir, name)
    writeFileSync(file, '')
    assert.throws(() => verifyReports(dirs), /invalid test report/)
    writeFileSync(file, message().contact)
    assert.throws(() => verifyReports(dirs), /sensitive output/)
    writeFileSync(file, name.endsWith('.json') ? '{"workerPeakKiB":1}' : 'Passed')
  }
  assert.doesNotThrow(() => verifyReports(dirs))
  writeFileSync(join(dirs.tests, 'clean.txt'), message().contact)
  assert.throws(() => verifyReports(dirs), /sensitive output/)
})
