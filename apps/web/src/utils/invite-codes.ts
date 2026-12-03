import { randomBytes } from 'node:crypto';

export const INVITE_CODE_COOKIE = 'tp_invite_code';
export const INVITE_CODE_TTL_SECONDS = 15 * 60;
export const INVITE_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const INVITE_CODE_LENGTH = 8;
export const INVITE_NOTE_MAX = 80;
export const INVITE_MAX_USES_MIN = 1;
export const INVITE_MAX_USES_MAX = 100;

const INVITE_CODE_RE = /^[A-Z0-9]{4,32}$/;

export type InviteCodeStatus = 'active' | 'revoked' | 'expired' | 'exhausted';

export interface AdminInviteCodeItem {
  id: string;
  code: string;
  note: string;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  status: InviteCodeStatus;
}

export type RedeemInviteErrorCode =
  | 'invalid_code'
  | 'invite_not_found'
  | 'invite_revoked'
  | 'invite_expired'
  | 'invite_exhausted'
  | 'user_not_found';

export type RedeemInviteResult =
  | { ok: true; alreadyUnlocked: boolean; canPublishPublicly: true }
  | { ok: false; status: 400 | 404 | 409 | 410; code: RedeemInviteErrorCode; error: RedeemInviteErrorCode };

export interface CreateAdminInviteInput {
  maxUses?: number;
  expiresInDays?: number | null;
  note?: string;
}

export type CreateAdminInviteResult =
  | { ok: true; invite: AdminInviteCodeItem }
  | { ok: false; status: 400 | 403; error: string };

export type RevokeAdminInviteResult =
  | { ok: true; id: string; revokedAt: string }
  | { ok: false; status: 400 | 403 | 404; error: string };

export function normalizeInviteCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/[\s-]+/g, '').toUpperCase();
  if (!INVITE_CODE_RE.test(cleaned)) return null;
  return cleaned;
}

export function generateInviteCode(length = INVITE_CODE_LENGTH): string {
  const alphabetLen = INVITE_CODE_ALPHABET.length;
  const maxByte = 256 - (256 % alphabetLen);
  let out = '';
  while (out.length < length) {
    const bytes = randomBytes(Math.max(16, (length - out.length) * 2));
    for (let i = 0; i < bytes.length && out.length < length; i++) {
      const value = bytes[i];
      if (value < maxByte) out += INVITE_CODE_ALPHABET[value % alphabetLen];
    }
  }
  return out;
}

export function parseAdminHandles(raw?: string): Set<string> {
  return new Set(
    (raw ?? '')
      .split(',')
      .map(entry => entry.trim().replace(/^@+/, '').toLowerCase())
      .filter(Boolean),
  );
}

export function isInviteAdminUser(user?: { handle?: string | null; role?: string | null } | null): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const handle = (user.handle ?? '').trim().replace(/^@+/, '').toLowerCase();
  if (!handle) return false;
  return parseAdminHandles(process.env.TOUCHED_ADMIN_HANDLES).has(handle);
}

export function resolveInviteCodeStatus(
  item: {
    usedCount: number;
    maxUses: number;
    expiresAt?: string | Date | null;
    revokedAt?: string | Date | null;
  },
  nowMs = Date.now(),
): InviteCodeStatus {
  if (item.revokedAt) return 'revoked';
  if (item.expiresAt) {
    const expMs = item.expiresAt instanceof Date ? item.expiresAt.getTime() : Date.parse(item.expiresAt);
    if (Number.isFinite(expMs) && expMs <= nowMs) return 'expired';
  }
  if (item.usedCount >= item.maxUses) return 'exhausted';
  return 'active';
}
