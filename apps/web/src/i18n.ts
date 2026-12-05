import { AsyncLocalStorage } from 'node:async_hooks';
import { translate, type MessageKey } from './locales/index.js';
import { type DemoWork } from './data.js';
import {
  cleanWorkAliasTitle,
  detectTitleLocale,
  isRawSourceKeyLike,
  sanitizeWorkTitlesI18n,
  WORK_SEARCH_ALIASES_KEY,
  type WorkTitleLike,
} from './utils/work-titles.js';
import {
  buildNsfwCoverPresentation,
  currentNsfwMode,
  nsfwModeContext,
  resolveSafeWorkImageUrl,
  type NsfwDisplayMode,
} from './utils/nsfw.js';
export { getSystemList } from './data.js';
export function proxyImageUrl(url?: string): string {
  return /^https?:\/\/[^/]*\.(?:doubanio\.com|pximg\.net|hdslb\.com)\//i.test(url || '')
    ? '/api/proxy/image?url=' + encodeURIComponent(url!) : url || '';
}
export function workImageUrl(url?: string | null, isNsfw?: boolean | null): string {
  return resolveSafeWorkImageUrl(url, isNsfw, proxyImageUrl);
}
import {
  type WorkCategory,
  escapeHtml,
  getSubtypeLabel as baseSubtypeLabel,
  getCategoryBadgeLabel as baseCategoryBadgeLabel,
  getRatingSemanticLabel as baseRatingSemanticLabel,
  renderRatingStars as baseRenderRating,
  renderWorkCardMarkup as baseRenderWorkCard,
} from '@touched/widgets';
export type CustomTierLabels = Partial<Record<'5' | '4' | '3' | '2' | '1', string>>;
export type ThemePreference = 'system' | 'dark' | 'light';
export const localeContext = new AsyncLocalStorage<string>();
export const themeContext = new AsyncLocalStorage<ThemePreference>();
export const userAvatarsContext = new AsyncLocalStorage<Record<string, string> | undefined>();
export const tierLabelsContext = new AsyncLocalStorage<CustomTierLabels | undefined>();
export const currentLocale = () => localeContext.getStore() || 'zh-CN';
export const currentThemeMode = (): ThemePreference => themeContext.getStore() || 'dark';
export const currentTierLabels = (): CustomTierLabels | undefined => tierLabelsContext.getStore();
export function withDisplayContext<T>(
  display: { locale?: string; tierLabels?: CustomTierLabels; avatars?: Record<string, string>; nsfwMode?: NsfwDisplayMode; viewer?: { nsfwMode?: NsfwDisplayMode } | null },
  fn: () => T,
): T {
  const effectiveNsfwMode = display.nsfwMode ?? display.viewer?.nsfwMode ?? currentNsfwMode();
  return localeContext.run(display.locale || currentLocale(), () =>
    tierLabelsContext.run(display.tierLabels, () =>
      userAvatarsContext.run(display.avatars, () =>
        nsfwModeContext.run(effectiveNsfwMode, fn),
      ),
    ),
  );
}
export const t = (key: MessageKey, params?: Record<string, string | number>) => translate(currentLocale(), key, params);
export const getBaseRatingSemanticLabel = (rating?: number | string | null) => baseRatingSemanticLabel(rating, currentLocale());
export const getRatingSemanticLabel = (rating?: number | string | null) => {
  const num = Number(rating);
  if (num >= 1 && num <= 5) {
    const custom = currentTierLabels()?.[String(num) as '5'];
    if (custom) return custom;
  }
  return baseRatingSemanticLabel(rating, currentLocale());
};
export const renderRatingStars = (rating?: number) => {
  const html = baseRenderRating(rating, currentLocale());
  if (!rating || rating < 1 || rating > 5) return html;
  const customLabel = getRatingSemanticLabel(rating) ?? '';
  const baseLabel = getBaseRatingSemanticLabel(rating) ?? '';
  if (!customLabel || !baseLabel || customLabel === baseLabel) return html;
  return html.replace(
    `<span class="rating-score" data-tier="${rating}">${baseLabel}</span>`,
    `<span class="rating-score" data-tier="${rating}">${escapeHtml(customLabel)}<span class="sr-only"> ${escapeHtml(baseLabel)}</span></span>`,
  );
};
export const getSubtypeLabel = (subtype?: string | null) => baseSubtypeLabel(subtype, currentLocale());
export const getCategoryBadgeLabel = (category: WorkCategory, subtype?: string | null) => baseCategoryBadgeLabel(category, subtype, currentLocale());
export const renderWorkCardMarkup = (props: Parameters<typeof baseRenderWorkCard>[0] & { isNsfw?: boolean }) => {
  const { isNsfw, ...cardProps } = props;
  let html = baseRenderWorkCard({ ...cardProps, coverUrl: cardProps.coverUrl ? workImageUrl(cardProps.coverUrl, isNsfw) : cardProps.coverUrl, locale: currentLocale() });
  if (isNsfw) {
    const nc = buildNsfwCoverPresentation(true, {
      compact: true,
      revealLabel: t('nsfw.veilRevealAria'),
      hideLabel: t('nsfw.veilHideAria'),
    });
    html = html.replace('<img class="cover-img"', `<img class="cover-img"${nc.imgAttrs}`);
    if (nc.blurred) {
      html = html
        .replace('<div class="cover-wrapper">', `<div class="cover-wrapper${nc.wrapClass}"${nc.wrapAttrs}>`)
        .replace(/(<img class="cover-img"[^>]*\/>)/, `$1${nc.veilHtml}`);
    }
  }
  const num = Number(props.systemList ?? props.rating);
  if (num >= 1 && num <= 5) {
    const customLabel = getRatingSemanticLabel(num);
    const baseLabel = getBaseRatingSemanticLabel(num);
    if (customLabel && baseLabel && customLabel !== baseLabel) {
      return html.replace(
        `<span class="rating-score" data-tier="${num}">${baseLabel}</span>`,
        `<span class="rating-score" data-tier="${num}">${escapeHtml(customLabel)}<span class="sr-only"> ${escapeHtml(baseLabel)}</span></span>`,
      );
    }
  }
  return html;
};
export const renderInSiteWorkCardMarkup = (props: Parameters<typeof baseRenderWorkCard>[0] & { isNsfw?: boolean }) => {
  const html = renderWorkCardMarkup(props);
  const label = escapeHtml(t('article.viewWorkAndReviews'));
  return html.replace(
    /<a class="discuss-link" href="([^"]+)"(?: target="_blank" rel="noopener noreferrer")?>[\s\S]*?<\/a>/,
    `<a class="discuss-link" href="$1">${label}</a>`,
  );
};
export const cleanWorkTitle = (raw: string) => {
  if (currentLocale() === 'zh-CN' && raw.startsWith('Disco Elysium Original Soundtrack')) return '极乐迪斯科原声集';
  return raw.replace(/\s*\([^)]*\)\s*$/, '').trim() || raw;
};
const BOOK_QUOTE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['《', '》'],
  ['『', '』'],
  ['〈', '〉'],
];
function hasOuterBookQuotes(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2) return false;
  for (const [open, close] of BOOK_QUOTE_PAIRS) {
    if (!trimmed.startsWith(open) || !trimmed.endsWith(close)) continue;
    let depth = 0;
    let closesEarly = false;
    for (let i = 0; i < trimmed.length; i += 1) {
      const ch = trimmed[i];
      if (ch === open) depth += 1;
      else if (ch === close) {
        depth -= 1;
        if (depth === 0 && i < trimmed.length - 1) {
          closesEarly = true;
          break;
        }
      }
    }
    if (!closesEarly && depth === 0) return true;
  }
  return false;
}
export function formatWorkTitleRef(cleanTitle: string, localeOverride?: string): string {
  const trimmed = cleanTitle.trim();
  if (hasOuterBookQuotes(trimmed)) return trimmed;
  const loc = (localeOverride || currentLocale()).toLowerCase();
  if (loc.startsWith('zh')) return `《${cleanTitle}》`;
  if (loc.startsWith('ja')) return `『${cleanTitle}』`;
  if (loc.startsWith('ko')) return `〈${cleanTitle}〉`;
  return cleanTitle;
}
export function wrapWorkTitleHtml(escapedCleanTitle: string, srHtml = '', localeOverride?: string): string {
  if (hasOuterBookQuotes(escapedCleanTitle)) return `${escapedCleanTitle}${srHtml}`;
  const loc = (localeOverride || currentLocale()).toLowerCase();
  if (loc.startsWith('zh')) return `《${escapedCleanTitle}${srHtml}》`;
  if (loc.startsWith('ja')) return `『${escapedCleanTitle}${srHtml}』`;
  if (loc.startsWith('ko')) return `〈${escapedCleanTitle}${srHtml}〉`;
  return `${escapedCleanTitle}${srHtml}`;
}
export function formatRatingCount(count: number): string {
  return count === 1 ? t('ratingCountOne', { count }) : t('ratingCount', { count });
}
function firstNonEmptyTitle(values?: string[] | null): string | undefined {
  if (!Array.isArray(values)) return undefined;
  for (const val of values) {
    if (typeof val === 'string') {
      const cleaned = cleanWorkAliasTitle(val);
      if (cleaned && !isRawSourceKeyLike(cleaned)) return cleaned;
    }
  }
  return undefined;
}

export function localizedWorkTitle(work?: WorkTitleLike | null, localeOverride?: string): string {
  if (!work) return '';
  const locale = localeOverride || currentLocale();
  const map = sanitizeWorkTitlesI18n(work.titlesI18n);
  const rawPrimary = cleanWorkAliasTitle(work.primaryTitle) || (work.primaryTitle || '').trim();
  const anyCleanAlias = () => {
    for (const [loc, values] of Object.entries(map)) {
      if (loc === WORK_SEARCH_ALIASES_KEY) continue;
      const found = firstNonEmptyTitle(values);
      if (found) return found;
    }
    return '';
  };
  const fallback = rawPrimary && !isRawSourceKeyLike(rawPrimary) ? rawPrimary : anyCleanAlias() || rawPrimary;
  if (locale === 'zh-CN') {
    return firstNonEmptyTitle(map['zh-CN']) || firstNonEmptyTitle(map.zh) || fallback;
  }
  if (locale === 'zh-TW') {
    return firstNonEmptyTitle(map['zh-TW']) || firstNonEmptyTitle(map.zh) || firstNonEmptyTitle(map['zh-CN']) || fallback;
  }
  if (locale === 'ja') {
    return firstNonEmptyTitle(map.ja) || fallback;
  }
  if (locale === 'ko') {
    return firstNonEmptyTitle(map.ko) || fallback;
  }
  if (locale === 'en') {
    return firstNonEmptyTitle(map.en) || fallback;
  }
  if (locale === WORK_SEARCH_ALIASES_KEY) return fallback;
  const baseLoc = locale.split('-')[0];
  return (
    firstNonEmptyTitle(map[locale]) ||
    (baseLoc !== WORK_SEARCH_ALIASES_KEY ? firstNonEmptyTitle(map[baseLoc]) : undefined) ||
    fallback
  );
}

export function resolveWorkOriginalSubtitle(
  work?: WorkTitleLike | null,
  displayedTitle?: string | null,
): string | null {
  if (!work) return null;
  const displayed = (displayedTitle ?? localizedWorkTitle(work)).trim();
  const displayedLower = displayed.toLowerCase();
  const primary = (work.primaryTitle || '').trim();

  if (primary && primary.toLowerCase() !== displayedLower) {
    // If primaryTitle already wraps "Displayed (Original)", unwrap the inner original cleanly.
    const parenMatch = /^(.+?)\s*[（(]([^()（）]+)[）)]\s*$/.exec(primary);
    if (parenMatch) {
      const outer = parenMatch[1].trim();
      const inner = parenMatch[2].trim();
      if (outer.toLowerCase() === displayedLower && inner && inner.toLowerCase() !== displayedLower) {
        return inner;
      }
    }
    return primary;
  }

  const displayedLocale = detectTitleLocale(displayed);
  if (displayedLocale !== 'ja') {
    const sanitized = sanitizeWorkTitlesI18n(work.titlesI18n);
    const jaTitle = firstNonEmptyTitle(sanitized.ja);
    if (jaTitle && jaTitle.toLowerCase() !== displayedLower) {
      return jaTitle;
    }
  }
  return null;
}

export function localizedPersonName(name: string, handle: string): string {
  const cleanHandle = String(handle ?? '').replace(/^@+/, '').trim();
  const trimmedName = String(name ?? '').trim().replace(/^@+/, '').trim();
  if (!trimmedName) return cleanHandle;
  return ['ko', 'en'].includes(currentLocale()) && /\p{Script=Han}/u.test(trimmedName)
    ? /\(([^)]+)\)/.exec(trimmedName)?.[1]?.trim() || trimmedName
    : trimmedName;
}

export function cleanPersonName(name: string): string {
  const raw = String(name ?? '').trim();
  const withoutParens = raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return withoutParens.replace(/^@+/, '').trim() || raw.replace(/^@+/, '').trim();
}

export function shouldShowProfileHandle(displayName?: string | null, handle?: string | null): boolean {
  const cleanHandle = String(handle ?? '').replace(/^@+/, '').trim();
  if (!cleanHandle) return false;
  const cleanName = cleanPersonName(localizedPersonName(String(displayName ?? ''), cleanHandle));
  return Boolean(cleanName) && cleanName.toLowerCase() !== cleanHandle.toLowerCase();
}

export function localizedCreator(work: DemoWork): string {
  const locale = currentLocale();
  return locale === 'zh-CN' ? work.creatorText : work.creatorsI18n?.[locale] || work.creatorsI18n?.[locale.split('-')[0]] || work.creatorsI18n?.en || work.creatorText;
}

export function parseLangFilter(raw?: string): string[] {
  if (!raw || raw === 'all') return ['zh', 'ja', 'ko', 'en'];
  const parts = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return parts.length > 0 ? parts : ['zh', 'ja', 'ko', 'en'];
}

export function getAuthorMonogram(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '读';
}
export function resolveUserAvatarUrl(handle?: string | null, explicitUrl?: string): string {
  const trimmed = (explicitUrl || '').trim();
  if (trimmed) return trimmed;
  const h = (handle || '').replace(/^@/, '').toLowerCase();
  const fromCtx = h ? userAvatarsContext.getStore()?.[h]?.trim() : '';
  if (fromCtx) return fromCtx;
  return '';
}
export function renderUserAvatarHtml(options: { handle?: string | null; name: string; avatarUrl?: string; className?: string; href?: string; ariaLabel?: string }): string {
  const cleanName = cleanPersonName((options.name || '').trim() || (options.handle || '').trim() || 'T');
  const monogram = getAuthorMonogram(cleanName);
  const hue = Array.from(cleanName).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 5;
  const url = resolveUserAvatarUrl(options.handle, options.avatarUrl);
  const baseCls = options.className || 'author-avatar';
  const href = (options.href || '').trim();
  const cls = [baseCls, url ? 'has-avatar-img' : '', href ? 'tp-avatar-link' : ''].filter(Boolean).join(' ');
  const hueAttr = url ? '' : ` data-avatar-hue="${hue}"`;
  const inner = url
    ? `<img class="tp-avatar-img" referrerpolicy="no-referrer" src="${escapeHtml(proxyImageUrl(url))}" alt="" loading="lazy" />`
    : escapeHtml(monogram);
  if (href) {
    const label = (options.ariaLabel || cleanName || options.handle || '').trim();
    return `<a href="${escapeHtml(href)}" class="${escapeHtml(cls)}"${hueAttr} aria-label="${escapeHtml(label)}">${inner}</a>`;
  }
  return `<span class="${escapeHtml(cls)}"${hueAttr} aria-hidden="true">${inner}</span>`;
}
