import { AsyncLocalStorage } from 'node:async_hooks';
import { escapeHtml } from '@touched/widgets';
import { normalizeKnownHdCoverUrl } from './verified-image-hosts.js';

export type NsfwDisplayMode = 'hide' | 'blur' | 'show';

export const VALID_NSFW_MODES: readonly NsfwDisplayMode[] = ['hide', 'blur', 'show'];

export const ADULT_WORK_NAMESPACES = ['erogamescape', 'fanza', 'getchu', 'dlsite'] as const;

const ADULT_WORK_NAMESPACE_SET = new Set<string>(ADULT_WORK_NAMESPACES);

export const nsfwModeContext = new AsyncLocalStorage<NsfwDisplayMode>();

export function currentNsfwMode(): NsfwDisplayMode {
  return nsfwModeContext.getStore() || 'blur';
}

export function normalizeNsfwMode(raw?: unknown): NsfwDisplayMode {
  return raw === 'hide' || raw === 'blur' || raw === 'show' ? raw : 'blur';
}

export function parseNsfwModeStrict(raw: unknown): NsfwDisplayMode | null {
  return raw === 'hide' || raw === 'blur' || raw === 'show' ? raw : null;
}

export function isAdultNamespace(ns?: string | null): boolean {
  if (!ns) return false;
  return ADULT_WORK_NAMESPACE_SET.has(ns.trim().toLowerCase());
}

export interface NsfwWorkLike {
  isNsfw?: boolean | null;
  sourceRefs?: ReadonlyArray<{ namespace?: string | null }> | null;
}

export interface NsfwArticleLike {
  isNsfw?: boolean | null;
}

export function isWorkNsfw(work?: NsfwWorkLike | null): boolean {
  if (!work) return false;
  if (typeof work.isNsfw === 'boolean') return work.isNsfw;
  if (Array.isArray(work.sourceRefs)) {
    return work.sourceRefs.some(ref => isAdultNamespace(ref?.namespace));
  }
  return false;
}

export function isArticleNsfw(
  article?: NsfwArticleLike | null,
  _linkedWorks?: ReadonlyArray<NsfwWorkLike | null | undefined>,
): boolean {
  return article?.isNsfw === true;
}

/**
 * Option A Discover/Search hiding rule:
 * - Logged-out guests (`viewer == null`): strictly hide NSFW works & posts.
 * - Signed-in users with `nsfwMode === 'hide'`: strictly hide NSFW works & posts.
 * - Signed-in users with `nsfwMode === 'blur' | 'show'`: visible.
 */
export function shouldHideNsfwOnDiscover(
  viewer?: { nsfwMode?: NsfwDisplayMode | string | null } | null,
): boolean {
  if (!viewer) return true;
  return normalizeNsfwMode(viewer.nsfwMode) === 'hide';
}

/**
 * Option A Personal Space hiding rule:
 * - Owner viewing their own space (`isOwner === true`): always visible (blurred unless `show`).
 * - Logged-out guest (`viewer == null`): visible with blurred covers.
 * - Signed-in visitor (`!isOwner`): hidden only when `viewer.nsfwMode === 'hide'`.
 */
export function shouldHideNsfwOnSpace(
  viewer: { nsfwMode?: NsfwDisplayMode | string | null } | null | undefined,
  isOwner: boolean,
): boolean {
  if (isOwner || !viewer) return false;
  return normalizeNsfwMode(viewer.nsfwMode) === 'hide';
}

/**
 * Whether an NSFW cover/backdrop should render blurred with click-to-reveal.
 * Only `'show'` renders unblurred; guests, `'blur'`, and `'hide'` (on own space / direct links) blur covers.
 */
export function shouldBlurNsfwCover(modeOverride?: NsfwDisplayMode | null): boolean {
  const mode = modeOverride ?? currentNsfwMode();
  return mode !== 'show';
}

function unwrapProxyImageUrl(raw: string): string {
  const match = /^\/api\/(?:proxy\/image|image-proxy)\?url=([^&]+)/i.exec(raw);
  if (!match?.[1]) return raw;
  try {
    return decodeURIComponent(match[1]);
  } catch (error) {
    console.warn('[touched.page] Failed to decode proxied image URL:', error);
    return raw;
  }
}

/**
 * Hard Text/Media separation helper:
 * - When `isNsfw === true`: NEVER routes through `/api/proxy/image`, returning the raw URL directly.
 * - When safe (`!isNsfw`): delegates to the provided proxy function.
 */
export function resolveSafeWorkImageUrl(
  rawUrl: string | null | undefined,
  isNsfw: boolean | null | undefined,
  proxyFn: (url?: string) => string,
): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (isNsfw) {
    return normalizeKnownHdCoverUrl(unwrapProxyImageUrl(trimmed));
  }
  return proxyFn(normalizeKnownHdCoverUrl(trimmed));
}

const NSFW_EYE_OFF_SVG =
  '<svg class="tp-nsfw-eye-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

const NSFW_MINI_EYE_OFF_SVG =
  '<svg class="tp-nsfw-mini-eye" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

const NSFW_EYE_OPEN_SVG =
  '<svg class="tp-nsfw-eye-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

export function renderNsfwBadgeHtml(isNsfw?: boolean | null, extraClass = ''): string {
  if (!isNsfw || !shouldBlurNsfwCover()) return '';
  const cls = extraClass ? `tp-nsfw-tag ${extraClass}` : 'tp-nsfw-tag';
  return `<span class="${escapeHtml(cls)}" data-nsfw-badge>NSFW</span>`;
}

export function renderNsfwMiniThumbHtml(extraClass = 'pn-list-thumb'): string {
  const cls = extraClass ? `${extraClass} tp-nsfw-mini-thumb` : 'tp-nsfw-mini-thumb';
  return `<span class="${escapeHtml(cls)}" data-nsfw-mini-thumb="1" aria-hidden="true">${NSFW_MINI_EYE_OFF_SVG}</span>`;
}

export interface NsfwCoverPresentation {
  isNsfw: boolean;
  blurred: boolean;
  wrapClass: string;
  wrapAttrs: string;
  imgAttrs: string;
  veilHtml: string;
}

export function buildNsfwCoverPresentation(
  isNsfw: boolean,
  opts: {
    compact?: boolean;
    interactive?: boolean;
    modeOverride?: NsfwDisplayMode | null;
    revealLabel?: string;
    hideLabel?: string;
  } = {},
): NsfwCoverPresentation {
  if (!isNsfw) {
    return {
      isNsfw: false,
      blurred: false,
      wrapClass: '',
      wrapAttrs: '',
      imgAttrs: '',
      veilHtml: '',
    };
  }
  const blurred = shouldBlurNsfwCover(opts.modeOverride);
  const imgAttrs = ' data-no-proxy="1" data-nsfw-img="1"';
  if (!blurred) {
    return {
      isNsfw: true,
      blurred: false,
      wrapClass: '',
      wrapAttrs: ' data-nsfw-cover="0"',
      imgAttrs,
      veilHtml: '',
    };
  }
  const compactCls = opts.compact ? ' is-nsfw-compact' : '';
  const interactive = opts.interactive !== false;
  const revealLbl = opts.revealLabel || 'Reveal NSFW cover';
  const hideLbl = opts.hideLabel || 'Blur NSFW cover';
  const veilHtml = `<span class="tp-nsfw-veil" data-nsfw-veil aria-hidden="true"><span class="tp-nsfw-veil-pill">${NSFW_EYE_OFF_SVG}<span>NSFW</span></span></span><span class="tp-nsfw-reblur-chip" data-nsfw-reblur-chip aria-hidden="true">${NSFW_EYE_OFF_SVG}<span>NSFW</span></span>`;
  const a11yAttrs = interactive
    ? ` role="button" tabindex="0" aria-pressed="false" aria-label="${escapeHtml(revealLbl)}"`
    : '';
  return {
    isNsfw: true,
    blurred: true,
    wrapClass: ` tp-nsfw-cover is-nsfw-blurred${compactCls}`,
    wrapAttrs: `${a11yAttrs} data-nsfw-cover="1" data-nsfw-revealed="false" data-nsfw-reveal-label="${escapeHtml(revealLbl)}" data-nsfw-hide-label="${escapeHtml(hideLbl)}" title="${escapeHtml(revealLbl)}"`,
    imgAttrs,
    veilHtml,
  };
}
