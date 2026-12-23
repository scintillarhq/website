import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import ffprobe from '@ffprobe-installer/ffprobe'
import { Store } from '../dist/store.js'
import { application } from '../dist/app.js'
import { enroll } from '../dist/accounts.js'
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
  const opt = {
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
  async function login(name = 'A', role = 'admin') {
    const password = randomUUID()
    const factor = await enroll(db, name, role, password)
    const data = { name, password, code: factor.generate() }
    const res = await request('/api/admin/login', data)
    if (res.statusCode !== 200) throw Error('login failed ' + res.body)
    const headers = { cookie: res.headers['set-cookie'].split(';')[0], 'x-csrf-token': res.json().csrf }
    const call = (path, body, extra) => request('/api/admin/' + path, body, { ...headers, ...extra })
    return Object.assign(call, { headers, data, factor })
  }
  return { dir, opt, db, app, request, submit, login }
}
