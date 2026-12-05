import {
  detectNsfwSignal,
  extractFromHtmlAndUrl,
  isAdultSiteNamespace,
  STARTER_RULE_PACK,
} from '../site-rules/index.js';

export interface NativePageMetadataPayload {
  ok: boolean;
  finalUrl?: string;
  title?: string;
  htmlHead?: string;
  html?: string;
  coverUrl?: string;
  creator?: string;
  releaseYear?: number | string;
  category?: string;
  subtype?: string;
  isNsfw?: boolean;
  error?: string;
}

export interface TouchedNativeBridge {
  isNativeShell: true;
  platform?: string;
  fetchPageMetadata?: (
    url: string,
  ) => Promise<string | NativePageMetadataPayload> | string | NativePageMetadataPayload;
  fetchPageHtml?: (reqId: string, url: string) => void;
  setStatusBarTheme?: (theme: 'dark' | 'light') => void;
  openServerSwitcher?: () => void;
}

export interface ResolvedNativeShareMetadata {
  url: string;
  canonicalUrl: string;
  namespace: string;
  sourceLabel: string;
  title: string;
  originalTitle: string;
  coverUrl: string;
  creatorText: string;
  releaseYear: number;
  mediaType: string;
  isNsfw: boolean;
}

const EXTRA_PLATFORM_LABELS: Record<string, string> = {
  dlsite: 'DLsite',
  fanza: 'FANZA',
  getchu: 'Getchu',
  anilist: 'AniList',
  neodb: 'NeoDB',
  xbox: 'Xbox',
};

const HOST_NAMESPACE_MAP: Array<[RegExp, string]> = [
  [/(?:^|\.)qidian\.com$/i, 'qidian'],
  [/(?:^|\.)weread\.qq\.com$/i, 'weread'],
  [/(?:^|\.)steampowered\.com$/i, 'steam'],
  [/(?:^|\.)douban\.com$/i, 'douban'],
  [/(?:^|\.)(?:bgm\.tv|bangumi\.tv|chii\.in)$/i, 'bangumi'],
  [/(?:^|\.)(?:bilibili\.com|b23\.tv)$/i, 'bilibili'],
  [/(?:^|\.)vndb\.org$/i, 'vndb'],
  [/(?:^|\.)erogamescape(?:\.dyndns)?\.org$/i, 'erogamescape'],
  [/(?:^|\.)taptap\.(?:cn|io)$/i, 'taptap'],
  [/(?:^|\.)dlsite\.com$/i, 'dlsite'],
  [/(?:^|\.)(?:dmm\.co\.jp|fanza\.co\.jp)$/i, 'fanza'],
  [/(?:^|\.)getchu\.com$/i, 'getchu'],
  [/(?:^|\.)anilist\.co$/i, 'anilist'],
  [/(?:^|\.)neodb\.social$/i, 'neodb'],
  [/(?:^|\.)xbox\.com$/i, 'xbox'],
];

const SITE_TITLE_SUFFIX_RE =
  /\s*(?:(?:[_-]\s*(?:番剧|番劇|国创|國創|动画|動畫|电影|電影|电视剧|電視劇|纪录片|紀錄片|全集|高清独家在线观看))*[_-]\s*(?:起点中文网|起點中文網|微信读书|微信讀書|哔哩哔哩|嗶哩嗶哩|bilibili|豆瓣|Bangumi|TapTap|DLsite|FANZA|Getchu).*$|[-|]\s*(?:起点中文网|起點中文網|微信读书|微信讀書|TapTap|DLsite|FANZA|Getchu)\s*$)/i;

export const cleanText = (raw: unknown, maxLen = 300): string => {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
};

export function cleanNativeShareTitle(raw: unknown): string {
  const base = cleanText(raw, 300);
  if (!base) return '';
  return base.replace(SITE_TITLE_SUFFIX_RE, '').trim() || base;
}

export function isProxyImagePath(raw: string): boolean {
  const trimmed = raw.trim();
  if (/^\/api\/(?:proxy\/image|image-proxy)(?:[/?#]|$)/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return /^\/api\/(?:proxy\/image|image-proxy)(?:\/|$)/i.test(parsed.pathname);
  } catch (error) {
    if (!(error instanceof TypeError)) console.warn('[touched.page] Proxy URL check error:', error);
    return false;
  }
}

export function safeDirectHttpUrl(raw?: string | null, httpsOnly = false): string {
  const trimmed = cleanText(raw, 2048);
  if (!trimmed || isProxyImagePath(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    const okProto = httpsOnly
      ? parsed.protocol === 'https:'
      : parsed.protocol === 'https:' || parsed.protocol === 'http:';
    if (!okProto || parsed.username || parsed.password) return '';
    return parsed.href;
  } catch (error) {
    if (!(error instanceof TypeError)) console.warn('[touched.page] Invalid URL ignored:', error);
    return '';
  }
}

function parseReleaseYear(raw: unknown): number {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 1800 && raw <= 2100) return raw;
  const match = /\b(18\d{2}|19\d{2}|20\d{2}|21\d{2})\b/.exec(String(raw ?? ''));
  return match ? Number(match[1]) : 0;
}

export function resolveNativeMediaType(input: {
  extractedCategory?: string;
  extractedSubtype?: string;
  namespace?: string;
  fallbackCategory?: string;
  fallbackSubtype?: string;
}): string {
  const subtype = cleanText(input.extractedSubtype || input.fallbackSubtype, 40).toLowerCase();
  const ns = cleanText(input.namespace, 40).toLowerCase();
  const cat = cleanText(input.extractedCategory, 40).toLowerCase();
  const fb = cleanText(input.fallbackCategory, 40).toLowerCase();
  const pick = cat && cat !== 'other' ? cat : fb;
  if (pick === 'game' || pick === 'videogame') return 'game';
  if (pick === 'book' || pick === 'novel' || pick === 'web_novel' || pick === 'manga' || pick === 'comic') return 'book';
  if (pick === 'audio' || pick === 'music' || pick === 'album') return 'music';
  if (pick === 'anime') return 'anime';
  if (pick === 'movie' || pick === 'film' || pick === 'tv') return 'movie';
  if (pick === 'screen' || pick === 'video') {
    return subtype === 'anime' || ns === 'bangumi' || ns === 'bilibili' ? 'anime' : 'movie';
  }
  return '';
}

export function resolvePlatformLabel(
  namespace: string,
  url: string,
  sourceNames: Record<string, string>,
): string {
  let key = cleanText(namespace, 80).toLowerCase();
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch (error) {
    if (!(error instanceof TypeError)) console.warn('[touched.page] Failed parsing platform host:', error);
  }
  if (!sourceNames[key] && !EXTRA_PLATFORM_LABELS[key] && host) {
    for (const [pattern, mapped] of HOST_NAMESPACE_MAP) {
      if (pattern.test(host)) {
        key = mapped;
        break;
      }
    }
  }
  if (sourceNames[key]) return sourceNames[key];
  if (EXTRA_PLATFORM_LABELS[key]) return EXTRA_PLATFORM_LABELS[key];
  return host.replace(/^(?:www|m)\./i, '') || key;
}

export function parseBridgePayload(raw: unknown): NativePageMetadataPayload | null {
  if (!raw) return null;
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch (error) {
      console.warn('[touched.page] Invalid JSON returned by TouchedNative bridge:', error);
      return null;
    }
  }
  if (!obj || typeof obj !== 'object') return null;
  const rec = obj as Record<string, unknown>;
  return {
    ok: rec.ok === true,
    finalUrl: typeof rec.finalUrl === 'string' ? rec.finalUrl : undefined,
    title: typeof rec.title === 'string' ? rec.title : undefined,
    htmlHead: typeof rec.htmlHead === 'string' ? rec.htmlHead : undefined,
    html: typeof rec.html === 'string' ? rec.html : undefined,
    coverUrl: typeof rec.coverUrl === 'string' ? rec.coverUrl : undefined,
    creator: typeof rec.creator === 'string' ? rec.creator : undefined,
    releaseYear: typeof rec.releaseYear === 'number' || typeof rec.releaseYear === 'string' ? rec.releaseYear : undefined,
    category: typeof rec.category === 'string' ? rec.category : undefined,
    subtype: typeof rec.subtype === 'string' ? rec.subtype : undefined,
    isNsfw: rec.isNsfw === true,
    error: typeof rec.error === 'string' ? rec.error : undefined,
  };
}

export async function extractNativeShareMetadata(
  requestedUrl: string,
  payload: NativePageMetadataPayload,
  sourceNames: Record<string, string> = {},
): Promise<ResolvedNativeShareMetadata | null> {
  if (!payload.ok) return null;
  const targetUrl = safeDirectHttpUrl(payload.finalUrl) || safeDirectHttpUrl(requestedUrl);
  if (!targetUrl) return null;
  const rawHtml = payload.html || payload.htmlHead || '';

  const extracted = await extractFromHtmlAndUrl({
    url: targetUrl,
    html: rawHtml,
    declarativeRules: STARTER_RULE_PACK.rules,
  });

  const title = cleanNativeShareTitle(extracted.extractedTitle) || cleanNativeShareTitle(payload.title);
  const originalTitle = cleanText(extracted.originalTitle, 300);
  const coverUrl = safeDirectHttpUrl(extracted.extractedCoverUrl, true)
    || safeDirectHttpUrl(payload.coverUrl, true);
  const creatorText = cleanText(extracted.creatorText, 120) || cleanText(payload.creator, 120);
  const releaseYear = parseReleaseYear(extracted.releaseYear ?? payload.releaseYear);
  const mediaType = resolveNativeMediaType({
    extractedCategory: extracted.extractedCategory,
    extractedSubtype: extracted.extractedSubtype,
    namespace: extracted.namespace,
    fallbackCategory: payload.category,
    fallbackSubtype: payload.subtype,
  });
  const isNsfw = Boolean(
    payload.isNsfw === true ||
    extracted.isNsfw === true ||
    isAdultSiteNamespace(extracted.namespace) ||
    detectNsfwSignal({
      namespace: extracted.namespace,
      url: targetUrl,
      html: rawHtml,
      rawMetadata: extracted.rawMetadata,
    }),
  );
  const canonicalUrl = safeDirectHttpUrl(extracted.canonicalUrl) || targetUrl;
  const sourceLabel = resolvePlatformLabel(extracted.namespace, canonicalUrl, sourceNames);

  if (!title && !coverUrl && !creatorText && !isNsfw) return null;

  return {
    url: targetUrl,
    canonicalUrl,
    namespace: extracted.namespace,
    sourceLabel,
    title,
    originalTitle: originalTitle && originalTitle.toLowerCase() !== title.toLowerCase() ? originalTitle : '',
    coverUrl,
    creatorText,
    releaseYear,
    mediaType,
    isNsfw,
  };
}
