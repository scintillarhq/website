import assert from 'node:assert/strict';
import test from 'node:test';
import { publicSite } from '../src/config/public-site.ts';

const login = (origin, release = 'no') =>
  publicSite({PUBLIC_INQUIRY_MODE:'legacy',PUBLIC_APPROVED:'yes',PUBLIC_NOTICE_VERSION:'t1',PUBLIC_RETENTION_DAYS:'30', PUBLIC_IAM_ORIGIN: origin, PUBLIC_RELEASE: release }).iamLogin;

test('customer login is opt-in and links directly to the configured root', () => {
  for (const value of [undefined, '', '  ']) assert.equal(login(value), undefined);
  assert.equal(login(' https://Portal.Example:443/ ', 'yes'), 'https://portal.example/');
  assert.equal(login('https://portal.example:8000'), 'https://portal.example:8000/');
  assert.equal(login('http://localhost:80/'), 'http://localhost/');
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    const origin = 'http://' + host + ':8090';
    assert.equal(login(origin), origin + '/');
    assert.throws(() => login(origin, 'yes'), /Invalid PUBLIC_IAM_ORIGIN/);
  }
});

test('non-origins and non-loopback HTTP fail without echoing their value', () => {
  for (const origin of [
    '//portal.example',
    'https:portal.example',
    'http://portal.example',
    'http://localhost.example',
    'http://127.1',
    'http://2130706433',
    'http://[::2]',
    'https://',
    'https://bad host',
    'https://portal.example:0',
    'https://portal.example:',
    'https://portal.example:70000',
    'https://portal.example/users',
    'https://portal.example/./',
    'https://portal.example//',
    'https://portal.example/?',
    'https://portal.example#',
    'https://portal.example/?q=sample',
    'https://demo:synthetic@portal.example',
    'https://@portal.example',
    'https://portal.example\\',
    'https://portal.example\n.invalid',
    'ftp://portal.example',
  ]) {
    assert.throws(() => login(origin), { message: 'Invalid PUBLIC_IAM_ORIGIN' });
  }
});

test('public filing and inquiry configuration retain their existing build checks', () => {
  assert.throws(()=>publicSite({PUBLIC_RELEASE:'yes'}),/Missing PUBLIC_INQUIRY_MODE/);
  assert.throws(()=>publicSite({PUBLIC_RELEASE:'yes',PUBLIC_INQUIRY_MODE:'legacy'}),/Missing approved notice/);
  const defaults = publicSite({});
  assert.equal(defaults.onsite, false);
  assert.equal(defaults.retention, 180);
  assert.equal(defaults.notice, 'preview');
  assert.equal(defaults.approved, false);
  assert.equal(publicSite({ PUBLIC_ICP: ' ' }).icp, '');
  assert.throws(
    () => publicSite({ PUBLIC_INQUIRY_MODE: 'unknown' }),
    /Invalid PUBLIC_INQUIRY_MODE/,
  );
  assert.throws(() => publicSite({ PUBLIC_POLICE_ID: '1234' }), /Invalid PUBLIC_POLICE_ID/);
  for (const days of ['0', '-1', '3.2', 'unlimited']) {
    assert.throws(
      () => publicSite({ PUBLIC_RETENTION_DAYS: days }),
      /Invalid PUBLIC_RETENTION_DAYS/,
    );
  }
  const release = { PUBLIC_RELEASE: 'yes', PUBLIC_INQUIRY_MODE: 'onsite' };
  assert.throws(() => publicSite({ ...release, PUBLIC_ICP: '' }), /Missing verified PUBLIC_ICP/);
  assert.throws(() => publicSite(release), /Missing approved notice and retention/);
  const onsite = publicSite({
    ...release,
    PUBLIC_APPROVED: 'yes',
    PUBLIC_NOTICE_VERSION: 'v1',
    PUBLIC_RETENTION_DAYS: '30',
    PUBLIC_IAM_ORIGIN: 'https://portal.example',
  });
  assert.equal(onsite.onsite, true);
  assert.equal(onsite.retention, 30);
  assert.equal(onsite.iamLogin, 'https://portal.example/');
});
