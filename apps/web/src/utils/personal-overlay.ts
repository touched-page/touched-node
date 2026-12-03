import type { WorkCategory } from '@touched/widgets';
import { isWorkNsfw, type NsfwWorkLike } from './nsfw.js';
import {
  isStrictPublicCustomCoverAllowlistEnabled,
  isVerifiedImageHostUrl,
} from './verified-image-hosts.js';

export const VALID_CUSTOM_CATEGORIES = ['book', 'screen', 'game', 'audio', 'other'] as const;

const VALID_CUSTOM_CATEGORY_SET = new Set<string>(VALID_CUSTOM_CATEGORIES);

export function parseCustomCategory(raw: unknown): WorkCategory | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === 'default') return null;
  return VALID_CUSTOM_CATEGORY_SET.has(trimmed) ? (trimmed as WorkCategory) : null;
}

export function parseCustomNsfwMode(raw: unknown): boolean | null {
  if (raw === true) return true;
  if (raw === false) return false;
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim().toLowerCase();
    if (trimmed === 'true' || trimmed === '1') return true;
    if (trimmed === 'false' || trimmed === '0') return false;
    if (!trimmed || trimmed === 'default') return null;
  }
  return null;
}

export function resolvePersonalTitle(
  state: { customTitle?: string | null; sortTitle?: string | null } | null | undefined,
  fallbackCleanTitle: string,
): string {
  return state?.customTitle?.trim() || state?.sortTitle?.trim() || fallbackCleanTitle;
}

export function resolvePersonalCategory(
  state: { customCategory?: WorkCategory | null; category?: WorkCategory | null } | null | undefined,
  work?: { category?: WorkCategory | null } | null,
): WorkCategory {
  return parseCustomCategory(state?.customCategory) || work?.category || state?.category || 'other';
}

export function resolvePersonalNsfw(opts: {
  state?: { customNsfw?: boolean | null } | null;
  work?: NsfwWorkLike | null;
  isOwner: boolean;
}): boolean {
  const globalNsfw = isWorkNsfw(opts.work);
  if (opts.isOwner) {
    if (typeof opts.state?.customNsfw === 'boolean') {
      return opts.state.customNsfw;
    }
    return globalNsfw;
  }
  return globalNsfw || opts.state?.customNsfw === true;
}

function isSafeHttpsUrl(trimmed: string): boolean {
  if (!trimmed) return false;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch (error) {
    console.warn('[touched.page] Invalid custom image URL:', error);
    return false;
  }
  return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
}

function resolvePersonalImageUrl(
  customUrl: string | null | undefined,
  globalUrl: string | null | undefined,
  isOwner: boolean,
  env?: Record<string, string | undefined>,
): string {
  const custom = (customUrl ?? '').trim();
  const fallback = (globalUrl ?? '').trim();
  if (custom && isSafeHttpsUrl(custom)) {
    if (isOwner) return custom;
    if (isStrictPublicCustomCoverAllowlistEnabled(env) && !isVerifiedImageHostUrl(custom)) {
      return fallback;
    }
    return custom;
  }
  return fallback;
}

export function resolvePersonalCoverUrl(opts: {
  customCoverUrl?: string | null;
  globalCoverUrl?: string | null;
  isOwner: boolean;
  env?: Record<string, string | undefined>;
}): string {
  return resolvePersonalImageUrl(opts.customCoverUrl, opts.globalCoverUrl, opts.isOwner, opts.env);
}

export function resolvePersonalBackdropUrl(opts: {
  customBackdropUrl?: string | null;
  globalBackdropUrl?: string | null;
  isOwner: boolean;
  env?: Record<string, string | undefined>;
}): string {
  return resolvePersonalImageUrl(
    opts.customBackdropUrl,
    opts.globalBackdropUrl,
    opts.isOwner,
    opts.env,
  );
}
