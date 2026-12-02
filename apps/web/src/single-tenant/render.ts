import MarkdownIt from 'markdown-it';
import { makeEditorialCoverDataUri } from '../data/covers.js';
import { formatEditorialDate, sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { isWorkNsfw, resolveSafeWorkImageUrl, type NsfwWorkLike } from '../utils/nsfw.js';
import { isVerifiedSourceUrl } from '../utils/verified-sources.js';
import type {
  DisplayMode,
  SpaceArticle,
  SpaceComment,
  SpaceFootprint,
  SpacePayload,
  SpaceTopic,
  SpaceWorkState,
  SystemList,
} from './types.js';

export { formatEditorialDate, sanitizeEditorialStatus };

const md = new MarkdownIt({ html: false, linkify: true, breaks: true });
const defaultImageRender = md.renderer.rules.image;
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  tokens[idx].attrSet('referrerpolicy', 'no-referrer');
  tokens[idx].attrSet('loading', 'lazy');
  return defaultImageRender ? defaultImageRender(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
};

export const SYSTEM_LISTS: Record<SystemList, string> = {
  ready: '收藏',
  '5': '夯',
  '4': '顶级',
  '3': '人上人',
  '2': 'NPC',
  '1': '拉完了',
  archive: '归档',
};

export const ACTIVE_LISTS: SystemList[] = ['5', '4', '3', '2', '1', 'ready'];

export type NormalizedCategory = 'game' | 'screen' | 'book' | 'audio' | 'other';

export const CATEGORY_FILTERS: Array<{ key: 'all' | Exclude<NormalizedCategory, 'other'>; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'game', label: '游戏' },
  { key: 'screen', label: '影视' },
  { key: 'book', label: '书籍' },
  { key: 'audio', label: '音频' },
];

export const CATEGORY_LABELS: Record<NormalizedCategory, string> = {
  game: '游戏',
  screen: '影视',
  book: '书籍',
  audio: '音频',
  other: '作品',
};

const COVER_PALETTES: Record<NormalizedCategory, [string, string, string, string]> = {
  game: ['GAME', '#161B24', '#222A39', '#7DA6E8'],
  screen: ['SCREEN', '#1E171B', '#2B2026', '#E58A9B'],
  book: ['BOOK', '#1C1915', '#29231B', '#D9A760'],
  audio: ['AUDIO', '#141D1A', '#1D2B26', '#67B894'],
  other: ['ARCHIVE', '#15181E', '#212630', '#B4BDCB'],
};

export const ICONS = {
  sun: '<svg class="theme-icon-sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg class="theme-icon-moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  rss: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1.2" fill="currentColor" stroke="none"/></svg>',
  search: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/></svg>',
  arrowLeft: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>',
  external: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  activity: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
  toc: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  chevron: '<svg class="tag-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
  close: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
};

export function escapeHtml(value = ''): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function unescapeAttr(value = ''): string {
  return value.replace(/&#39;/g, "'").replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}

export function safeUrl(value?: string): string {
  const trimmed = (value ?? '').trim();
  return trimmed && (/^https?:\/\//i.test(trimmed) || /^\/(?!\/)/.test(trimmed)) ? escapeHtml(trimmed) : '';
}

export function cleanTitle(raw = ''): string {
  const trimmed = (raw ?? '').trim();
  return trimmed.replace(/\s*\([^)]*\)\s*$/, '').trim() || trimmed;
}

export function normalizeWorkCategory(raw?: string): NormalizedCategory {
  const key = (raw ?? '').trim().toLowerCase();
  if (['game', 'games', 'rpg', 'vn', 'visual_novel'].includes(key)) return 'game';
  if (['screen', 'movie', 'film', 'tv', 'anime', 'video', 'drama', 'series'].includes(key)) return 'screen';
  if (['book', 'books', 'novel', 'manga', 'comic', 'literature'].includes(key)) return 'book';
  if (['audio', 'music', 'podcast', 'album', 'soundtrack', 'ost'].includes(key)) return 'audio';
  return 'other';
}

export function resolveTierLabel(list: SystemList, tierLabels?: Record<string, string> | null): string {
  if (list === '5' || list === '4' || list === '3' || list === '2' || list === '1') {
    const custom = tierLabels?.[list]?.trim();
    if (custom) return custom;
  }
  return SYSTEM_LISTS[list] ?? '';
}

type SingleTenantWorkRating = NsfwWorkLike & { contentWarning?: string };
const isSingleTenantWorkNsfw = (work: SingleTenantWorkRating) => work.contentWarning === 'nsfw' || isWorkNsfw(work);
const directWorkCover = (url: string | undefined, nsfw: boolean) => {
  // Single-tenant mode serves covers directly even for safe works.
  const resolved = resolveSafeWorkImageUrl(url, nsfw, raw => raw || '');
  return nsfw && /^(?:https?:\/\/[^/]+)?\/api\/(?:proxy\/image|image-proxy)(?:[?#]|$)/i.test(resolved) ? '' : resolved;
};

export function resolveWorkCover(work: Pick<SpaceWorkState, 'workTitle' | 'coverUrl' | 'customCoverUrl' | 'category' | 'mediaType'> & SingleTenantWorkRating): string {
  const raw = directWorkCover(work.customCoverUrl || work.coverUrl, isSingleTenantWorkNsfw(work));
  if (safeUrl(raw)) return raw;
  const cat = normalizeWorkCategory(work.category || work.mediaType);
  const [sub, bgStart, bgEnd, accent] = COVER_PALETTES[cat];
  const display = cleanTitle(work.workTitle || '未命名作品').slice(0, 12);
  return makeEditorialCoverDataUri(display, sub, bgStart, bgEnd, accent);
}

export function estimateReadingMinutes(article: Pick<SpaceArticle, 'readingMinutes' | 'body' | 'contentMarkdown' | 'summary'>): number {
  if (typeof article.readingMinutes === 'number' && article.readingMinutes > 0) {
    return Math.max(1, Math.round(article.readingMinutes));
  }
  const source = (article.body || article.contentMarkdown || article.summary || '')
    .replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[#>*`~\-\s]+/g, '');
  return Math.max(1, Math.ceil(source.length / 400));
}

export function stripMarkdownSummary(raw = '', limit = 160): string {
  const plain = raw
    .replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^[#>\-*+\s]+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > limit ? `${plain.slice(0, limit).trimEnd()}…` : plain;
}

const WORK_CARD_RE = /<touched-work-card\b([^>]*)>[\s\S]*?<\/touched-work-card\s*>(?:\s*<script\b[^>]*\bsrc=["'][^"']*\/widgets\.js["'][^>]*>\s*<\/script\s*>)?/gi;

function parseCardAttributes(attrBlock: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([a-z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  for (const match of attrBlock.matchAll(attrRe)) {
    const key = match[1]?.toLowerCase();
    const val = match[2] ?? match[3] ?? '';
    if (key) attrs[key] = unescapeAttr(val).trim();
  }
  return attrs;
}

function normalizeSystemListAttr(raw?: string, rating?: string): SystemList {
  if (raw === '5' || raw === '4' || raw === '3' || raw === '2' || raw === '1' || raw === 'ready' || raw === 'archive') {
    return raw;
  }
  const num = Number(rating);
  if (Number.isInteger(num) && num >= 1 && num <= 5) return String(num) as SystemList;
  return 'ready';
}

/** Only `<touched-work-card>` is interpreted as HTML; all other HTML in prose is escaped. */
export function prose(text = '', works: (SpaceWorkState & SingleTenantWorkRating)[] = [], tierLabels?: Record<string, string> | null): string {
  if (!text) return '';
  const output: string[] = [];
  let cursor = 0;
  for (const match of text.matchAll(WORK_CARD_RE)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      output.push(md.render(text.slice(cursor, index)));
    }
    const attrs = parseCardAttributes(match[1] ?? '');
    const normalizedUrl = attrs['work-url']?.split(/[?#]/)[0].replace(/\/$/, '');
    const matchedWork = works.find(w =>
      (attrs['work-id'] && w.id === attrs['work-id']) ||
      (normalizedUrl && w.workUrl?.split(/[?#]/)[0].replace(/\/$/, '') === normalizedUrl) ||
      (attrs['work-title'] && (w.workTitle === attrs['work-title'] || cleanTitle(w.workTitle) === cleanTitle(attrs['work-title']))),
    );
    const systemList = normalizeSystemListAttr(attrs['system-list'] || matchedWork?.systemList, attrs.rating);
    const parsedRating = Number(attrs.rating);
    const rawWorkUrl = attrs['work-url'] || matchedWork?.workUrl;
    const synthetic: SpaceWorkState & SingleTenantWorkRating = {
      id: matchedWork?.id || attrs['work-id'] || 'embedded-work',
      workTitle: attrs['work-title'] || matchedWork?.workTitle || '未命名作品',
      workUrl: isVerifiedSourceUrl(rawWorkUrl) ? rawWorkUrl : undefined,
      coverUrl: attrs['cover-url'] || matchedWork?.customCoverUrl || matchedWork?.coverUrl,
      isNsfw: attrs['is-nsfw'] === 'true' || attrs['content-warning'] === 'nsfw' || Boolean(matchedWork && isSingleTenantWorkNsfw(matchedWork)),
      category: attrs.category || matchedWork?.category || matchedWork?.mediaType,
      systemList,
      rating: Number.isInteger(parsedRating) && parsedRating >= 1 && parsedRating <= 5 ? parsedRating : matchedWork?.rating,
      statusText: attrs['status-text'] || attrs['part-context'] || attrs.status || matchedWork?.statusText,
      note: attrs.note || matchedWork?.note,
      updatedAt: matchedWork?.updatedAt,
    };
    output.push(`<div class="essay-work-card" data-embedded-work-card>${workCard(synthetic, { variant: 'horizontal', tierLabels })}</div>`);
    cursor = index + match[0].length;
  }
  if (cursor < text.length) {
    output.push(md.render(text.slice(cursor)));
  }
  return output.join('\n');
}

export function renderCommentHtml(text = ''): string {
  return md
    .renderInline(text || '')
    .replace(/^@([A-Za-z0-9_.-]+(?:\s+[A-Z][A-Za-z0-9_.-]+)*|[^\s:：<]+)/, '<span class="comment-mention">@$1</span>');
}

export function normalizeDisplayMode(mode?: SpaceArticle['displayMode']): DisplayMode {
  if (mode === 'hosted' || mode === 'full_text') return 'full_text';
  if (mode === 'title_only') return 'title_only';
  return 'summary';
}

export function approvedComments(list?: SpaceComment[]): SpaceComment[] {
  return (list ?? []).filter(cm => !cm.status || cm.status === 'approved');
}

export function publicArticles(space: SpacePayload): SpaceArticle[] {
  return (space.articles ?? [])
    .filter(article => article.visibility !== 'private')
    .slice()
    .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
}

export function visibleWorks(space: SpacePayload): SpaceWorkState[] {
  return (space.works ?? []).filter(work => work.visibility !== 'private' && work.systemList !== 'archive');
}

export function archivedPublicWorks(space: SpacePayload): SpaceWorkState[] {
  return (space.works ?? []).filter(work => work.visibility !== 'private' && work.systemList === 'archive');
}

export function publicTopics(space: SpacePayload): SpaceTopic[] {
  return (space.topics ?? []).filter(topic => topic.visibility !== 'private');
}

export function publicFootprints(space: SpacePayload): SpaceFootprint[] {
  const hiddenWorkIds = new Set(
    (space.works ?? [])
      .filter(work => work.visibility === 'private' || work.systemList === 'archive')
      .map(work => work.id),
  );
  return (space.footprints ?? []).filter(
    item => item.visibility !== 'private' && (!item.workId || !hiddenWorkIds.has(item.workId)),
  );
}

export function safePublicWorkUrl(raw?: string | null): string {
  const safe = safeUrl(raw ?? undefined);
  return safe && isVerifiedSourceUrl(safe) ? safe : '';
}

export function poster(work: SpaceWorkState & SingleTenantWorkRating): string {
  const title = cleanTitle(work.workTitle || '');
  const coverSrc = resolveWorkCover(work);
  const href = safePublicWorkUrl(work.workUrl);
  const note = (work.note ?? '').trim();
  const nsfw = isSingleTenantWorkNsfw(work);
  const imgMarkup = `<img class="poster-img" src="${escapeHtml(coverSrc)}" alt="${escapeHtml(title)}" loading="lazy" referrerpolicy="no-referrer"${nsfw ? ' data-no-proxy="1"' : ''}>`;
  const frame = href
    ? `<a class="poster-frame" href="${href}" target="_blank" rel="noopener noreferrer">${imgMarkup}</a>`
    : `<div class="poster-frame">${imgMarkup}</div>`;
  const titleMarkup = href
    ? `<a class="poster-title" href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)}</a>`
    : `<span class="poster-title">${escapeHtml(title)}</span>`;
  return `<figure class="poster-card" data-work-id="${escapeHtml(work.id)}">${frame}<figcaption class="poster-meta">${titleMarkup}${note ? `<p class="poster-note">${escapeHtml(note)}</p>` : ''}</figcaption></figure>`;
}

export interface WorkCardRenderOptions {
  variant?: 'grid' | 'horizontal';
  tierLabels?: Record<string, string> | null;
  hideTier?: boolean;
  anchorId?: boolean;
}

export function workCard(work: SpaceWorkState & SingleTenantWorkRating, options: WorkCardRenderOptions = {}): string {
  const nsfw = isSingleTenantWorkNsfw(work);
  const effectiveCover = directWorkCover(work.customCoverUrl || work.coverUrl, nsfw);
  const coverSrc = resolveWorkCover(work);
  const title = cleanTitle(work.workTitle || '');
  const href = safePublicWorkUrl(work.workUrl);
  const cat = normalizeWorkCategory(work.category || work.mediaType);
  const status = sanitizeEditorialStatus(work.statusText);
  const note = (work.note ?? '').trim();
  const dateText = formatEditorialDate(work.updatedAt);
  const tierNum = typeof work.rating === 'number' && work.rating >= 1 && work.rating <= 5
    ? String(work.rating)
    : ['5', '4', '3', '2', '1'].includes(work.systemList)
      ? work.systemList
      : '';
  const tierLabel = resolveTierLabel(work.systemList, options.tierLabels);

  const attrs: Record<string, string> = {
    'work-title': work.workTitle || '',
    'work-url': href,
    'cover-url': safeUrl(effectiveCover) ? effectiveCover : '',
    category: cat !== 'other' ? cat : (work.category || ''),
    rating: tierNum,
    'status-text': status,
    'system-list': work.systemList,
    note,
  };
  const attrList = Object.entries(attrs)
    .filter(([, val]) => Boolean(val))
    .map(([k, v]) => `${k}="${escapeHtml(v)}"`)
    .join(' ');
  const variantClass = options.variant === 'horizontal' ? ' is-horizontal' : '';
  const coverImg = `<img class="wc-cover" src="${escapeHtml(coverSrc)}" alt="${escapeHtml(title)}" loading="lazy" referrerpolicy="no-referrer"${nsfw ? ' data-no-proxy="1"' : ''}>`;
  const coverEl = href
    ? `<a class="wc-cover-wrap" href="${href}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">${coverImg}</a>`
    : `<div class="wc-cover-wrap">${coverImg}</div>`;
  const titleEl = href
    ? `<a class="wc-title-link" href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)}</a>`
    : `<span class="wc-title-text">${escapeHtml(title)}</span>`;

  const metaParts: string[] = [];
  if (!options.hideTier && tierLabel) {
    metaParts.push(`<span class="tier-pill" data-tier="${escapeHtml(work.systemList)}">${escapeHtml(tierLabel)}</span>`);
  }
  if (status && status !== tierLabel) {
    metaParts.push(`<span class="wc-status">${escapeHtml(status)}</span>`);
  }
  if (dateText) {
    metaParts.push(`<time class="wc-date" datetime="${escapeHtml(dateText)}">${escapeHtml(dateText)}</time>`);
  }

  const idAttr = options.anchorId ? ` id="work-${escapeHtml(work.id)}"` : '';
  return `<touched-work-card${idAttr} class="tp-work-card${variantClass}" data-work-id="${escapeHtml(work.id)}" data-category="${escapeHtml(cat)}" ${attrList}>${coverEl}<div class="wc-body"><div class="wc-title">${titleEl}</div>${metaParts.length ? `<div class="wc-meta">${metaParts.join('')}</div>` : ''}${note ? `<p class="wc-note">${escapeHtml(note)}</p>` : ''}</div></touched-work-card>`;
}
