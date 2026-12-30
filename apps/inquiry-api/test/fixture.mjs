import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import ffprobe from '@ffprobe-installer/ffprobe'
import { Store } from '../dist/store.js'
import { application } from '../dist/app.js'
import { fakeIAM } from './iam.mjs'
export function message() {
  return {
    id: randomUUID(),
    name: '测试成员',
    company: '离线样本',
    contact: 'sample@example.invalid',
    version: 'preview',
    consent: true,
    source: 'scene',
    message: '<b>纯文本</b>',
  }
}
export function context(t) {
  const dir = mkdtempSync(join(tmpdir(), 'scint-test-'))
  const iam = fakeIAM()
  t.mock.method(globalThis, 'fetch', iam.fetch)
  const opt = {
    iam: iam.config,
    origin: 'https://site.test',
    notice: 'preview',
    days: 180,
    ffmpeg: ffmpeg.path,
    ffprobe: ffprobe.path,
    reserve: 1,
  }
  const db = new Store(join(dir, 'state'))
  const app = application(db, opt)
  t.after(async () => {
    await app.close()
    db.close()
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  })
  const request = (url, payload, headers = {}) =>
    app.inject({
      url,
      method: payload ? 'POST' : 'GET',
      payload,
      headers: { origin: opt.origin, ...headers },
    })
  const submit = async (b = message()) => (await request('/api/inquiries', b)).json().reference

  async function login(name = 'A', role = 'admin', previous) {
    const person = typeof name === 'string' ? iam.register(name, role) : name
    const start = await request('/api/admin/login', {})
    const callback = new URL(iam.redirect(start.json().url, person))
    const cookie =
      start.cookies[0].name +
      '=' +
      start.cookies[0].value +
      (previous ? '; ' + previous.headers.cookie : '')
    const path = callback.pathname + callback.search
    const res = await request(path, null, { cookie })
    if (res.statusCode !== 303) throw Error('login failed ' + res.body)
    const fresh = res.cookies.find((c) => c.name === '__Host-website')
    const headers = { cookie: fresh.name + '=' + fresh.value }
    const call = (path, body, extra) =>
      request('/api/admin/' + path, body, { ...headers, ...extra })
    const member = (await call('me')).json()
    headers['x-csrf-token'] = member.csrf
    return Object.assign(call, {
      headers,
      person,
      owner: person.owner,
      member,
      path,
      cookie,
      fresh,
    })
  }
  return { dir, opt, db, app, request, submit, login, iam }
}
