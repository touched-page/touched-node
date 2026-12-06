import type { WorkCategory } from '@touched/widgets';
import { isUrlLikeCreator, sanitizeCreatorText } from '@touched/shared';
import { codePointLength } from './limits.js';
import { isWorkNsfw, type NsfwWorkLike } from './nsfw.js';
import {
  isStrictPublicCustomCoverAllowlistEnabled,
  isVerifiedImageHostUrl,
  normalizeKnownHdCoverUrl,
} from './verified-image-hosts.js';

export const VALID_CUSTOM_CATEGORIES = ['book', 'screen', 'game', 'audio', 'other'] as const;
export const CUSTOM_SUBTYPE_MAX = 40;
export const CUSTOM_CREATOR_MAX = 120;
export const CUSTOM_RELEASE_YEAR_MIN = 1000;
export const CUSTOM_RELEASE_YEAR_MAX = 2100;

export const CATEGORY_SUBTYPE_PRESETS: Record<WorkCategory, readonly string[]> = {
  book: ['novel', 'web_novel', 'light_novel', 'comic', 'nonfiction', 'essay', 'artbook'],
  screen: ['movie', 'tv', 'anime', 'documentary', 'variety', 'short'],
  game: [
    'visual_novel',
    'rpg',
    'action',
    'adventure',
    'strategy',
    'simulation',
    'shooter',
    'puzzle',
    'sandbox',
    'roguelike',
    'platformer',
    'metroidvania',
    'rhythm',
    'tabletop',
  ],
  audio: ['album', 'single', 'ost', 'podcast', 'radio_drama', 'audiobook'],
  other: ['performance'],
};

export const SUBTYPE_PRESETS_BY_CATEGORY = CATEGORY_SUBTYPE_PRESETS;

export const ALL_PRESET_SUBTYPE_SET: ReadonlySet<string> = new Set(
  Object.values(CATEGORY_SUBTYPE_PRESETS).flat().map(s => s.toLowerCase()),
);

const VALID_CUSTOM_CATEGORY_SET = new Set<string>(VALID_CUSTOM_CATEGORIES);

export function parseCustomCategory(raw: unknown): WorkCategory | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === 'default') return null;
  return VALID_CUSTOM_CATEGORY_SET.has(trimmed) ? (trimmed as WorkCategory) : null;
}

export function parseCustomSubtype(raw: unknown): string | null {
  if (raw === null || raw === undefined || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'default' || trimmed === '__custom__') return null;
  return codePointLength(trimmed) <= CUSTOM_SUBTYPE_MAX ? trimmed : null;
}

export function parseCustomCreator(raw: unknown): string | null {
  if (raw === null || raw === undefined || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'default') return null;
  if (isUrlLikeCreator(trimmed)) return null;
  return codePointLength(trimmed) <= CUSTOM_CREATOR_MAX ? trimmed : null;
}

export function parseCustomReleaseYear(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw >= CUSTOM_RELEASE_YEAR_MIN && raw <= CUSTOM_RELEASE_YEAR_MAX ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.toLowerCase() === 'default' || trimmed === '0') return null;
    if (!/^\d+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return Number.isInteger(num) && num >= CUSTOM_RELEASE_YEAR_MIN && num <= CUSTOM_RELEASE_YEAR_MAX ? num : null;
  }
  return null;
}

export function parseSubmittedCustomSubtype(
  body: Record<string, unknown>,
  tooLongError: string,
): { ok: true; provided: boolean; value: string | null } | { ok: false; error: string } {
  const hasPrimary = body.customSubtype !== undefined;
  const hasCustom = body.customSubtypeCustom !== undefined;
  if (!hasPrimary && !hasCustom) return { ok: true, provided: false, value: null };
  const rawPrimary = hasPrimary
    ? String(Array.isArray(body.customSubtype) ? body.customSubtype[body.customSubtype.length - 1] : body.customSubtype ?? '').trim()
    : '';
  const rawCustom = hasCustom
    ? String(
        Array.isArray(body.customSubtypeCustom)
          ? body.customSubtypeCustom[body.customSubtypeCustom.length - 1]
          : body.customSubtypeCustom ?? '',
      ).trim()
    : '';
  const candidate = rawPrimary === '__custom__' ? rawCustom : hasPrimary ? rawPrimary : rawCustom;
  if (!candidate || candidate.toLowerCase() === 'default' || candidate === '__custom__') {
    return { ok: true, provided: true, value: null };
  }
  if (codePointLength(candidate) > CUSTOM_SUBTYPE_MAX) {
    return { ok: false, error: tooLongError };
  }
  return { ok: true, provided: true, value: candidate };
}

export function parseSubmittedCustomCreator(
  body: Record<string, unknown>,
  tooLongError: string,
): { ok: true; provided: boolean; value: string | null } | { ok: false; error: string } {
  if (body.customCreator === undefined) return { ok: true, provided: false, value: null };
  if (body.customCreator === null) return { ok: true, provided: true, value: null };
  const raw = String(
    Array.isArray(body.customCreator) ? body.customCreator[body.customCreator.length - 1] : body.customCreator ?? '',
  ).trim();
  if (!raw || raw.toLowerCase() === 'default' || isUrlLikeCreator(raw)) {
    return { ok: true, provided: true, value: null };
  }
  if (codePointLength(raw) > CUSTOM_CREATOR_MAX) {
    return { ok: false, error: tooLongError };
  }
  return { ok: true, provided: true, value: raw };
}

export function parseSubmittedCustomReleaseYear(
  body: Record<string, unknown>,
  invalidError: string,
): { ok: true; provided: boolean; value: number | null } | { ok: false; error: string } {
  if (body.customReleaseYear === undefined) return { ok: true, provided: false, value: null };
  const rawVal = Array.isArray(body.customReleaseYear)
    ? body.customReleaseYear[body.customReleaseYear.length - 1]
    : body.customReleaseYear;
  if (rawVal === null || rawVal === 0) return { ok: true, provided: true, value: null };
  if (typeof rawVal === 'string') {
    const trimmed = rawVal.trim();
    if (!trimmed || trimmed.toLowerCase() === 'default' || trimmed === '0') {
      return { ok: true, provided: true, value: null };
    }
  }
  const parsed = parseCustomReleaseYear(rawVal);
  if (parsed === null) {
    return { ok: false, error: invalidError };
  }
  return { ok: true, provided: true, value: parsed };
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

export function resolvePersonalSubtype(
  state: {
    customSubtype?: string | null;
    customCategory?: WorkCategory | null;
    category?: WorkCategory | null;
    subtype?: string | null;
  } | null | undefined,
  work?: { category?: WorkCategory | null; subtype?: string | null } | null,
): string | undefined {
  const custom = parseCustomSubtype(state?.customSubtype);
  if (custom) return custom;
  const customCat = parseCustomCategory(state?.customCategory);
  const baseCat = work?.category || state?.category;
  if (customCat && baseCat && customCat !== baseCat) {
    return undefined;
  }
  return work?.subtype?.trim() || state?.subtype?.trim() || undefined;
}

export function resolvePersonalCreator(
  state: { customCreator?: string | null } | null | undefined,
  work?: { creatorText?: string | null } | null,
  fallbackCreator?: string | null,
): string | undefined {
  return (
    parseCustomCreator(state?.customCreator) ??
    sanitizeCreatorText(fallbackCreator, CUSTOM_CREATOR_MAX) ??
    sanitizeCreatorText(work?.creatorText, CUSTOM_CREATOR_MAX)
  );
}

export function resolvePersonalReleaseYear(
  state: { customReleaseYear?: number | null } | null | undefined,
  work?: { releaseYear?: number | null } | null,
): number | undefined {
  const custom = parseCustomReleaseYear(state?.customReleaseYear);
  if (custom !== null) return custom;
  const baseYear = typeof work?.releaseYear === 'number' ? work.releaseYear : Number(work?.releaseYear ?? 0);
  return Number.isInteger(baseYear) && baseYear > 0 ? baseYear : undefined;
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
  const custom = normalizeKnownHdCoverUrl(customUrl);
  const fallback = normalizeKnownHdCoverUrl(globalUrl);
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
