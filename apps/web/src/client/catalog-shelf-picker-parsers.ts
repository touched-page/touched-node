export type ShelfSourceId = 'bangumi' | 'anilist';
export type ShelfScoreMode = 'high' | 'all';
export type ShelfLibraryTab = 'unimported' | 'in_library';

export interface ShelfItem {
  source: ShelfSourceId;
  namespace: ShelfSourceId;
  externalId: string;
  sourceKey: string;
  title: string;
  altTitles?: Record<string, string[]>;
  mediaType: 'game' | 'film' | 'book' | 'audio';
  subtype?: string;
  releaseYear?: number;
  coverUrl: string;
  coverFallbackUrl: string;
  canonicalUrl: string;
  isNsfw: boolean;
  userScore: number;
  isHighScore: boolean;
  inLibrary: boolean;
  existingPublicId: string;
  orderIndex: number;
}

export const SHELF_PAGE_SIZE = 50;
export const SHELF_OVERLAY_BATCH_SIZE = 50;

export function normalizeShelfUsername(_source: ShelfSourceId, raw: string): string {
  let s = String(raw || '').trim();
  if (!s) return '';
  try {
    if (/^https?:\/\//i.test(s)) {
      const u = new URL(s);
      const parts = u.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p.toLowerCase() === 'user');
      s = idx >= 0 && parts[idx + 1] ? decodeURIComponent(parts[idx + 1]!) : (parts[0] || '');
    }
  } catch (error) {
    console.warn('[touched.page] Shelf username URL parse fallback:', error);
  }
  s = s.replace(/^@+/, '').replace(/\/+$/, '').trim();
  if (!s || s.length > 80 || /[\s/?#\\]/.test(s)) return '';
  return s;
}

export function isVerifiedShelfCoverUrl(source: ShelfSourceId, raw: string): boolean {
  const s = String(raw || '').trim();
  if (!s) return false;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    const h = u.hostname.toLowerCase();
    if (source === 'bangumi') return h === 'lain.bgm.tv' || h === 'bgm.tv' || h.endsWith('.bgm.tv');
    return h === 's4.anilist.co';
  } catch (error) {
    console.warn('[touched.page] Shelf cover URL validation skipped:', error);
    return false;
  }
}

function normalizeHttpsUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let s = raw.trim();
  if (!s) return '';
  if (s.startsWith('//')) s = 'https:' + s;
  if (s.startsWith('http://')) s = 'https://' + s.slice(7);
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && !u.username && !u.password ? u.toString() : '';
  } catch (error) {
    console.warn('[touched.page] Shelf HTTPS URL normalize skipped:', error);
    return '';
  }
}

function extractShelfYear(raw: unknown): number | undefined {
  if (typeof raw === 'number') {
    const y = Math.trunc(raw);
    return y >= 1800 && y <= 2200 ? y : undefined;
  }
  const m = /\b(1[89]\d{2}|20\d{2}|21\d{2})\b/.exec(String(raw || ''));
  const y = m ? Number(m[1]) : 0;
  return y >= 1800 && y <= 2200 ? y : undefined;
}

function mapBangumiSubjectType(rawType: unknown): { mediaType: ShelfItem['mediaType']; subtype?: string } | null {
  const n = Number(rawType);
  if (n === 1) return { mediaType: 'book' };
  if (n === 2) return { mediaType: 'film', subtype: 'anime' };
  if (n === 3) return { mediaType: 'audio' };
  if (n === 4) return { mediaType: 'game' };
  if (n === 6) return { mediaType: 'film', subtype: 'movie' };
  return null;
}

export function parseBangumiCollectionsPage(
  payload: unknown,
  locale = 'zh-CN',
  baseOrderIndex = 0,
): { items: ShelfItem[]; total: number; rawCount: number; hasMore: boolean } {
  const obj = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;
  const rows = Array.isArray(obj?.data) ? obj.data : [];
  const total = Math.max(0, Number(obj?.total) || 0);
  const offset = Math.max(0, Number(obj?.offset) || 0);
  const isZh = String(locale || 'zh-CN').toLowerCase().startsWith('zh');
  const items: ShelfItem[] = [];
  const seen = new Set<string>();
  let order = baseOrderIndex;

  for (const entry of rows) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const subject = rec.subject && typeof rec.subject === 'object' ? (rec.subject as Record<string, unknown>) : null;
    if (!subject) continue;
    const externalId = String(rec.subject_id ?? subject.id ?? '').trim();
    if (!/^\d+$/.test(externalId)) continue;
    const sourceKey = `bangumi:${externalId}`;
    if (seen.has(sourceKey)) continue;
    seen.add(sourceKey);

    const mapped = mapBangumiSubjectType(rec.subject_type ?? subject.type);
    if (!mapped) continue;
    const rawName = String(subject.name || '').trim();
    const rawCn = String(subject.name_cn || '').trim();
    const title = isZh ? (rawCn || rawName) : (rawName || rawCn);
    if (!title) continue;

    const altTitles: Record<string, string[]> = {};
    if (rawCn) altTitles['zh-CN'] = [rawCn];
    if (rawName && rawName !== rawCn) altTitles.ja = [rawName];

    const imgs = subject.images && typeof subject.images === 'object' ? (subject.images as Record<string, unknown>) : null;
    const rawCover = normalizeHttpsUrl(imgs?.large || imgs?.common || imgs?.medium || subject.image);
    const coverUrl = isVerifiedShelfCoverUrl('bangumi', rawCover) ? rawCover : '';
    const rawFb = normalizeHttpsUrl(imgs?.common || imgs?.medium || imgs?.small);
    const coverFallbackUrl = rawFb && rawFb !== coverUrl && isVerifiedShelfCoverUrl('bangumi', rawFb) ? rawFb : '';

    const rawRate = Math.round(Number(rec.rate) || 0);
    const userScore = rawRate >= 1 && rawRate <= 10 ? rawRate : 0;
    items.push({
      source: 'bangumi',
      namespace: 'bangumi',
      externalId,
      sourceKey,
      title,
      ...(Object.keys(altTitles).length ? { altTitles } : {}),
      mediaType: mapped.mediaType,
      ...(mapped.subtype ? { subtype: mapped.subtype } : {}),
      releaseYear: extractShelfYear(subject.date),
      coverUrl,
      coverFallbackUrl,
      canonicalUrl: `https://bgm.tv/subject/${encodeURIComponent(externalId)}`,
      isNsfw: Boolean(subject.nsfw || rec.nsfw),
      userScore,
      isHighScore: userScore >= 8,
      inLibrary: false,
      existingPublicId: '',
      orderIndex: order++,
    });
  }

  return { items, total, rawCount: rows.length, hasMore: rows.length > 0 && offset + rows.length < total };
}

export function parseAnilistCollectionPage(
  payload: unknown,
  locale = 'zh-CN',
  baseOrderIndex = 0,
): { items: ShelfItem[]; hasNextAnime: boolean; hasNextManga: boolean; hasMore: boolean } {
  const root = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;
  const data = root?.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null;
  const animeCol = data?.anime && typeof data.anime === 'object' ? (data.anime as Record<string, unknown>) : null;
  const mangaCol = data?.manga && typeof data.manga === 'object' ? (data.manga as Record<string, unknown>) : null;
  const hasNextAnime = Boolean(animeCol?.hasNextChunk);
  const hasNextManga = Boolean(mangaCol?.hasNextChunk);

  const loc = String(locale || 'zh-CN').toLowerCase();
  const byKey = new Map<string, ShelfItem>();
  let order = baseOrderIndex;

  const absorbCollection = (col: Record<string, unknown> | null) => {
    const lists = Array.isArray(col?.lists) ? col.lists : [];
    for (const list of lists) {
      const entries = list && typeof list === 'object' && Array.isArray((list as Record<string, unknown>).entries)
        ? ((list as Record<string, unknown>).entries as unknown[])
        : [];
      for (const entry of entries) {
        if (!entry || typeof entry !== 'object') continue;
        const rec = entry as Record<string, unknown>;
        const media = rec.media && typeof rec.media === 'object' ? (rec.media as Record<string, unknown>) : null;
        if (!media) continue;
        const kind = media.type === 'ANIME' ? 'anime' : media.type === 'MANGA' ? 'manga' : '';
        const rawId = media.id != null ? String(media.id).trim() : '';
        if (!kind || !/^\d+$/.test(rawId)) continue;
        const externalId = `${kind}/${rawId}`;
        const sourceKey = `anilist:${externalId}`;

        const rawScore = Math.round(Number(rec.score) || 0);
        const userScore = rawScore >= 1 && rawScore <= 100 ? rawScore : 0;
        const prev = byKey.get(sourceKey);
        if (prev) {
          if (userScore > prev.userScore) {
            prev.userScore = userScore;
            prev.isHighScore = userScore >= 80;
          }
          continue;
        }

        const tObj = media.title && typeof media.title === 'object' ? (media.title as Record<string, unknown>) : {};
        const native = String(tObj.native || '').trim();
        const romaji = String(tObj.romaji || '').trim();
        const english = String(tObj.english || '').trim();
        const title = loc === 'ja'
          ? (native || romaji || english)
          : loc === 'en'
            ? (english || romaji || native)
            : (native || english || romaji);
        if (!title) continue;

        const altTitles: Record<string, string[]> = {};
        if (native) altTitles.ja = [native];
        if (english) altTitles.en = [english];
        if (romaji && romaji.toLowerCase() !== english.toLowerCase()) {
          altTitles.en = altTitles.en ? [...altTitles.en, romaji] : [romaji];
        }

        const imgs = media.coverImage && typeof media.coverImage === 'object'
          ? (media.coverImage as Record<string, unknown>)
          : {};
        const rawCover = normalizeHttpsUrl(imgs.extraLarge || imgs.large || imgs.medium);
        const coverUrl = isVerifiedShelfCoverUrl('anilist', rawCover) ? rawCover : '';
        const rawFb = normalizeHttpsUrl(imgs.large || imgs.medium);
        const coverFallbackUrl = rawFb && rawFb !== coverUrl && isVerifiedShelfCoverUrl('anilist', rawFb) ? rawFb : '';
        const startDate = media.startDate && typeof media.startDate === 'object'
          ? (media.startDate as Record<string, unknown>)
          : null;

        byKey.set(sourceKey, {
          source: 'anilist',
          namespace: 'anilist',
          externalId,
          sourceKey,
          title,
          ...(Object.keys(altTitles).length ? { altTitles } : {}),
          mediaType: kind === 'anime' ? 'film' : 'book',
          subtype: kind === 'anime' ? 'anime' : (media.format === 'NOVEL' ? 'light_novel' : 'comic'),
          releaseYear: extractShelfYear(startDate?.year),
          coverUrl,
          coverFallbackUrl,
          canonicalUrl: `https://anilist.co/${externalId}`,
          isNsfw: media.isAdult === true,
          userScore,
          isHighScore: userScore >= 80,
          inLibrary: false,
          existingPublicId: '',
          orderIndex: order++,
        });
      }
    }
  };

  absorbCollection(animeCol);
  absorbCollection(mangaCol);
  return { items: Array.from(byKey.values()), hasNextAnime, hasNextManga, hasMore: hasNextAnime || hasNextManga };
}

export function filterShelfItems(
  items: readonly ShelfItem[],
  opts: { scoreMode: ShelfScoreMode; tab: ShelfLibraryTab; hideNsfw: boolean },
): ShelfItem[] {
  const safe = opts.hideNsfw ? items.filter((item) => !item.isNsfw) : items.slice();
  const scored = opts.scoreMode === 'high' ? safe.filter((item) => item.isHighScore) : safe;
  const tabbed = scored.filter((item) => (opts.tab === 'unimported' ? !item.inLibrary : Boolean(item.inLibrary)));
  return opts.scoreMode === 'high'
    ? tabbed.slice().sort((a, b) => (b.userScore - a.userScore) || (a.orderIndex - b.orderIndex))
    : tabbed;
}

export function buildShelfMaterializePayload(item: Pick<
  ShelfItem,
  'namespace' | 'externalId' | 'title' | 'altTitles' | 'mediaType' | 'subtype' | 'releaseYear' | 'coverUrl' | 'canonicalUrl' | 'isNsfw'
>) {
  const safeCover = isVerifiedShelfCoverUrl(item.namespace, item.coverUrl) ? item.coverUrl : undefined;
  return {
    namespace: item.namespace,
    externalId: item.externalId,
    title: item.title,
    ...(item.altTitles && Object.keys(item.altTitles).length ? { altTitles: item.altTitles } : {}),
    mediaType: item.mediaType,
    ...(item.subtype ? { subtype: item.subtype } : {}),
    ...(item.releaseYear ? { releaseYear: item.releaseYear } : {}),
    ...(safeCover ? { coverUrl: safeCover } : {}),
    canonicalUrl: item.canonicalUrl,
    isNsfw: Boolean(item.isNsfw),
  };
}
