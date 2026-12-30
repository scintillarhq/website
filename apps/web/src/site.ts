import { publicSite } from './config/public-site';

const env = import.meta.env;
export const { onsite, icp, police, notice, retention, approved, iamLogin } = publicSite({
  PUBLIC_INQUIRY_MODE: env.PUBLIC_INQUIRY_MODE,
  PUBLIC_RELEASE: env.PUBLIC_RELEASE,
  PUBLIC_IAM_ORIGIN: env.PUBLIC_IAM_ORIGIN,
  PUBLIC_ICP: env.PUBLIC_ICP,
  PUBLIC_POLICE_ID: env.PUBLIC_POLICE_ID,
  PUBLIC_NOTICE_VERSION: env.PUBLIC_NOTICE_VERSION,
  PUBLIC_RETENTION_DAYS: env.PUBLIC_RETENTION_DAYS,
  PUBLIC_APPROVED: env.PUBLIC_APPROVED,
});

export const media = (path: string) => (onsite ? '/media' + path : path);
