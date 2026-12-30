import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { customerLoginUrl } from '../src/customer-login.ts';

test('customer login is opt-in and links directly to the IAM root', () => {
  assert.equal(customerLoginUrl(undefined, false), undefined);
  assert.equal(customerLoginUrl('  ', true), undefined);
  assert.equal(customerLoginUrl('https://iam.example.org', true), 'https://iam.example.org/');
  assert.equal(customerLoginUrl('https://iam.example.org:8443/', false), 'https://iam.example.org:8443/');
  assert.equal(customerLoginUrl('http://127.0.0.1:8090', false), 'http://127.0.0.1:8090/');
});

test('invalid IAM origins are rejected without echoing the configured value', () => {
  for (const value of [
    '/admin/', 'not a URL', 'javascript:void(0)', 'http://iam.example.org',
    'https://name:pass@iam.example.org', 'https://iam.example.org/admin/..',
    'https://iam.example.org/?next=/admin/', 'https://iam.example.org/#token',
    'https://iam.example.org\\admin', 'https://iam.example.org:99999',
  ]) {
    assert.throws(() => customerLoginUrl(value, false), { message: 'Invalid PUBLIC_IAM_ORIGIN' });
  }
});

test('public releases reject loopback preview destinations', () => {
  for (const value of ['http://127.0.0.1:8090', 'https://127.1', 'https://localhost', 'https://[::1]']) {
    assert.throws(() => customerLoginUrl(value, true), /Invalid PUBLIC_IAM_ORIGIN/);
  }
});

function buildSite(t, origin) {
  const output = mkdtempSync(join(tmpdir(), 'website-iam-'));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'build', '--', '--outDir', output], {
    env: { ...process.env, PUBLIC_IAM_ORIGIN: origin, PUBLIC_RELEASE: 'no' },
  });
  return output;
}

test('an unconfigured build has no customer sign-in link', (t) => {
  const output = buildSite(t, '');
  assert.doesNotMatch(readFileSync(join(output, 'index.html'), 'utf8'), /客户登录|注册/);
});

test('every page offers only the configured customer login on desktop and mobile', (t) => {
  const origin = 'http://127.0.0.1:8090';
  const output = buildSite(t, origin);
  for (const route of ['', 'products', 'tech', 'about', 'privacy', 'inquiry']) {
    const html = readFileSync(join(output, route, 'index.html'), 'utf8');
    const links = [...html.matchAll(/<a\b[^>]*>客户登录<\/a>/g)];
    assert.equal(links.length, 2, route);
    for (const [link] of links) {
      assert.ok(link.includes('href="' + origin + '/"'), route);
      assert.match(link, /rel="noreferrer"/);
    }
    assert.doesNotMatch(html, /注册|href="\/admin\/|type="password"/);
  }
});
