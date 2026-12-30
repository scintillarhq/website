import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'

export function fakeIAM() {
  const config = {
    issuer: 'https://identity.example.invalid',
    client: 'site',
    secret: randomUUID(),
    tenant: randomUUID(),
  }
  const pending = new Map(),
    sessions = new Map()
  const calls = []
  const directory = new Map()
  const department = randomUUID()
  const original = globalThis.fetch
  const reply = (data, status = 200) => Response.json(data, { status })
  const fake = {
    config,
    department,
    directory,
    calls,
    sessions,
    register(username, role = 'staff') {
      const subject = randomUUID()
      const actions = ['website.inquiry.read', 'website.inquiry.update']
      if (role === 'admin')
        actions.push(
          'website.inquiry.assign',
          'website.customer.read',
          'website.customer.update',
          'website.customer.assign',
          'website.notification.manage',
          'website.notification.receive',
          'website.media.read',
          'website.media.upload',
          'website.media.publish',
        )
      const person = {
        department,
        scope: role === 'admin' ? 'all' : 'self',
        version: 1,
        username,
        subject,
        owner: 'iam:' + subject + ':' + username,
        actions,
        grant: randomUUID(),
        active: true,
      }
      directory.set(subject, person)
      return person
    },
    redirect(url, person) {
      const u = new URL(url)
      const p = u.searchParams
      assert.equal(u.origin, config.issuer)
      assert.equal(u.pathname, '/oauth/authorize')
      assert.equal(p.get('client_id'), config.client)
      assert.equal(p.get('tenant_id'), config.tenant)
      assert.equal(p.get('code_challenge_method'), 'S256')
      assert.equal(p.get('state').length, 43)
      const code = randomUUID()
      pending.set(code, { p, person })
      return p.get('redirect_uri') + '?' + new URLSearchParams({ code, state: p.get('state') })
    },
    async fetch(url, options) {
      if (typeof url !== 'string' || !url.startsWith(config.issuer + '/'))
        return original(url, options)
      assert.equal(
        options.headers.Authorization,
        'Basic ' + Buffer.from(config.client + ':' + config.secret).toString('base64'),
      )
      assert.equal(options.redirect, 'error')
      assert.equal(options.credentials, 'omit')
      if (fake.offline) return reply({ error: 'authorization_unavailable' }, 503)
      const path = new URL(url).pathname
      if (path === '/oauth/token') {
        const p = new URLSearchParams(options.body)
        const code = p.get('code')
        const current = pending.get(code)
        pending.delete(code)
        assert.ok(current)
        assert.equal(p.get('grant_type'), 'authorization_code')
        assert.equal(p.get('redirect_uri'), current.p.get('redirect_uri'))
        assert.equal(
          createHash('sha256').update(p.get('code_verifier')).digest('base64url'),
          current.p.get('code_challenge'),
        )
        const context = randomUUID(),
          key = randomUUID()
        const { person } = current
        sessions.set(key, { person, context })
        return reply({
          audience: 'website',
          scope: 'workspace',
          token_type: 'Bearer',
          tenant_id: config.tenant,
          principal_type: 'internal',
          sub: person.subject,
          username: person.username,
          context_id: context,
          web_session: key,
          ...fake.tokens,
        })
      }
      if (path === '/internal/v1/web-sessions/logout') {
        assert.ok(sessions.delete(new URLSearchParams(options.body).get('web_session')))
        return reply({})
      }
      const check = JSON.parse(options.body)
      calls.push(check)
      assert.equal(check.tenant_id, config.tenant)
      if (
        path === '/internal/v1/assignee-access' ||
        path === '/internal/v1/notification-recipient'
      ) {
        assert.equal(options.headers['X-IAM-Credential'], undefined)
        const target = directory.get(check.principal_id)
        const assigning = path.endsWith('assignee-access')
        const action = assigning ? check.purpose : 'inquiry'
        const allowed = !!(
          target?.active &&
          target.actions.includes('website.' + action + '.read') &&
          (check.purpose === 'new_inquiry'
            ? target.scope === 'all' && target.actions.includes('website.inquiry.assign')
            : target.department === check.department_id) &&
          (assigning || target.actions.includes('website.notification.receive'))
        )
        return reply({ allowed, decision_id: randomUUID() })
      }
      assert.equal(path, '/internal/v1/workspace-access')
      assert.equal(check.application, 'website')
      const { person, context } = sessions.get(options.headers['X-IAM-Credential']) || {}
      const r = check.resource
      const results = check.actions.map((action) => {
        const scope = person?.scopes?.[action] || person?.scope
        const value =
          scope === 'all' ? '*' : scope === 'self' ? person?.subject : person?.department
        const fits = (o, d) =>
          scope === 'all' ||
          r.type === 'list' ||
          !!(o && (scope === 'self' ? o === value : d === value))
        if (
          !person?.active ||
          person.subject !== check.principal_id ||
          context !== check.context_id ||
          !person.actions.includes(action) ||
          !fits(r.owner_id, r.department_id) ||
          (action.endsWith('.assign') && !fits(r.target_owner_id, r.target_department_id))
        )
          return null
        return { action, matches: [{ id: randomUUID(), scope, value }] }
      })
      if (results.includes(null))
        return reply({ allowed: false, reason: 'ACCESS_DENIED', decision_id: randomUUID() })
      return reply({
        allowed: true,
        decision_id: randomUUID(),
        results,
        principal_type: 'internal',
        principal_id: person.subject,
        application: 'website',
        home_tenant_id: config.tenant,
        tenant_id: config.tenant,
        context_id: context,
        grant_id: person.grant,
        version: person.version,
        resource: r,
        ...fake.decision,
      })
    },
  }
  return fake
}
