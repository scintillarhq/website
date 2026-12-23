import { parse } from 'csv-parse/sync'
import { randomUUID } from 'node:crypto'
import { Store, hash, str, requireThat } from './store.js'
import { inquiryFields } from './inquiry-fields.js'

function timestamp(input: string) {
  const match = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)(\.\d{1,3})?(Z|[+-]\d\d:\d\d)?$/.exec(input)
  requireThat(match)
  const [, date, time, ms, zone] = match
  const local = date + 'T' + time
  const result = Date.parse(local + (ms || '') + (zone || '+08:00'))
  requireThat(
    Number.isFinite(result) &&
      result <= Date.now() &&
      new Date(local + 'Z').toISOString().slice(0, 19) === local,
  )
  return result
}
export function ingest(db: Store, table: string, csv: string, commit = false) {
  const source = str(table, 120)
  const records = parse(csv, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
  }) as string[][]
  const headers = records.shift() || []
  requireThat(
    ['record_id', '姓名', '公司', '联系方式', '提交时间', '留言'].every((h) =>
      headers.includes(h),
    ) && headers.length === new Set(headers).size,
    'headers',
  )
  const batch = randomUUID()
  const report = {
    commit,
    batch,
    total: records.length,
    added: 0,
    skipped: 0,
    issues: [] as { row: number; reason: string }[],
  }
  function processRows() {
    const seen = new Map<string, string>()
    for (const [index, row] of records.entries()) {
      const get = (field: string) => row[headers.indexOf(field)]
      const issue = (reason: string) => report.issues.push({ row: index + 2, reason })
      if (row.length !== headers.length) {
        issue('columns')
        continue
      }
      if (!get('record_id')?.trim()) {
        issue('missing_id')
        continue
      }
      let created: number,
        values: ReturnType<typeof inquiryFields>,
        origin: string,
        original: string
      try {
        original = str(get('来源'), 120, true)
        origin = hash(JSON.stringify([source, str(get('record_id'), 160)]))
        created = timestamp(get('提交时间'))
        values = inquiryFields(
          {
            name: get('姓名'),
            company: get('公司'),
            contact: get('联系方式'),
            industry: get('所属行业'),
            topic: get('咨询方向'),
            message: get('留言'),
          },
          'import',
        )
      } catch {
        issue('invalid')
        continue
      }
      const fingerprint = hash(
        JSON.stringify(original ? [created, ...values, original] : [created, ...values]),
      )
      if (db.one('SELECT ref FROM erased WHERE origin=?', origin)) {
        issue('erased')
        continue
      }
      const previous =
        seen.get(origin) ||
        db.one<{ fingerprint: string }>(
          'SELECT fingerprint FROM imports JOIN inquiries USING(ref) WHERE origin=?',
          origin,
        )?.fingerprint
      if (previous) {
        if (previous === fingerprint) report.skipped++
        else issue('changed')
        continue
      }
      seen.set(origin, fingerprint)
      report.added++
      if (!commit) continue
      const ref = randomUUID()
      db.run(
        "INSERT INTO inquiries(ref,fingerprint,created,source,name,company,contact,industry,topic,message) VALUES(?,?,?,'import',?,?,?,?,?,?)",
        ref,
        fingerprint,
        created,
        ...values,
      )
      db.run(
        'INSERT INTO imports(origin,ref,batch,original_source) VALUES(?,?,?,?)',
        origin,
        ref,
        batch,
        original,
      )
    }
    if (commit) db.audit('operator', 'import', batch)
    return report
  }
  return commit ? db.tx(processRows) : processRows()
}
