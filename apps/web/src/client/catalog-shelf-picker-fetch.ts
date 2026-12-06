import { SHELF_OVERLAY_BATCH_SIZE, SHELF_PAGE_SIZE } from './catalog-shelf-picker-parsers.js';

export function renderCatalogShelfPickerFetchScript(loginBaseExpr: string): string {
  return `    const fetchShelfJsonWithTimeout = async (url, init, outerSignal) => {
      if (outerSignal && outerSignal.aborted) { const e = new Error('Aborted'); e.name = 'AbortError'; throw e; }
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      let timedOut = false;
      const onOuter = () => { if (ctrl) ctrl.abort(); };
      if (outerSignal && ctrl) outerSignal.addEventListener('abort', onOuter, { once: true });
      const timer = setTimeout(() => { timedOut = true; if (ctrl) ctrl.abort(); }, TP_SHELF_TIMEOUT_MS);
      try {
        const res = await fetch(url, { ...(init || {}), signal: ctrl ? ctrl.signal : undefined });
        const json = await res.json().catch((error) => {
          console.warn('[touched.page] External shelf JSON parse fallback:', error);
          return null;
        });
        return { ok: res.ok, status: res.status, json };
      } catch (error) {
        if (timedOut) { const tErr = new Error('Timeout'); tErr.name = 'TimeoutError'; throw tErr; }
        throw error;
      } finally {
        clearTimeout(timer);
        if (outerSignal && ctrl) outerSignal.removeEventListener('abort', onOuter);
      }
    };

    const fetchBangumiShelfPageClient = async (username, offset, locale, signal) => {
      const byok = typeof ensureCatalogByokHydrated === 'function'
        ? await ensureCatalogByokHydrated()
        : (typeof readCatalogByok === 'function' ? readCatalogByok() : { bangumiToken: '' });
      const headers = { accept: 'application/json' };
      const cleanToken = String(byok && byok.bangumiToken || '').trim();
      if (cleanToken) headers.Authorization = 'Bearer ' + cleanToken;
      const url = 'https://api.bgm.tv/v0/users/' + encodeURIComponent(username)
        + '/collections?limit=${SHELF_PAGE_SIZE}&offset=' + encodeURIComponent(String(offset));
      const { ok, status, json } = await fetchShelfJsonWithTimeout(url, { method: 'GET', headers }, signal);
      if (status === 404 || status === 401 || status === 403) {
        const err = new Error('SHELF_NOT_FOUND'); err.code = 'SHELF_NOT_FOUND'; throw err;
      }
      if (!ok || !json || !Array.isArray(json.data)) throw new Error('Bangumi HTTP ' + status);
      const isZh = String(locale || 'zh-CN').toLowerCase().startsWith('zh');
      const total = Math.max(0, Number(json.total) || 0);
      const items = [];
      let order = tpShelfState.items.length;
      for (const entry of json.data) {
        if (!entry || typeof entry !== 'object' || !entry.subject || typeof entry.subject !== 'object') continue;
        const subject = entry.subject;
        const externalId = String(entry.subject_id != null ? entry.subject_id : (subject.id != null ? subject.id : '')).trim();
        if (!/^\\d+$/.test(externalId)) continue;
        const sourceKey = 'bangumi:' + externalId;
        const mapped = mapBangumiTypeClient(entry.subject_type != null ? entry.subject_type : subject.type);
        if (!mapped) continue;
        const rawName = String(subject.name || '').trim();
        const rawCn = String(subject.name_cn || '').trim();
        const title = isZh ? (rawCn || rawName) : (rawName || rawCn);
        if (!title) continue;
        const altTitles = {};
        if (rawCn) altTitles['zh-CN'] = [rawCn];
        if (rawName && rawName !== rawCn) altTitles.ja = [rawName];
        const rawCover = normalizeClientHttps(subject.images?.large || subject.images?.common || subject.images?.medium || subject.image);
        const coverUrl = isVerifiedShelfCoverClient('bangumi', rawCover) ? rawCover : '';
        const rawFb = normalizeClientHttps(subject.images?.common || subject.images?.medium || subject.images?.small);
        const coverFallbackUrl = rawFb && rawFb !== coverUrl && isVerifiedShelfCoverClient('bangumi', rawFb) ? rawFb : '';
        const rawRate = Math.round(Number(entry.rate) || 0);
        const userScore = rawRate >= 1 && rawRate <= 10 ? rawRate : 0;
        const cachedMat = tpCatalogMaterialized.get(sourceKey);
        items.push({
          source: 'bangumi', namespace: 'bangumi', externalId, sourceKey, title,
          ...(Object.keys(altTitles).length ? { altTitles } : {}),
          mediaType: mapped.mediaType, ...(mapped.subtype ? { subtype: mapped.subtype } : {}),
          releaseYear: extractClientYear(subject.date),
          coverUrl, coverFallbackUrl,
          canonicalUrl: 'https://bgm.tv/subject/' + encodeURIComponent(externalId),
          isNsfw: Boolean(subject.nsfw || entry.nsfw),
          userScore, isHighScore: userScore >= 8,
          inLibrary: Boolean(cachedMat && cachedMat.inLibrary),
          existingPublicId: (cachedMat && cachedMat.existingPublicId) || '',
          orderIndex: order++,
        });
      }
      return {
        items,
        total,
        nextOffset: offset + json.data.length,
        hasMore: json.data.length > 0 && offset + json.data.length < total,
      };
    };

    const fetchAnilistShelfPageClient = async (username, chunk, wantAnime, wantManga, locale, signal) => {
      const fields = 'hasNextChunk lists { entries { id score(format: POINT_100) media { id type format isAdult startDate { year } title { native romaji english } coverImage { extraLarge large medium } } } }';
      const parts = [];
      if (wantAnime) parts.push('anime: MediaListCollection(userName: $u, type: ANIME, perChunk: ${SHELF_PAGE_SIZE}, chunk: $c, sort: [SCORE_DESC, UPDATED_TIME_DESC]) { ' + fields + ' }');
      if (wantManga) parts.push('manga: MediaListCollection(userName: $u, type: MANGA, perChunk: ${SHELF_PAGE_SIZE}, chunk: $c, sort: [SCORE_DESC, UPDATED_TIME_DESC]) { ' + fields + ' }');
      if (!parts.length) return { items: [], hasNextAnime: false, hasNextManga: false, hasMore: false };
      const gql = 'query ($u: String, $c: Int) { ' + parts.join(' ') + ' }';
      const { ok, status, json } = await fetchShelfJsonWithTimeout(
        'https://graphql.anilist.co',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ query: gql, variables: { u: username, c: chunk } }),
        },
        signal,
      );
      const errors = Array.isArray(json && json.errors) ? json.errors : [];
      if (status === 404 || errors.some((e) => Number(e && e.status) === 404 || /not found|private/i.test(String(e && e.message || '')))) {
        const err = new Error('SHELF_NOT_FOUND'); err.code = 'SHELF_NOT_FOUND'; throw err;
      }
      if (!ok || !json || !json.data) throw new Error('AniList HTTP ' + status);
      const loc = String(locale || 'zh-CN').toLowerCase();
      const animeCol = json.data.anime || null;
      const mangaCol = json.data.manga || null;
      const hasNextAnime = Boolean(wantAnime && animeCol && animeCol.hasNextChunk);
      const hasNextManga = Boolean(wantManga && mangaCol && mangaCol.hasNextChunk);
      const byKey = new Map();
      let order = tpShelfState.items.length;

      const absorb = (col) => {
        const lists = Array.isArray(col && col.lists) ? col.lists : [];
        for (const list of lists) {
          const entries = Array.isArray(list && list.entries) ? list.entries : [];
          for (const entry of entries) {
            const media = entry && entry.media;
            if (!media || typeof media !== 'object') continue;
            const kind = media.type === 'ANIME' ? 'anime' : (media.type === 'MANGA' ? 'manga' : '');
            const rawId = media.id != null ? String(media.id).trim() : '';
            if (!kind || !/^\\d+$/.test(rawId)) continue;
            const externalId = kind + '/' + rawId;
            const sourceKey = 'anilist:' + externalId;
            const rawScore = Math.round(Number(entry.score) || 0);
            const userScore = rawScore >= 1 && rawScore <= 100 ? rawScore : 0;
            const prev = byKey.get(sourceKey);
            if (prev) {
              if (userScore > prev.userScore) { prev.userScore = userScore; prev.isHighScore = userScore >= 80; }
              continue;
            }
            const native = String(media.title?.native || '').trim();
            const romaji = String(media.title?.romaji || '').trim();
            const english = String(media.title?.english || '').trim();
            const title = loc === 'ja' ? (native || romaji || english)
              : loc === 'en' ? (english || romaji || native) : (native || english || romaji);
            if (!title) continue;
            const altTitles = {};
            if (native) altTitles.ja = [native];
            if (english) altTitles.en = [english];
            if (romaji && romaji.toLowerCase() !== english.toLowerCase()) {
              altTitles.en = altTitles.en ? [...altTitles.en, romaji] : [romaji];
            }
            const rawCover = normalizeClientHttps(media.coverImage?.extraLarge || media.coverImage?.large || media.coverImage?.medium);
            const coverUrl = isVerifiedShelfCoverClient('anilist', rawCover) ? rawCover : '';
            const rawFb = normalizeClientHttps(media.coverImage?.large || media.coverImage?.medium);
            const coverFallbackUrl = rawFb && rawFb !== coverUrl && isVerifiedShelfCoverClient('anilist', rawFb) ? rawFb : '';
            const cachedMat = tpCatalogMaterialized.get(sourceKey);
            byKey.set(sourceKey, {
              source: 'anilist', namespace: 'anilist', externalId, sourceKey, title,
              ...(Object.keys(altTitles).length ? { altTitles } : {}),
              mediaType: kind === 'anime' ? 'film' : 'book',
              subtype: kind === 'anime' ? 'anime' : (media.format === 'NOVEL' ? 'light_novel' : 'comic'),
              releaseYear: extractClientYear(media.startDate?.year),
              coverUrl, coverFallbackUrl,
              canonicalUrl: 'https://anilist.co/' + externalId,
              isNsfw: media.isAdult === true,
              userScore, isHighScore: userScore >= 80,
              inLibrary: Boolean(cachedMat && cachedMat.inLibrary),
              existingPublicId: (cachedMat && cachedMat.existingPublicId) || '',
              orderIndex: order++,
            });
          }
        }
      };
      absorb(animeCol);
      absorb(mangaCol);
      return { items: Array.from(byKey.values()), hasNextAnime, hasNextManga, hasMore: hasNextAnime || hasNextManga };
    };

    const overlayShelfItemsBatch = async (items, signal) => {
      for (let i = 0; i < items.length; i += ${SHELF_OVERLAY_BATCH_SIZE}) {
        if (signal && signal.aborted) return;
        const slice = items.slice(i, i + ${SHELF_OVERLAY_BATCH_SIZE});
        const keys = slice.map((it) => it.sourceKey);
        const ovRes = await fetch('/works/catalog-overlay', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ keys }),
          signal,
        });
        if (ovRes.status === 401) {
          location.href = ${loginBaseExpr} + encodeURIComponent(location.pathname + location.search);
          return;
        }
        if (!ovRes.ok) continue;
        const ovData = await ovRes.json().catch((error) => {
          console.warn('[touched.page] Shelf overlay JSON parse fallback:', error);
          return null;
        });
        const overlay = ovData && ovData.overlay && typeof ovData.overlay === 'object' ? ovData.overlay : null;
        if (!overlay) continue;
        for (const it of slice) {
          const hit = overlay[it.sourceKey];
          if (!hit) continue;
          if (hit.existingPublicId || hit.existingWorkId) it.existingPublicId = String(hit.existingPublicId || hit.existingWorkId);
          if (hit.inLibrary) it.inLibrary = true;
          if (hit.personalTitle) it.title = String(hit.personalTitle);
          if (hit.personalCoverUrl) { it.coverUrl = String(hit.personalCoverUrl); it.coverFallbackUrl = ''; }
          if (hit.isNsfw) it.isNsfw = true;
        }
      }
    };
`;
}
