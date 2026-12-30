import type { Member } from '../../contracts/admin.js'
import {
  eligible,
  permission,
  uuid,
  type Kind,
  type Resource,
  type Scope,
  type Staff,
  type StaffIAM,
} from './accounts.js'
import { requireThat, str, type Store } from './store.js'

export type Ownership = { owner: string | null; department: string | null }
export type RecordState = Ownership & { version: number }
export const principal = (owner: string) => owner.split(':')[1]

export function visible(scope: Scope | null, name: string, column = '') {
  const conditions: string[] = [],
    args: string[] = []
  if (scope?.all) return { sql: '1', args }
  if (scope?.self) {
    conditions.push(column + 'owner=?')
    args.push(name)
  }
  if (scope?.departments.length) {
    conditions.push(
      column +
        'owner IS NOT NULL AND ' +
        column +
        'department IN (' +
        scope.departments.map(() => '?').join(',') +
        ')',
    )
    args.push(...scope.departments)
  }
  return { sql: '(' + (conditions.join(' OR ') || '0') + ')', args }
}

export function ownership(
  store: Store,
  input: Record<string, unknown>,
  previous: Ownership,
): Ownership {
  const owner =
    input.owner === undefined ? previous.owner : input.owner === null ? null : str(input.owner, 180)
  if (!owner) return { owner: null, department: null }
  if (uuid(owner)) {
    const prefix = 'iam:' + owner + ':'
    const known = store.one<{ name: string }>(
      'SELECT name FROM users WHERE substr(name,1,?)=? AND enabled=0',
      prefix.length,
      prefix,
    )
    // A previously unseen assignee is materialized only after IAM approval, inside the write transaction.
    requireThat(uuid(input.department), 'assignment')
    return { owner: known?.name ?? prefix + owner, department: input.department }
  }
  const department = input.department ?? (previous.owner === owner ? previous.department : null)
  requireThat(
    uuid(department) &&
      /^iam:[0-9a-f-]{36}:/i.test(owner) &&
      uuid(principal(owner)) &&
      store.one('SELECT 1 FROM users WHERE name=? AND enabled=0', owner),
    'assignment',
  )
  return { owner, department }
}

export function persistOwner(store: Store, owner: string | null) {
  if (!owner) return
  const prefix = 'iam:' + principal(owner) + ':'
  const saved = store.one<{ name: string }>(
    'SELECT name FROM users WHERE substr(name,1,?)=? AND enabled=0',
    prefix.length,
    prefix,
  )
  if (saved) {
    requireThat(owner === saved.name, 'conflict', 409)
    return
  }
  requireThat(owner === prefix + principal(owner), 'assignment')
  store.run("INSERT INTO users(name,role,password,secret,enabled) VALUES(?,'staff','','',0)", owner)
}

function record(kind: Kind, id: string, entry: Ownership, target?: Ownership): Resource {
  return {
    type: kind,
    id: kind + '-' + id,
    ...(entry.owner && entry.department
      ? { owner_id: principal(entry.owner), department_id: entry.department }
      : {}),
    ...(target?.owner && target.department
      ? { target_owner_id: principal(target.owner), target_department_id: target.department }
      : {}),
  }
}

export class Access {
  constructor(
    private store: Store,
    private iam: StaffIAM,
    private staff: Staff,
    readonly actor: string,
    private active: () => boolean,
  ) {}
  private checks: Array<() => boolean> = []
  validate() {
    requireThat(this.active(), 'unauthorized', 401)
    requireThat(
      this.checks.every((check) => check()),
      'conflict',
      409,
    )
  }
  check(resource: Resource, ...actions: string[]) {
    return permission(this.iam, this.staff, resource, ...actions)
  }
  list(kind: Kind, verb = 'read') {
    return this.check({ type: 'list', id: kind }, kind + '.' + verb)
  }
  notifications() {
    return this.check({ type: 'tenant', id: this.iam.tenant }, 'notification.manage')
  }
  async capabilities(csrf: string): Promise<Member> {
    const [read, update, assign, customers, edit, transfer, media, alerts] = await Promise.all([
      this.list('inquiry'),
      this.list('inquiry', 'update'),
      this.list('inquiry', 'assign'),
      this.list('customer'),
      this.list('customer', 'update'),
      this.list('customer', 'assign'),
      this.check({ type: 'media', id: 'media-library' }, 'media.read'),
      this.notifications(),
    ])
    requireThat(read || customers || media || alerts, 'unauthorized', 401)
    return {
      name: this.actor,
      role: assign ? 'admin' : 'staff',
      csrf,
      canUpdate: !!update,
      canMedia: !!media,
      canRead: !!read,
      canCustomers: !!customers,
      canEditCustomers: !!edit,
      canAssignCustomers: !!transfer,
      canAlerts: !!alerts,
    }
  }
  async createCustomer(id: string, entry: Ownership) {
    const self = entry.owner === this.actor
    const resource = record('customer', id, entry)
    requireThat(await this.check(resource, 'customer.read', 'customer.update'), 'forbidden', 403)
    if (entry.owner) {
      if (!self)
        requireThat(
          await this.check(
            record('customer', id, { owner: null, department: null }, entry),
            'customer.assign',
          ),
          'forbidden',
          403,
        )
      requireThat(
        await eligible(this.iam, principal(entry.owner), 'customer', entry.department!),
        'assignment',
        403,
      )
    }
  }
  async record(
    kind: Kind,
    id: string,
    edit = false,
    target?: Record<string, unknown>,
    retry = false,
  ) {
    requireThat(uuid(id), 'missing', 404)
    const table = kind === 'inquiry' ? 'inquiries WHERE ref=?' : 'customers WHERE id=?'
    const read = () =>
      this.store.one<RecordState>('SELECT owner,department,version FROM ' + table, id)
    const previous = read()
    requireThat(previous, 'missing', 404)
    this.checks.push(() => {
      const row = read()
      return (
        row?.version === previous.version &&
        row.owner === previous.owner &&
        row.department === previous.department
      )
    })
    const resource = record(kind, id, previous)
    if (!(await this.check(resource, kind + '.read'))) {
      requireThat(await this.list(kind), 'unauthorized', 401)
      requireThat(false, 'missing', 404)
    }
    const next = target ? ownership(this.store, target, previous) : previous
    const move = previous.owner !== next.owner || previous.department !== next.department
    if (edit) requireThat(await this.check(resource, kind + '.update'), 'forbidden', 403)
    if (move || retry) {
      requireThat(
        await this.check(record(kind, id, previous, next), kind + '.assign'),
        'forbidden',
        403,
      )
      if (move && next.owner)
        requireThat(
          await eligible(this.iam, principal(next.owner), kind, next.department!),
          'assignment',
          403,
        )
    }
    return { previous, next, move }
  }
}
