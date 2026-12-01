import { createHash } from 'node:crypto';

const publicProviders = new Set(['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'qq.com', 'foxmail.com', '163.com', '126.com', 'yahoo.com']);

const SYNTHETIC_OAUTH_EMAIL_DOMAIN_RE =
  /(?:^|\.)(?:privaterelay\.linux\.do|privaterelay\.appleid\.com|users\.noreply\.github\.com|noreply\.github\.com|oauth\.touched\.page|noreply\.touched\.page|local\.touched\.page)$/i;

export function isSyntheticOAuthEmail(email?: string | null): boolean {
  const trimmed = (email ?? '').trim().toLowerCase();
  if (!trimmed) return false;
  const at = trimmed.lastIndexOf('@');
  if (at <= 0 || at === trimmed.length - 1) return false;
  const domain = trimmed.slice(at + 1);
  return SYNTHETIC_OAUTH_EMAIL_DOMAIN_RE.test(domain);
}

/** Call only after the OAuth provider has verified ownership of the email. */
export function validateAndNormalizeEmail(email: string): { normalizedEmail: string; emailHash: string } {
  const match = /^([a-z0-9.!#$%&'*+/=?^_`{|}~-]+)@([a-z0-9.-]+)$/i.exec(email.trim());
  if (!match || !publicProviders.has(match[2].toLowerCase())) throw new Error('A verified public-provider email is required');
  let local = match[1].toLowerCase().split('+')[0];
  let domain = match[2].toLowerCase();
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  if (!local || local.startsWith('.') || local.endsWith('.') || local.includes('..')) throw new Error('Invalid email');
  const normalizedEmail = `${local}@${domain}`;
  return { normalizedEmail, emailHash: createHash('sha256').update(normalizedEmail).digest('hex') };
}

export interface PublicPublishEligibilityInput {
  checkinDaysCount: number;
  /** Set only after server-side verification of account age/activity evidence. */
  hasHighWeightOAuth?: boolean;
  verifiedBlogDomain?: boolean;
}

export function evaluatePublicPublishEligibility(input: PublicPublishEligibilityInput): boolean {
  return input.hasHighWeightOAuth === true || input.verifiedBlogDomain === true || input.checkinDaysCount >= 30;
}
