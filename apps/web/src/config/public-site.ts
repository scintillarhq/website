import { customerLoginUrl } from '../customer-login.ts';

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
    if (!env.PUBLIC_INQUIRY_MODE) throw new Error('Missing PUBLIC_INQUIRY_MODE');
    if (!icp || !/ICP备\d+号-\d+/.test(icp)) throw new Error('Missing verified PUBLIC_ICP');
    if (!approved || notice === 'preview' || !env.PUBLIC_RETENTION_DAYS || !/^[a-zA-Z0-9._-]{1,64}$/.test(notice)) {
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
    iamLogin: customerLoginUrl(env.PUBLIC_IAM_ORIGIN, release),
  };
}
