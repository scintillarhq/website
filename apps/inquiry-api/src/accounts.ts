import { createHash, randomBytes } from 'node:crypto'
import { requireThat, type Store } from './store.js'

const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v)
const opaque = (v: unknown): v is string =>
  typeof v === 'string' && /^[A-Za-z0-9._~-]{1,256}$/.test(v)

export type StaffIAM = { issuer: string; client: string; secret: string; tenant: string }
export type Login = { state: string; verifier: string; expires: number }
export type Staff = { subject: string; username: string; context: string; webSession: string }
export type Resource = { type: 'inquiry' | 'media'; id: string }

export function staffConfig(env: NodeJS.ProcessEnv, origin: string): StaffIAM | undefined {
  const {
    IAM_ISSUER: issuer,
    IAM_CLIENT_ID: client,
    IAM_CLIENT_SECRET: secret,
    IAM_PLATFORM_TENANT_ID: tenant,
  } = env
  if (!issuer && !client && !secret && !tenant) return
  requireThat(
    issuer &&
      URL.canParse(issuer) &&
      client &&
      /^[a-z][a-z0-9_-]{1,63}$/.test(client) &&
      opaque(secret) &&
      uuid(tenant),
    'iam_settings',
  )
  const url = new URL(issuer)
  const local =
    origin.startsWith('http://localhost:') &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  requireThat(
    url.origin === issuer && (url.protocol === 'https:' || (local && url.protocol === 'http:')),
    'iam_settings',
  )
  return { issuer, client, secret, tenant }
}

// The staff portal implements only the browser authorization-code flow.
// Client authentication is confined to IAM's back-channel protocol.
export function begin(config: StaffIAM, redirect: string) {
  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.client,
    redirect_uri: redirect,
    tenant_id: config.tenant,
    state,
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  })
  return {
    login: { state, verifier, expires: Date.now() + 600000 },
    url: config.issuer + '/oauth/authorize?' + params,
  }
}

async function post(
  config: StaffIAM,
  path: string,
  body: URLSearchParams | object,
  session?: string,
) {
  const form = body instanceof URLSearchParams
  const response = await fetch(config.issuer + path, {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    credentials: 'omit',
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: 'Basic ' + Buffer.from(config.client + ':' + config.secret).toString('base64'),
      'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json',
      Accept: 'application/json',
      ...(session ? { 'X-IAM-Credential': session } : {}),
    },
    body: form ? body.toString() : JSON.stringify(body),
  })
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel()
    throw Error('iam_unavailable')
  }
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 65536) throw Error('iam_invalid')
      chunks.push(value)
    }
  } finally {
    await reader.cancel()
  }
  const data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  requireThat(data && typeof data === 'object' && !Array.isArray(data), 'unavailable', 503)
  return data as Record<string, unknown>
}

export async function exchange(
  config: StaffIAM,
  redirect: string,
  login: Login,
  params: URLSearchParams,
): Promise<Staff> {
  const code = params.get('code')
  requireThat(
    login.expires > Date.now() &&
      params.size === 2 &&
      params.get('state') === login.state &&
      opaque(code),
    'login',
    401,
  )
  const data = await post(
    config,
    '/oauth/token',
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      code_verifier: login.verifier,
      redirect_uri: redirect,
    }),
  )
  requireThat(
    data.audience === 'website' &&
      data.principal_type === 'internal' &&
      data.tenant_id === config.tenant &&
      data.scope === '*' &&
      uuid(data.sub) &&
      uuid(data.context_id) &&
      opaque(data.web_session) &&
      data.token_type === 'Bearer' &&
      typeof data.username === 'string' &&
      /^[^\x00-\x1f]{1,128}$/.test(data.username),
    'unauthorized',
    403,
  )
  return {
    subject: data.sub,
    username: data.username,
    context: data.context_id,
    webSession: data.web_session,
  }
}

export async function allowed(
  config: StaffIAM,
  staff: Staff,
  resource: Resource,
  actions: string[],
) {
  const result = await post(
    config,
    '/internal/v1/authorize-batch',
    {
      credential_type: 'session',
      context_id: staff.context,
      application: 'website',
      tenant_id: config.tenant,
      resource,
      actions: actions.map((action) => 'website.' + action),
    },
    staff.webSession,
  )
  requireThat(
    opaque(result.decision_id) &&
      typeof result.allowed === 'boolean' &&
      Array.isArray(result.results) &&
      result.results.length === actions.length &&
      result.results.every((v) => typeof v === 'boolean') &&
      result.allowed === result.results.every(Boolean),
    'unavailable',
    503,
  )
  if (!result.allowed) return false
  requireThat(
    result.application === 'website' &&
      result.principal_type === 'internal' &&
      result.principal_id === staff.subject &&
      result.tenant_id === config.tenant &&
      result.home_tenant_id === config.tenant &&
      result.scope === '*' &&
      uuid(result.grant_id),
    'unauthorized',
    403,
  )
  return true
}

export async function logout(config: StaffIAM, staff: Staff) {
  const out = await post(
    config,
    '/internal/v1/web-sessions/logout',
    new URLSearchParams({ web_session: staff.webSession }),
  )
  requireThat(!Object.keys(out).length, 'unavailable', 503)
}

export function rememberOwner(store: Store, staff: Staff) {
  // Disabled foreign-key targets only. Never grant access by a legacy login name.
  const prefix = 'iam:' + staff.subject + ':'
  return store.tx(() => {
    const owner = store.one<{ name: string }>(
      'SELECT name FROM users WHERE substr(name,1,?)=? AND enabled=0',
      prefix.length,
      prefix,
    )
    if (owner) return owner.name
    const name = prefix + staff.username
    store.run(
      "INSERT INTO users(name,role,password,secret,enabled) VALUES(?,'staff','','',0)",
      name,
    )
    return name
  })
}
