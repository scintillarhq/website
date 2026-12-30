interface PublicSiteEnv {
  PUBLIC_INQUIRY_MODE?: string;
  PUBLIC_RELEASE?: string;
  PUBLIC_IAM_ORIGIN?: string;
  PUBLIC_ICP?: string;
  PUBLIC_POLICE_ID?: string;
  PUBLIC_NOTICE_VERSION?: string;
  PUBLIC_RETENTION_DAYS?: string;
  PUBLIC_APPROVED?: string;
}

const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);

function loginLink(input: string | undefined, release: boolean): string | undefined {
  const value = input?.trim();
  if (!value) return undefined;

  // Check the original authority too. URL alone normalizes dot paths and
  // accepts abbreviated IPv4 addresses or a backslash as a path separator.
  const match = /^https?:\/\/([^\\/?#@\s]+)\/?$/i.exec(value);
  if (!match || !URL.canParse(value)) throw new Error('Invalid PUBLIC_IAM_ORIGIN');
  const url = new URL(value);
  const authority = match[1].toLowerCase();
  const defaultPort = url.protocol === 'https:' ? '443' : '80';
  const canonical =
    authority === url.host || (!url.port && authority === url.hostname + ':' + defaultPort);
  const localPreview = !release && url.protocol === 'http:' && loopback.has(url.hostname);
  if (!canonical || url.port === '0' || (url.protocol !== 'https:' && !localPreview)) {
    throw new Error('Invalid PUBLIC_IAM_ORIGIN');
  }
  return url.origin + '/';
}

export function publicSite(env: PublicSiteEnv) {
  const onsite = env.PUBLIC_INQUIRY_MODE === 'onsite';
  const release = env.PUBLIC_RELEASE === 'yes';
  const icp = env.PUBLIC_ICP?.trim() ?? '粤ICP备2026217751号-1';
  const police = env.PUBLIC_POLICE_ID?.trim();
  const notice = env.PUBLIC_NOTICE_VERSION?.trim() || 'preview';
  const retention = Number(env.PUBLIC_RETENTION_DAYS || 180);
  const approved = env.PUBLIC_APPROVED === 'yes';

  if (env.PUBLIC_INQUIRY_MODE && !['legacy', 'onsite'].includes(env.PUBLIC_INQUIRY_MODE)) {
    throw new Error('Invalid PUBLIC_INQUIRY_MODE');
  }
  if (police && !/^\d{10,25}$/.test(police)) throw new Error('Invalid PUBLIC_POLICE_ID');
  if (!Number.isSafeInteger(retention) || retention < 1) {
    throw new Error('Invalid PUBLIC_RETENTION_DAYS');
  }
  if (release) {
    if (!icp || !/ICP备\d+号-\d+/.test(icp)) throw new Error('Missing verified PUBLIC_ICP');
    if (onsite && (!approved || notice === 'preview' || !env.PUBLIC_RETENTION_DAYS)) {
      throw new Error('Missing approved notice and retention');
    }
  }

  return {
    onsite,
    icp,
    police,
    notice,
    retention,
    approved,
    iamLogin: loginLink(env.PUBLIC_IAM_ORIGIN, release),
  };
}
