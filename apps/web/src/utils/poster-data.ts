import type { DemoUserStudy, DemoWork } from '../data.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  getRatingSemanticLabel,
  getSystemList,
  localizedPersonName,
  localizedWorkTitle,
  t,
} from '../i18n.js';
import { isWorkNsfw } from './nsfw.js';
import { normalizePreviewMultilineNote } from './limits.js';
import {
  resolvePersonalCategory,
  resolvePersonalNsfw,
  resolvePersonalTitle,
} from './personal-overlay.js';
import { buildPosterWatermarkSignature } from './discourse-markdown.js';
import { resolveWorkCoverUrl } from '../views/work-cover.js';

export type PosterNsfwMode = 'blur' | 'exclude' | 'hide' | 'show';

export interface PosterWorkPayloadItem {
  workId: string;
  cleanTitle: string;
  category: string;
  coverUrl: string;
  hasArtwork: boolean;
  isNsfw: boolean;
  noProxy: boolean;
  isPrivate: boolean;
  globalTier: number;
  topics: Record<string, number>;
  summaryNote?: string;
  topicNotes?: Record<string, string>;
}

export interface PosterTopicPayloadItem {
  id: string;
  title: string;
  tierLabels: Record<string, string>;
}

export interface PosterStudioPayload {
  handle: string;
  ownerName: string;
  defaultSuffix: string;
  defaultTitle: string;
  initialScope: string;
  initialCategory: string;
  initialTiers: number[];
  initialNsfwMode: 'blur' | 'exclude' | 'show';
  globalLabels: Record<string, string>;
  topics: PosterTopicPayloadItem[];
  works: PosterWorkPayloadItem[];
  rankedCountTplPlural: string;
  rankedCountTplSingular: string;
  emptyLabel: string;
  loadingLabel: string;
  watermark: string;
  corsNotice?: string;
  screenshotViewLabel?: string;
  exitScreenshotViewLabel?: string;
  screenshotHint?: string;
  corsExportBlockedToast?: string;
  getExtensionLabel?: string;
}

export interface PosterFilterState {
  scopeTopicId: string;
  category: string;
  nsfwMode: PosterNsfwMode;
  includePrivate: boolean;
  enabledTiers: ReadonlySet<number> | readonly number[];
}

export interface PosterTierRow {
  tier: 5 | 4 | 3 | 2 | 1;
  label: string;
  enabled: boolean;
  items: PosterWorkPayloadItem[];
}

export interface PosterFilteredResult {
  activeTopic: PosterTopicPayloadItem | null;
  allRows: PosterTierRow[];
  visibleRows: PosterTierRow[];
  totalVisible: number;
}

export interface PosterCoverFetchSpec {
  url: string;
  cors: boolean;
}

const POSTER_PROXY_PATH_RE = /^\/api\/(?:proxy\/image|image-proxy)\/?$/i;
const POSTER_TIERS: readonly (5 | 4 | 3 | 2 | 1)[] = [5, 4, 3, 2, 1];

export function isPosterProxyPath(src: string, baseOrigin = 'https://touched.page'): boolean {
  const trimmed = (src || '').trim();
  if (!trimmed) return false;
  if (typeof URL.canParse === 'function' && !URL.canParse(trimmed, baseOrigin)) return true;
  try {
    return POSTER_PROXY_PATH_RE.test(new URL(trimmed, baseOrigin).pathname);
  } catch (error) {
    console.warn('[touched.page] Invalid poster proxy URL check:', error);
    return true;
  }
}

/**
 * Resolves the exact fetch spec for a single poster cover on Canvas.
 * Hard NSFW invariant: `isNsfw || noProxy` NEVER routes through `/api/proxy/image`.
 * Safe external covers go straight to same-origin `/api/proxy/image?url=...` (hitting 7-day immutable browser cache).
 */
export function resolvePosterCoverSource(
  item: Pick<PosterWorkPayloadItem, 'coverUrl' | 'hasArtwork' | 'isNsfw' | 'noProxy'>,
  pageOrigin = 'https://touched.page',
): PosterCoverFetchSpec | null {
  const raw = (item.coverUrl || '').trim();
  const isNsfw = Boolean(item.isNsfw || item.noProxy);
  if (!raw || !item.hasArtwork || /^data:image\/svg\+xml/i.test(raw)) return null;

  if (isNsfw) {
    if (isPosterProxyPath(raw, pageOrigin)) return null;
    if (/^data:image\//i.test(raw)) return { url: raw, cors: false };
    if (typeof URL.canParse === 'function' && !URL.canParse(raw, pageOrigin)) return null;
    try {
      const u = new URL(raw, pageOrigin);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      return { url: u.href, cors: u.origin !== new URL(pageOrigin).origin };
    } catch (error) {
      console.warn('[touched.page] Invalid NSFW poster cover URL:', error);
      return null;
    }
  }

  if (/^data:image\//i.test(raw)) return { url: raw, cors: false };
  if (typeof URL.canParse === 'function' && !URL.canParse(raw, pageOrigin)) return null;
  try {
    const base = new URL(pageOrigin);
    const u = new URL(raw, base);
    if (u.origin === base.origin) {
      return { url: u.pathname + u.search, cors: false };
    }
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return { url: `/api/proxy/image?url=${encodeURIComponent(u.href)}`, cors: false };
    }
    return null;
  } catch (error) {
    console.warn('[touched.page] Invalid safe poster cover URL:', error);
    return null;
  }
}

export function formatPosterRankedCount(count: number, tplSingular: string, tplPlural: string): string {
  const tpl = count === 1 ? (tplSingular || tplPlural) : tplPlural;
  return tpl.replace(/\{count\}/g, String(count));
}

export function filterPosterRows(
  payload: Pick<PosterStudioPayload, 'globalLabels' | 'topics' | 'works'>,
  state: PosterFilterState,
): PosterFilteredResult {
  const activeTopic = state.scopeTopicId
    ? (payload.topics.find((tp) => tp.id === state.scopeTopicId || tp.title === state.scopeTopicId) ?? null)
    : null;
  const enabledSet = state.enabledTiers instanceof Set ? state.enabledTiers : new Set<number>(state.enabledTiers);
  const excludeNsfw = state.nsfwMode === 'exclude' || state.nsfwMode === 'hide';
  const catFilter = state.category || 'all';

  const allRows: PosterTierRow[] = POSTER_TIERS.map((tier) => {
    const key = String(tier);
    const label = activeTopic?.tierLabels?.[key] || payload.globalLabels[key] || key;
    const enabled = enabledSet.has(tier);
    const items = payload.works.filter((w) => {
      if (!state.includePrivate && w.isPrivate) return false;
      if (excludeNsfw && w.isNsfw) return false;
      if (catFilter !== 'all' && w.category !== catFilter) return false;
      const wTier = activeTopic ? (w.topics[activeTopic.id] ?? 0) : w.globalTier;
      return wTier === tier;
    });
    return { tier, label, enabled, items };
  });

  const visibleRows = allRows.filter((row) => row.enabled && row.items.length > 0);
  const totalVisible = visibleRows.reduce((sum, row) => sum + row.items.length, 0);
  return { activeTopic, allRows, visibleRows, totalVisible };
}

export function buildPosterStudioPayload(input: {
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
  isOwner: boolean;
  topicId?: string;
  category?: string;
  tiersParam?: string;
}): PosterStudioPayload {
  const { study, works, isOwner } = input;
  const activeTopic = input.topicId
    ? study.topics.find((tp) => tp.id === input.topicId || tp.title === input.topicId)
    : undefined;
  const activeCategory = ['game', 'screen', 'book', 'audio'].includes(input.category || '')
    ? input.category!
    : 'all';

  const parsedTiers =
    input.tiersParam === 'top2'
      ? [5, 4]
      : (input.tiersParam || '')
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => [5, 4, 3, 2, 1].includes(n));
  const initialTiers = parsedTiers.length ? parsedTiers : [5, 4, 3, 2, 1];

  const ownerName = cleanPersonName(localizedPersonName(study.displayName, study.handle));
  const defaultSuffix = t('tasteBoard2');
  const defaultTitle = `${ownerName} · ${activeTopic ? activeTopic.title : defaultSuffix}`;

  const visibleStates = [...study.states]
    .filter((st) => getSystemList(st) !== 'archive')
    .sort((a, b) => (a.tierOrder ?? 0) - (b.tierOrder ?? 0));

  const posterWorks: PosterWorkPayloadItem[] = visibleStates.map((st) => {
    const w = works[st.workId];
    const itemNsfw = resolvePersonalNsfw({ state: st, work: w, isOwner });
    const rawTitle = localizedWorkTitle(w) || st.workTitle;
    const cleanTitle = resolvePersonalTitle(st, cleanWorkTitle(rawTitle));
    const effCat = resolvePersonalCategory(st, w);
    const cov = resolveWorkCoverUrl({
      customCoverUrl: st.customCoverUrl,
      coverUrl: w?.coverUrl,
      isOwner,
      fallbackTitle: cleanTitle,
      fallbackCategory: effCat,
      isNsfw: itemNsfw,
      noProxy: isWorkNsfw(w),
    });
    const exposeNote = isOwner || st.visibility !== 'private';
    const summaryNote = exposeNote ? normalizePreviewMultilineNote(st.summaryNote) : '';
    const topicsMap: Record<string, number> = {};
    const topicNotes: Record<string, string> = {};
    for (const tp of study.topics) {
      const item = tp.items.find((i) => i.workId === st.workId);
      if (item) {
        topicsMap[tp.id] =
          item.topicScore && item.topicScore >= 1 && item.topicScore <= 5
            ? item.topicScore
            : st.rating && st.rating >= 1 && st.rating <= 5
              ? st.rating
              : 5;
        if (exposeNote) {
          const cleanNote = normalizePreviewMultilineNote(item.contextNote);
          if (cleanNote) topicNotes[tp.id] = cleanNote;
        }
      }
    }
    const entry: PosterWorkPayloadItem = {
      workId: st.workId,
      cleanTitle,
      category: effCat,
      coverUrl: cov.hasArtwork ? (cov.noProxy ? cov.rawUrl : cov.src) : '',
      hasArtwork: cov.hasArtwork,
      isNsfw: itemNsfw,
      noProxy: cov.noProxy,
      isPrivate: st.visibility === 'private',
      globalTier: st.rating && [5, 4, 3, 2, 1].includes(st.rating) ? st.rating : 0,
      topics: topicsMap,
    };
    if (summaryNote) entry.summaryNote = summaryNote;
    if (Object.keys(topicNotes).length > 0) entry.topicNotes = topicNotes;
    return entry;
  });

  const globalLabels: Record<string, string> = {
    '5': study.tierLabels?.['5'] || getRatingSemanticLabel(5)!,
    '4': study.tierLabels?.['4'] || getRatingSemanticLabel(4)!,
    '3': study.tierLabels?.['3'] || getRatingSemanticLabel(3)!,
    '2': study.tierLabels?.['2'] || getRatingSemanticLabel(2)!,
    '1': study.tierLabels?.['1'] || getRatingSemanticLabel(1)!,
  };

  return {
    handle: study.handle,
    ownerName,
    defaultSuffix,
    defaultTitle,
    initialScope: activeTopic?.id || '',
    initialCategory: activeCategory,
    initialTiers,
    initialNsfwMode: 'blur',
    globalLabels,
    topics: study.topics.map((tp) => ({
      id: tp.id,
      title: tp.title,
      tierLabels: tp.tierLabels ? { ...tp.tierLabels } : {},
    })),
    works: posterWorks,
    rankedCountTplPlural: t('poster.rankedCount', { count: '{count}' }),
    rankedCountTplSingular: t('poster.rankedCountOne', { count: '{count}' }),
    emptyLabel: t('poster.empty'),
    loadingLabel: t('poster.loadingCovers'),
    watermark: buildPosterWatermarkSignature(study.handle),
    corsNotice: t('poster.corsNotice'),
    screenshotViewLabel: t('poster.screenshotView'),
    exitScreenshotViewLabel: t('poster.exitScreenshotView'),
    screenshotHint: t('poster.screenshotHint'),
    corsExportBlockedToast: t('poster.corsExportBlockedToast'),
    getExtensionLabel: t('poster.getExtension'),
  };
}
