import { DatabaseSync, type SQLInputValue, type SQLOutputValue } from 'node:sqlite'
import { salesSchema } from './sales-schema.js'
import { mkdirSync, statfsSync, statSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash, randomBytes } from 'node:crypto'

export class Fault extends Error {
  status: number
  constructor(status: number, code: string) {
    super(code)
    this.status = status
  }
}
export function requireThat(ok: unknown, code = 'invalid', status = 400): asserts ok {
  if (!ok) throw new Fault(status, code)
}
export function str(v: unknown, max: number, optional = false) {
  if (optional && v == null) return ''
  requireThat(
    typeof v === 'string' && v.length <= max && !v.includes('\0') && (optional || v.trim()),
  )
  return v.trim()
}
export function payload(v: unknown): Record<string, unknown> {
  requireThat(v && typeof v === 'object' && !Array.isArray(v))
  return v as Record<string, unknown>
}
export const token = () => randomBytes(32).toString('hex')
export const hash = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')
export const day = 86400000
type Row = Record<string, SQLOutputValue>
export const migrations = [
  `CREATE TABLE users(name TEXT PRIMARY KEY,role TEXT NOT NULL CHECK(role IN ('admin','staff')),password TEXT NOT NULL, secret TEXT NOT NULL,enabled INTEGER DEFAULT 1, counter INTEGER DEFAULT -1);
CREATE TABLE sessions(id TEXT PRIMARY KEY,user TEXT REFERENCES users(name),csrf TEXT,expires INTEGER);
CREATE TABLE audit(at INTEGER NOT NULL,actor TEXT,action TEXT,subject TEXT,result TEXT);
CREATE TABLE inquiries(
 ref TEXT PRIMARY KEY, request TEXT UNIQUE, fingerprint TEXT,created INTEGER NOT NULL, source TEXT, name TEXT,company TEXT,contact TEXT,industry TEXT,topic TEXT,message TEXT,
 consent INTEGER,notice TEXT,owner TEXT REFERENCES users(name),status TEXT DEFAULT '待处理',due INTEGER,version INTEGER DEFAULT 1);
CREATE TABLE events(ref TEXT REFERENCES inquiries ON DELETE CASCADE, actor TEXT,at INTEGER,note TEXT,status TEXT,owner TEXT,due INTEGER);
CREATE TABLE delivery(ref TEXT PRIMARY KEY REFERENCES inquiries ON DELETE CASCADE, state TEXT DEFAULT 'pending',attempt INTEGER DEFAULT 0,next INTEGER DEFAULT 0,lease TEXT);
CREATE TABLE imports(origin TEXT PRIMARY KEY,ref TEXT UNIQUE REFERENCES inquiries ON DELETE CASCADE,batch TEXT);
CREATE TABLE erased(ref TEXT PRIMARY KEY,origin TEXT,at INTEGER);
CREATE INDEX inquiry_time ON inquiries(created DESC);
CREATE INDEX event_ref ON events(ref);`,
  `CREATE TABLE assets(id TEXT PRIMARY KEY,slot TEXT,digest TEXT,size INTEGER,width INTEGER,height INTEGER,duration REAL,actor TEXT,created INTEGER);
CREATE TABLE editions(id INTEGER PRIMARY KEY,parent INTEGER,manifest TEXT,actor TEXT,rights TEXT,created INTEGER,active INTEGER DEFAULT 0);
CREATE UNIQUE INDEX active_edition ON editions(active) WHERE active=1;`,
  `ALTER TABLE imports ADD COLUMN original_source TEXT;
CREATE INDEX erased_origin ON erased(origin);
CREATE INDEX delivery_due ON delivery(state,next);`,
  salesSchema,
]
export class Store {
  db: DatabaseSync
  root: string
  constructor(root: string, readOnly = false, upgrade = false) {
    this.root = resolve(root)
    if (readOnly) {
      this.db = new DatabaseSync(join(this.root, 'site.sqlite'), { readOnly: true })
      this.db.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=5000')
      return
    }
    mkdirSync(this.root, { recursive: true, mode: 0o700 })
    const file = join(this.root, 'site.sqlite')
    const exists = existsSync(file)
    this.db = new DatabaseSync(file)
    try {
      const current = this.preflight()
      requireThat(
        !exists || current.version === migrations.length || upgrade,
        'offline_migration_required',
      )
      if (exists && current.version < migrations.length)
        requireThat(
          current.version > 0 && current.capacity && current.integrity,
          'migration_preflight',
        )

      this.db.exec(
        'PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL',
      )
      this.tx(() => {
        const version = this.one<{ user_version: number }>('PRAGMA user_version')!.user_version
        requireThat(version <= migrations.length, 'newer_schema')
        for (let i = version; i < migrations.length; i++)
          this.db.exec(migrations[i] + 'PRAGMA user_version=' + (i + 1))
        requireThat(!this.one('PRAGMA foreign_key_check'), 'integrity')
      })
    } catch (error) {
      this.close()
      throw error
    }
  }
  preflight() {
    const version = this.one<{ user_version: number }>('PRAGMA user_version')!.user_version
    const disk = statfsSync(this.root)
    const capacity =
      disk.bavail * disk.bsize >
      2 * statSync(join(this.root, 'site.sqlite')).size + 16 * 1024 * 1024
    const integrity =
      this.one('PRAGMA quick_check')?.quick_check === 'ok' && !this.one('PRAGMA foreign_key_check')
    return { version, target: migrations.length, capacity, integrity }
  }
  one<T extends Row = Row>(sql: string, ...args: SQLInputValue[]): T | undefined {
    return this.db.prepare(sql).get(...args) as T | undefined
  }
  all<T extends Row = Row>(sql: string, ...args: SQLInputValue[]): T[] {
    return this.db.prepare(sql).all(...args) as T[]
  }
  run(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).run(...args)
  }
  tx<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const value = fn()
      this.db.exec('COMMIT')
      return value
    } catch (e) {
      if (this.db.isTransaction) this.db.exec('ROLLBACK')
      throw e
    }
  }
  audit(actor: string, action: string, subject = '', result = 'ok') {
    this.run('INSERT INTO audit VALUES(?,?,?,?,?)', Date.now(), actor, action, subject, result)
  }
  ready() {
    this.tx(() => {
      requireThat(
        this.one('PRAGMA user_version')?.user_version === migrations.length,
        'schema',
        503,
      )
      this.run('DELETE FROM sessions WHERE expires<=?', Date.now())
    })
  }
  close() {
    this.db.close()
  }
}
export type Options = {
  origin: string
  notice: string
  days: number
  ffmpeg?: string
  ffprobe?: string
  quota?: number
  reserve?: number
  paused?: boolean
  visitorOnly?: boolean
  adminOnly?: boolean
  alerts?: import('./alerts.js').AlertConfig
}
