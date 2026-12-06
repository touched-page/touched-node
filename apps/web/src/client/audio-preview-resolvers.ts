/**
 * Client-side direct audio preview resolvers (iTunes Lookup / Search & Podcast RSS).
 * Runs strictly in the browser (ZERO server-side audio proxying or caching).
 */
export function renderAudioPreviewResolversScript(): string {
  return `    const tpApFetchJson = async (url, signal, timeoutMs) => {
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const onOuterAbort = () => { if (ctrl) try { ctrl.abort(); } catch (e) { console.warn('[touched.page] Audio abort:', e); } };
      if (signal) {
        if (signal.aborted) { const e = new Error('Aborted'); e.name = 'AbortError'; throw e; }
        signal.addEventListener('abort', onOuterAbort, { once: true });
      }
      const timer = setTimeout(() => onOuterAbort(), timeoutMs || 8000);
      try {
        const res = await fetch(url, {
          method: 'GET',
          headers: { accept: 'application/json' },
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return await res.json();
      } finally {
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onOuterAbort);
      }
    };

    const tpApNormalizeMatch = (str) => String(str || '').toLowerCase().replace(/[\\s\\p{P}\\p{S}]+/gu, '');

    const tpApMapItunesTracks = (results) => {
      const out = [];
      const seen = new Set();
      for (const item of Array.isArray(results) ? results : []) {
        if (!item || typeof item !== 'object') continue;
        const previewUrl = tpApSafeHttps(item.previewUrl);
        if (!previewUrl || seen.has(previewUrl)) continue;
        seen.add(previewUrl);
        out.push({
          title: String(item.trackName || item.collectionName || '').trim(),
          artist: String(item.artistName || '').trim(),
          album: String(item.collectionName || '').trim(),
          previewUrl,
          trackNumber: Number(item.trackNumber) || (out.length + 1),
          durationMs: Number(item.trackTimeMillis) || 0,
        });
      }
      return out;
    };

    const tpApScoreTrackMatch = (track, title, primaryTitle, creator) => {
      const tNorm = tpApNormalizeMatch(track.title);
      const albNorm = tpApNormalizeMatch(track.album);
      const artNorm = tpApNormalizeMatch(track.artist);
      const wants = [tpApNormalizeMatch(title), tpApNormalizeMatch(primaryTitle)].filter(Boolean);
      const wantCreator = tpApNormalizeMatch(creator);
      let score = 0;
      for (const w of wants) {
        if (tNorm === w || albNorm === w) score = Math.max(score, 6);
        else if ((tNorm && (tNorm.includes(w) || w.includes(tNorm))) || (albNorm && (albNorm.includes(w) || w.includes(albNorm)))) score = Math.max(score, 4);
      }
      if (wantCreator && artNorm && (artNorm.includes(wantCreator) || wantCreator.includes(artNorm))) score += 3;
      return score;
    };

    const tpApParsePodcastRss = (xml) => {
      if (!xml || typeof xml !== 'string') return null;
      const itemM = /<(?:item|entry)\\b[^>]*>([\\s\\S]*?)<\\/(?:item|entry)>/i.exec(xml);
      const block = itemM ? itemM[1] : xml;
      const decode = (s) => String(s || '').replace(/<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>/g, '$1').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&apos;|&#39;/gi, "'");
      const titleM = /<title\\b[^>]*>([\\s\\S]*?)<\\/title>/i.exec(block);
      const title = titleM ? decode(titleM[1]).replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, 200) : '';
      const re = /<enclosure\\b([^>]*?)\\/?>/gi;
      let m, fallbackUrl = '';
      while ((m = re.exec(block)) !== null) {
        const attrs = m[1];
        const uM = /\\burl\\s*=\\s*(?:"([^"]+)"|'([^']+)')/i.exec(attrs);
        const tM = /\\btype\\s*=\\s*(?:"([^"]+)"|'([^']+)')/i.exec(attrs);
        const safe = tpApSafeHttps(decode((uM && (uM[1] || uM[2])) || ''));
        if (!safe) continue;
        const mime = String((tM && (tM[1] || tM[2])) || '').toLowerCase();
        if (mime.startsWith('audio/') || /\\.(?:mp3|m4a|aac|ogg|opus|wav)(?:$|[?#])/i.test(safe)) return { title, audioUrl: safe };
        if (!fallbackUrl) fallbackUrl = safe;
      }
      return fallbackUrl ? { title, audioUrl: fallbackUrl } : null;
    };

    const tpApFetchText = async (url, signal) => {
      try {
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const onAbort = () => { if (ctrl) try { ctrl.abort(); } catch (e) { console.warn('[touched.page] RSS abort:', e); } };
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
        const timer = setTimeout(onAbort, 6000);
        try {
          const res = await fetch(url, { method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctrl ? ctrl.signal : undefined });
          if (res.ok) return await res.text();
        } finally {
          clearTimeout(timer);
          if (signal) signal.removeEventListener('abort', onAbort);
        }
      } catch (error) {
        if (signal && signal.aborted) throw error;
        console.warn('[touched.page] Direct podcast RSS fetch blocked/failed:', error);
      }
      if (typeof hasLocalFetchBridge === 'function' && hasLocalFetchBridge() && typeof fetchPublicTextViaBridge === 'function') {
        try {
          const br = await fetchPublicTextViaBridge(url, { accept: 'application/rss+xml, application/xml, text/xml, */*', timeoutMs: 7000, signal });
          if (br && br.status >= 200 && br.status < 300 && br.body) return br.body;
        } catch (bridgeErr) {
          if (signal && signal.aborted) throw bridgeErr;
          console.warn('[touched.page] Local bridge podcast RSS fetch failed:', bridgeErr);
        }
      }
      return '';
    };

    const tpApResolvePodcast = async (cfg, signal) => {
      let feedUrl = tpApSafeHttps(cfg.podcastRssUrl || '');
      let fallbackLink = tpApSafeHttps(cfg.podcastFallbackUrl || '');
      if (!feedUrl && cfg.applePodcastId && /^\\d{4,16}$/.test(cfg.applePodcastId)) {
        const data = await tpApFetchJson('https://itunes.apple.com/lookup?id=' + encodeURIComponent(cfg.applePodcastId), signal, 8000);
        const item = Array.isArray(data?.results) ? data.results[0] : null;
        if (item) {
          feedUrl = tpApSafeHttps(item.feedUrl || '');
          fallbackLink = fallbackLink || tpApSafeHttps(item.collectionViewUrl || '');
        }
      }
      if (!feedUrl && cfg.title) {
        const term = [cfg.title, cfg.creator].filter(Boolean).join(' ').slice(0, 120);
        const data = await tpApFetchJson('https://itunes.apple.com/search?term=' + encodeURIComponent(term) + '&media=podcast&entity=podcast&limit=5', signal, 8000);
        const rows = Array.isArray(data?.results) ? data.results : [];
        const want = tpApNormalizeMatch(cfg.title);
        const best = rows.find((r) => r && r.feedUrl && tpApNormalizeMatch(r.collectionName).includes(want)) || rows.find((r) => r && r.feedUrl);
        if (best) {
          feedUrl = tpApSafeHttps(best.feedUrl || '');
          fallbackLink = fallbackLink || tpApSafeHttps(best.collectionViewUrl || '');
        }
      }
      if (!feedUrl) return { tracks: [], corsBlocked: false, fallbackLink };
      const xml = await tpApFetchText(feedUrl, signal);
      if (!xml) return { tracks: [], corsBlocked: true, fallbackLink };
      const parsed = tpApParsePodcastRss(xml);
      if (!parsed) return { tracks: [], corsBlocked: false, fallbackLink };
      return { tracks: [{ title: parsed.title || cfg.title, artist: cfg.creator || '', previewUrl: parsed.audioUrl, trackNumber: 1, durationMs: 0 }], corsBlocked: false, fallbackLink };
    };

    const tpApResolveMusic = async (cfg, signal) => {
      if (cfg.appleMusic && /^\\d{4,16}$/.test(String(cfg.appleMusic.id || ''))) {
        try {
          const data = await tpApFetchJson('https://itunes.apple.com/lookup?id=' + encodeURIComponent(cfg.appleMusic.id) + '&entity=song&limit=20', signal, 8000);
          const tracks = tpApMapItunesTracks(data?.results);
          if (tracks.length > 0) return tracks;
        } catch (error) {
          if (signal && signal.aborted) throw error;
          console.warn('[touched.page] Apple Music lookup fallback to search:', error);
        }
      }
      const queries = [];
      const q1 = [cfg.title, cfg.creator].filter(Boolean).join(' ').trim().slice(0, 120);
      if (q1) queries.push(q1);
      const q2 = (cfg.primaryTitle && cfg.primaryTitle !== cfg.title) ? [cfg.primaryTitle, cfg.creator].filter(Boolean).join(' ').trim().slice(0, 120) : '';
      if (q2 && !queries.includes(q2)) queries.push(q2);
      for (const term of queries) {
        const data = await tpApFetchJson('https://itunes.apple.com/search?term=' + encodeURIComponent(term) + '&media=music&entity=song&limit=5', signal, 8000);
        const mapped = tpApMapItunesTracks(data?.results);
        if (!mapped.length) continue;
        const scored = mapped.map((tr) => ({ tr, score: tpApScoreTrackMatch(tr, cfg.title, cfg.primaryTitle, cfg.creator) })).sort((a, b) => b.score - a.score);
        if (scored[0].score > 0) {
          return scored.filter((x) => x.score > 0).map((x) => x.tr);
        }
      }
      return [];
    };

    const tpApToggleEmbed = (root, provider, btn) => {
      const cfg = tpApReadConfig(root);
      const slot = root && root.querySelector('[data-ap-embed-slot]');
      if (!cfg || !slot) return;
      const curProvider = slot.getAttribute('data-active-provider') || '';
      if (curProvider === provider && !slot.hidden) {
        tpApCloseEmbed(root);
        return;
      }
      tpApPauseAudioOnly();
      tpApCloseEmbed(root);
      let src = '';
      let height = 152;
      let title = '';
      if (provider === 'spotify' && cfg.spotify) {
        const k = String(cfg.spotify.kind || '');
        const idVal = String(cfg.spotify.id || '');
        if (!/^(?:track|album|episode|show)$/.test(k) || !/^[A-Za-z0-9]{10,32}$/.test(idVal)) return;
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        src = 'https://open.spotify.com/embed/' + k + '/' + idVal + '?utm_source=generator' + (isLight ? '' : '&theme=0');
        height = (k === 'album' || k === 'show') ? 352 : 152;
        title = TP_AP_STR.spotifyEmbed;
      } else if (provider === 'netease' && cfg.netease) {
        const k = String(cfg.netease.kind || '');
        const idVal = String(cfg.netease.id || '');
        if (!/^(?:song|album)$/.test(k) || !/^\\d{1,16}$/.test(idVal)) return;
        const typeParam = k === 'album' ? '1' : '2';
        const hParam = k === 'album' ? '90' : '66';
        src = 'https://music.163.com/outchain/player?type=' + typeParam + '&id=' + idVal + '&auto=0&height=' + hParam;
        height = k === 'album' ? 110 : 86;
        title = TP_AP_STR.neteaseEmbed;
      } else {
        return;
      }
      const iframe = document.createElement('iframe');
      iframe.src = src;
      iframe.height = String(height);
      iframe.title = title;
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer';
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups');
      iframe.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
      slot.innerHTML = '';
      slot.appendChild(iframe);
      slot.setAttribute('data-active-provider', provider);
      slot.hidden = false;
      if (btn) {
        btn.classList.add('is-active');
        btn.setAttribute('aria-expanded', 'true');
      }
      tpApSyncCardOpen(root);
    };
`;
}
