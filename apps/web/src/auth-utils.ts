import { createHash } from 'node:crypto';
import {
  isActiveCheckinDaysEligible,
  isLinuxDoTrustLevelEligible,
  isProviderAccountAgeEligible,
} from '@touched/shared';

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
  invitedUnlock?: boolean;
}

export function evaluatePublicPublishEligibility(input: PublicPublishEligibilityInput): boolean {
  return (
    input.invitedUnlock === true ||
    input.hasHighWeightOAuth === true ||
    input.verifiedBlogDomain === true ||
    isActiveCheckinDaysEligible(input.checkinDaysCount)
  );
}

export const RESERVED_HANDLES = new Set([
  'guest', 'admin', 'root', 'login', 'logout', 'signin', 'signup', 'onboarding',
  'settings', 'discover', 'api', 'studio', 'write', 'works', 'articles',
  'pov', 'themes', 'new', 'poster', 'auth', 'oauth', 'me', 'library', 'blog',
]);

export type HandleValidationResult =
  | { ok: true; handle: string }
  | { ok: false; code: 'invalid_handle' | 'reserved_handle' };

export function validateHandle(raw: unknown): HandleValidationResult {
  if (typeof raw !== 'string') return { ok: false, code: 'invalid_handle' };
  const normalized = raw.trim().replace(/^@+/, '').toLowerCase();
  if (!/^[a-z0-9_][a-z0-9_-]{1,29}$/.test(normalized)) {
    return { ok: false, code: 'invalid_handle' };
  }
  if (RESERVED_HANDLES.has(normalized)) {
    return { ok: false, code: 'reserved_handle' };
  }
  return { ok: true, handle: normalized };
}

export const HANDLE_CHANGE_COOLDOWN_DAYS = 7;
export const HANDLE_CHANGE_COOLDOWN_MS = HANDLE_CHANGE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

export interface HandleChangeCooldownInfo {
  inCooldown: boolean;
  nextChangeAt: string | null;
  remainingMs: number;
  remainingDays: number;
}

export function getHandleChangeCooldown(
  handleChangedAt?: Date | string | null,
  nowMs = Date.now(),
): HandleChangeCooldownInfo {
  if (!handleChangedAt) {
    return { inCooldown: false, nextChangeAt: null, remainingMs: 0, remainingDays: 0 };
  }
  const changedMs =
    handleChangedAt instanceof Date ? handleChangedAt.getTime() : Date.parse(String(handleChangedAt));
  if (!Number.isFinite(changedMs)) {
    return { inCooldown: false, nextChangeAt: null, remainingMs: 0, remainingDays: 0 };
  }
  const nextMs = changedMs + HANDLE_CHANGE_COOLDOWN_MS;
  const remainingMs = nextMs - nowMs;
  if (remainingMs <= 0) {
    return { inCooldown: false, nextChangeAt: null, remainingMs: 0, remainingDays: 0 };
  }
  return {
    inCooldown: true,
    nextChangeAt: new Date(nextMs).toISOString(),
    remainingMs,
    remainingDays: Math.max(1, Math.ceil(remainingMs / 86400000)),
  };
}

export interface OAuthAccountWeightInput {
  provider: string;
  providerCreatedAt?: Date | string | null;
  rawProfileSnapshot?: unknown;
  trustLevel?: number;
  active?: boolean;
  silenced?: boolean;
  highWeight?: boolean;
}

export function evaluateOAuthAccountHighWeight(
  row: OAuthAccountWeightInput,
  nowMs = Date.now(),
): { highWeight: boolean; linuxdoTrustLevel: number | null } {
  const snap =
    row.rawProfileSnapshot && typeof row.rawProfileSnapshot === 'object'
      ? (row.rawProfileSnapshot as Record<string, unknown>)
      : null;
  const provider = (row.provider || '').trim().toLowerCase();
  if (provider === 'linuxdo') {
    const rawActive = snap?.active !== undefined ? snap.active : row.active;
    const rawSilenced = snap?.silenced !== undefined ? snap.silenced : row.silenced;
    const active = rawActive !== false;
    const silenced = rawSilenced === true;
    const rawTl = snap?.trustLevel ?? snap?.trust_level ?? row.trustLevel;
    const hasNumericTl =
      rawTl !== null && rawTl !== undefined && rawTl !== '' && typeof rawTl !== 'boolean' && Number.isFinite(Number(rawTl));
    const trustLevel = hasNumericTl ? Math.max(0, Math.floor(Number(rawTl))) : 0;
    const snapHighWeight = snap?.highWeight !== undefined ? snap.highWeight : row.highWeight;
    const highWeight =
      (active && !silenced && isLinuxDoTrustLevelEligible(trustLevel)) ||
      (!hasNumericTl && snapHighWeight === true && active && !silenced);
    return { highWeight, linuxdoTrustLevel: trustLevel };
  }
  if (provider === 'github' || provider === 'steam' || provider === 'bangumi') {
    const rawCreated = row.providerCreatedAt ?? (typeof snap?.createdAt === 'string' ? snap.createdAt : null);
    const createdMs =
      rawCreated instanceof Date
        ? rawCreated.getTime()
        : typeof rawCreated === 'string'
          ? Date.parse(rawCreated)
          : NaN;
    const ageVerified = isProviderAccountAgeEligible(createdMs, nowMs);
    const snapHighWeight = snap?.highWeight !== undefined ? snap.highWeight : row.highWeight;
    const highWeight = ageVerified || (Number.isNaN(createdMs) && snapHighWeight === true);
    return { highWeight, linuxdoTrustLevel: null };
  }
  return { highWeight: false, linuxdoTrustLevel: null };
}

export function sanitizeOAuthAvatarUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || !/^https:\/\//i.test(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return undefined;
    return parsed.toString();
  } catch (error) {
    console.warn('[touched.page] Ignored invalid OAuth avatar URL:', error instanceof Error ? error.name : 'invalid_url');
    return undefined;
  }
}

export interface PrivateOAuthAvatarInput {
  provider: string;
  providerAccountId?: string | null;
  rawProfileSnapshot?: unknown;
  avatarUrl?: string | null;
}

export function resolvePrivateOAuthAvatarUrl(input: PrivateOAuthAvatarInput): string | undefined {
  const direct = sanitizeOAuthAvatarUrl(input.avatarUrl);
  if (direct) return direct;
  const snap =
    input.rawProfileSnapshot && typeof input.rawProfileSnapshot === 'object'
      ? (input.rawProfileSnapshot as Record<string, unknown>)
      : null;
  if (snap) {
    const fromSnap =
      sanitizeOAuthAvatarUrl(snap.avatarUrl) ??
      sanitizeOAuthAvatarUrl(snap.avatar_url) ??
      sanitizeOAuthAvatarUrl(snap.picture);
    if (fromSnap) return fromSnap;
  }
  const provider = (input.provider || '').trim().toLowerCase();
  const accountId = (input.providerAccountId ?? '').trim();
  if (provider === 'github' && /^\d+$/.test(accountId)) {
    return `https://avatars.githubusercontent.com/u/${accountId}?v=4`;
  }
  return undefined;
}
