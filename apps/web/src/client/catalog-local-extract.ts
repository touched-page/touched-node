/**
 * Client-side URL metadata extractor executed via `fetchPublicTextViaBridge`.
 * Parses Podcast RSS/Atom XML, site-specific HTML, JSON-LD, OpenGraph/Twitter
 * meta tags, and detects WAF/challenge pages. Never sets `catalogSig`.
 */
export function renderCatalogLocalExtractScript(): string {
  return `    const TP_LOCAL_ADULT_NS = new Set(['erogamescape', 'fanza', 'getchu', 'dlsite', 'novel18']);
    const TP_LOCAL_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', middot: '·' };
    const decodeLocalEntities = (str) => String(str || '').replace(/&(#x[0-9a-f]+|#\\d+|[a-z]+);/gi, (m, c) => {
      const lo = c.toLowerCase();
      if (lo.startsWith('#x')) { const n = parseInt(lo.slice(2), 16); return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m; }
      if (lo.startsWith('#')) { const n = parseInt(lo.slice(1), 10); return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m; }
      return TP_LOCAL_ENTITIES[lo] || m;
    });
    const stripLocalTags = (html) => decodeLocalEntities(String(html || '').replace(/<(?:script|style|noscript)\\b[^>]*>[\\s\\S]*?<\\/(?:script|style|noscript)>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\\s+/g, ' ').trim();
    const cleanLocalText = (raw, max) => { const s = String(raw || '').replace(/\\s+/g, ' ').trim(); return s ? (s.length > (max || 300) ? s.slice(0, max || 300).trim() : s) : ''; };
    const stripLocalOuterQuotes = (s) => {
      const t = String(s || '').trim();
      for (const [o, c] of [['《', '》'], ['『', '』'], ['〈', '〉'], ['"', '"'], ["'", "'"]]) {
        if (t.length > 2 && t.startsWith(o) && t.endsWith(c) && !t.slice(1, -1).includes(o)) return t.slice(1, -1).trim();
      }
      return t;
    };
    const cleanLocalTitle = (raw, suffixes) => {
      let s = cleanLocalText(raw, 300);
      for (const re of suffixes || []) s = s.replace(re, '').trim();
      return stripLocalOuterQuotes(s);
    };
    const parseLocalTagAttrs = (attrText) => {
      const out = {}, re = /([a-z0-9_:-]+)\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`' + `]+))/gi;
      let m;
      while ((m = re.exec(attrText)) !== null) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
      return out;
    };
    const extractLocalMeta = (html) => {
      const map = new Map(), re = /<meta\\b([^>]*?)>/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const a = parseLocalTagAttrs(m[1]), content = cleanLocalText(decodeLocalEntities(a.content || ''), 2048);
        if (!content) continue;
        for (const k of ['property', 'name', 'itemprop']) { const name = a[k] ? a[k].trim().toLowerCase() : ''; if (name && !map.has(name)) map.set(name, content); }
      }
      return map;
    };
    const extractLocalJsonLd = (html) => {
      const out = [], pushNode = (n) => {
        if (Array.isArray(n)) { n.forEach(pushNode); return; }
        if (n && typeof n === 'object') { out.push(n); if (Array.isArray(n['@graph'])) pushNode(n['@graph']); }
      };
      const re = /<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const a = parseLocalTagAttrs(m[1]);
        if (!a.type || !a.type.toLowerCase().includes('ld+json')) continue;
        const raw = m[2].trim().replace(/^<!--/, '').replace(/-->$/, '').trim();
        if (raw) { try { pushNode(JSON.parse(raw)); } catch (err) { console.warn('[touched.page] Local JSON-LD parse skipped:', err); } }
      }
      return out;
    };
    const pickLocalJsonLd = (objs, types) => {
      if (types && types.length) {
        const want = new Set(types.map((t) => t.toLowerCase()));
        const hit = objs.find((o) => (Array.isArray(o['@type']) ? o['@type'] : [o['@type']]).some((t) => typeof t === 'string' && want.has(t.toLowerCase())));
        if (hit) return hit;
      }
      return objs.find((o) => typeof o.name === 'string' || typeof o.headline === 'string');
    };
    const firstLocalHtmlText = (html, pats) => { for (const re of pats) { const m = re.exec(html); if (m && m[1]) { const s = cleanLocalText(stripLocalTags(m[1]), 300); if (s) return s; } } return ''; };
    const firstLocalHtmlAttr = (html, pats) => { for (const re of pats) { const m = re.exec(html); if (m && m[1]) { const s = decodeLocalEntities(m[1]).trim(); if (s) return s; } } return ''; };
    const extractLocalTitleTag = (html) => { const m = /<title\\b[^>]*>([\\s\\S]*?)<\\/title>/i.exec(html); return m ? stripLocalTags(m[1]) : ''; };
    const normalizeLocalCoverUrl = (raw, baseUrl) => {
      if (!raw || typeof raw !== 'string') return '';
      let s = decodeLocalEntities(raw).trim();
      if (!s || s.length > 2048 || /^(?:data|javascript|vbscript):/i.test(s)) return '';
      if (s.startsWith('//')) s = 'https:' + s;
      try {
        const u = baseUrl ? new URL(s, baseUrl) : new URL(s);
        if (u.protocol === 'http:') u.protocol = 'https:';
        return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
      } catch (err) { console.warn('[touched.page] Local cover URL invalid:', err); return ''; }
    };
    const TP_LOCAL_URL_CREATOR_RE = /(?:^|[\\s(])(?:(?:https?|ftp):\\/\\/|mailto:|javascript:|data:|\\/\\/[a-z0-9.-]+\\.[a-z]{2,}|www\\.[a-z0-9.-]+\\.[a-z]{2,}|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\\.(?:com|org|net|io|co|jp|cn|tv|fm|me|gg|kr|tw|hk|uk|de|fr|ru|es|it|nl|se|no|au|ca|info|biz|xyz|top|site|app|dev|page|social|music|edu|gov|moe|cc|to|ly|be)\\/[^\\s]*)/i;
    const cleanLocalCreator = (val, max) => {
      const s = cleanLocalText(val, max || 200);
      if (!s || s.includes('://') || TP_LOCAL_URL_CREATOR_RE.test(s) || /^(?:safe|unknown|n\\/a|none|null|undefined)$/i.test(s)) return '';
      return s;
    };
    const extractLocalSpotifyArtist = (html, meta) => {
      const musicianDesc = cleanLocalCreator(meta.get('music:musician_description'));
      if (musicianDesc) return musicianDesc;
      const nd = /<script\\b[^>]*id=["']__NEXT_DATA__["'][^>]*>([\\s\\S]*?)<\\/script>/i.exec(html);
      if (nd && nd[1]) {
        try {
          const ent = JSON.parse(nd[1])?.props?.pageProps?.state?.data?.entity;
          if (ent && Array.isArray(ent.artists) && ent.artists.length) {
            const joined = cleanLocalCreator(ent.artists.map((a) => cleanLocalText(a?.name, 120)).filter(Boolean).slice(0, 3).join(', '));
            if (joined) return joined;
          }
          if (ent && ent.type !== 'track' && typeof ent.subtitle === 'string') {
            const sub = cleanLocalCreator(ent.subtitle);
            if (sub) return sub;
          }
        } catch (err) { console.warn('[touched.page] Spotify __NEXT_DATA__ parse skipped:', err); }
      }
      const ogDesc = meta.get('og:description') || meta.get('twitter:description') || '';
      if (ogDesc) {
        const parts = ogDesc.split(/\\s*·\\s*/).map((p) => p.trim()).filter(Boolean);
        if (parts.length >= 2 && /^(?:podcast|播客|ポッドキャスト)$/i.test(parts[0])) {
          const podCreator = cleanLocalCreator(parts[1]);
          if (podCreator) return podCreator;
        }
        const kindIdx = parts.findIndex((p, i) => i > 0 && /^(?:song|album|single|ep|compilation|track)$/i.test(p));
        if (kindIdx > 0) {
          const byDesc = cleanLocalCreator(parts[0]);
          if (byDesc) return byDesc;
        }
        const listenBy = /Listen\\s+to\\s+.+?\\s+by\\s+([^.|·]+?)(?:\\s+on\\s+Spotify|\\.|·|$)/i.exec(ogDesc)?.[1];
        if (listenBy) { const c = cleanLocalCreator(listenBy); if (c) return c; }
      }
      const desc = meta.get('description') || '';
      const afterSpotify = /on\\s+Spotify\\.\\s*(.+)$/i.exec(desc)?.[1];
      if (afterSpotify) {
        const parts = afterSpotify.replace(/\\.$/, '').split(/\\s*·\\s*/).map((p) => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          const cand = /^(?:song|album|single|ep|compilation|podcast)$/i.test(parts[0]) ? parts[1] : (/^(?:song|album|single|ep|compilation|podcast)$/i.test(parts[1]) ? parts[0] : '');
          const c = cleanLocalCreator(cand);
          if (c) return c;
        }
      }
      const titleStr = meta.get('og:title') || extractLocalTitleTag(html);
      const titleArtist = /(?:Song(?:,\\s*Lyrics,?\\s*and\\s*Music\\s*Video)?|song\\s+and\\s+lyrics|Album|Single|EP|Compilation)\\s+by\\s+(.+?)\\s*\\|\\s*Spotify/i.exec(titleStr)?.[1];
      return titleArtist ? cleanLocalCreator(titleArtist) : '';
    };
    const extractLocalLdNames = (val) => Array.from(new Set((Array.isArray(val) ? val : [val]).map((x) => cleanLocalText(typeof x === 'string' ? x : (x && x.name), 120)).filter(Boolean))).slice(0, 3).join(', ');
    const extractLocalLdImage = (val, baseUrl) => {
      for (const x of (Array.isArray(val) ? val : [val])) { const norm = normalizeLocalCoverUrl(typeof x === 'string' ? x : ((x && (x.url || x.contentUrl)) || ''), baseUrl); if (norm) return norm; }
      return '';
    };
    const inferLocalMediaFromLdOrOg = (ld, ogType) => {
      const rawTypes = ld && ld['@type'];
      const types = (Array.isArray(rawTypes) ? rawTypes : [rawTypes]).filter((t) => typeof t === 'string').map((t) => t.toLowerCase());
      if (types.some((t) => t.includes('videogame') || t === 'game')) return { mediaType: 'game' };
      if (types.some((t) => t.includes('movie'))) return { mediaType: 'film', subtype: 'movie' };
      if (types.some((t) => t.includes('tvseries') || t.includes('tvepisode'))) return { mediaType: 'film', subtype: 'tv' };
      if (types.some((t) => t.includes('podcast'))) return { mediaType: 'audio', subtype: 'podcast' };
      if (types.some((t) => t.includes('musicalbum') || t.includes('musicrecording'))) return { mediaType: 'audio', subtype: 'album' };
      if (types.some((t) => t.includes('book') || t.includes('comic'))) return { mediaType: 'book' };
      const og = String(ogType || '').toLowerCase();
      if (og.includes('video') || og.includes('movie')) return { mediaType: 'film', subtype: og.includes('tv') ? 'tv' : 'movie' };
      if (og.includes('music') || og.includes('audio') || og.includes('podcast')) return { mediaType: 'audio' };
      if (og.includes('game')) return { mediaType: 'game' };
      return { mediaType: 'book' };
    };
    const LOCAL_URL_RULES = [
      [['store.steampowered.com'], (_u, _h, p) => { const m = /^\\/(?:agecheck\\/)?app\\/(\\d+)/.exec(p); return m && { namespace: 'steam', externalId: m[1], canonicalUrl: 'https://store.steampowered.com/app/' + m[1] + '/', mediaType: 'game' }; }],
      [['xbox.com', 'www.xbox.com'], (_u, _h, p) => { const m = /^\\/(?:[a-z]{2}(?:-[a-z]{2})?\\/)?games\\/store\\/(?:[^/]+\\/)?([A-Za-z0-9]{12})(?:\\/|$)/i.exec(p); return m && { namespace: 'xbox', externalId: m[1].toUpperCase(), canonicalUrl: 'https://www.xbox.com/games/store/_/' + m[1].toUpperCase(), mediaType: 'game' }; }],
      [['apps.microsoft.com'], (_u, _h, p) => { const m = /^\\/(?:store\\/)?detail\\/(?:[^/]+\\/)?([A-Za-z0-9]{12})(?:\\/|$)/i.exec(p); return m && { namespace: 'xbox', externalId: m[1].toUpperCase(), canonicalUrl: 'https://www.xbox.com/games/store/_/' + m[1].toUpperCase(), mediaType: 'game' }; }],
      [['bgm.tv', 'bangumi.tv', 'chii.in'], (_u, _h, p) => { const m = /^\\/subject\\/(\\d+)/.exec(p); return m && { namespace: 'bangumi', externalId: m[1], canonicalUrl: 'https://bgm.tv/subject/' + m[1] }; }],
      [['vndb.org', 'www.vndb.org'], (_u, _h, p) => { const m = /^\\/(v\\d+)/.exec(p); return m && { namespace: 'vndb', externalId: m[1], canonicalUrl: 'https://vndb.org/' + m[1], mediaType: 'game', subtype: 'visual_novel' }; }],
      [['anilist.co', 'www.anilist.co'], (_u, _h, p) => { const m = /^\\/(anime|manga)\\/(\\d+)/i.exec(p); return m && { namespace: 'anilist', externalId: m[1].toLowerCase() + '/' + m[2], canonicalUrl: 'https://anilist.co/' + m[1].toLowerCase() + '/' + m[2], mediaType: m[1].toLowerCase() === 'anime' ? 'film' : 'book', subtype: m[1].toLowerCase() === 'anime' ? 'anime' : 'comic' }; }],
      [['myanimelist.net', 'www.myanimelist.net'], (_u, _h, p) => { const m = /^\\/(anime|manga)\\/(\\d+)/i.exec(p); return m && { namespace: 'mal', externalId: m[1].toLowerCase() + '/' + m[2], canonicalUrl: 'https://myanimelist.net/' + m[1].toLowerCase() + '/' + m[2], mediaType: m[1].toLowerCase() === 'anime' ? 'film' : 'book', subtype: m[1].toLowerCase() === 'anime' ? 'anime' : 'comic' }; }],
      [['gog.com', 'www.gog.com'], (_u, _h, p) => { const m = /^\\/(?:[a-z]{2}(?:-[a-z]{2})?\\/)?game\\/([a-z0-9_-]+)/i.exec(p); return m && { namespace: 'gog', externalId: m[1], canonicalUrl: 'https://www.gog.com/en/game/' + m[1], mediaType: 'game' }; }],
      [['openlibrary.org', 'www.openlibrary.org'], (_u, _h, p) => { const m = /^\\/(works|books)\\/(OL\\d+[WM])/i.exec(p); return m && { namespace: 'openlibrary', externalId: m[2].toUpperCase(), canonicalUrl: 'https://openlibrary.org/' + m[1].toLowerCase() + '/' + m[2].toUpperCase(), mediaType: 'book' }; }],
      [['ranobedb.org', 'www.ranobedb.org'], (_u, _h, p) => { const m = /^\\/(series|book)\\/(\\d+)/i.exec(p); return m && { namespace: 'ranobedb', externalId: m[2], canonicalUrl: 'https://ranobedb.org/' + m[1].toLowerCase() + '/' + m[2], mediaType: 'book', subtype: 'light_novel' }; }],
      [['ncode.syosetsu.com'], (_u, _h, p) => { const m = /^\\/([a-z0-9]+)/i.exec(p); return m && { namespace: 'syosetsu', externalId: m[1].toLowerCase(), canonicalUrl: 'https://ncode.syosetsu.com/' + m[1].toLowerCase() + '/', mediaType: 'book', subtype: 'web_novel' }; }],
      [['novel18.syosetsu.com'], (_u, _h, p) => { const m = /^\\/([a-z0-9]+)/i.exec(p); return m && { namespace: 'syosetsu', externalId: m[1].toLowerCase(), canonicalUrl: 'https://novel18.syosetsu.com/' + m[1].toLowerCase() + '/', mediaType: 'book', subtype: 'web_novel', isAdult: true }; }],
      [['erogamescape.dyndns.org', 'erogamescape.org'], (u, _h, p) => { const id = /game\\.php$/i.test(p) ? (u.searchParams.get('game') || '') : ''; return /^\\d+$/.test(id) && { namespace: 'erogamescape', externalId: id, canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=' + id, mediaType: 'game', subtype: 'visual_novel', isAdult: true }; }],
      [['koko.kyara.top'], (u, _h, p) => { const id = /^\\/game\\.php$/i.test(p) ? (u.searchParams.get('game') || '') : ''; return /^\\d+$/.test(id) && { namespace: 'erogamescape', externalId: id, canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=' + id, fetchUrl: 'https://koko.kyara.top/game.php?game=' + id, isMirror: true, mediaType: 'game', subtype: 'visual_novel', isAdult: true }; }],
      [['2dfan.com', 'www.2dfan.com'], (_u, _h, p) => { const m = /^\\/subjects\\/(\\d+)/.exec(p); return m && { namespace: '2dfan', externalId: m[1], canonicalUrl: 'https://2dfan.com/subjects/' + m[1], mediaType: 'game', subtype: 'visual_novel' }; }],
      [['dlsite.com', 'www.dlsite.com'], (_u, _h, p) => { const m = /\\/product_id\\/([a-z]{2}\\d+)/i.exec(p); return m && { namespace: 'dlsite', externalId: m[1].toUpperCase(), canonicalUrl: 'https://www.dlsite.com/maniax/work/=/product_id/' + m[1].toUpperCase() + '.html', mediaType: 'game', isAdult: true }; }],
      [['getchu.com', 'www.getchu.com'], (u, _h, p) => { const id = /soft\\.phtml$/i.test(p) ? (u.searchParams.get('id') || '') : ''; return /^\\d+$/.test(id) && { namespace: 'getchu', externalId: id, canonicalUrl: 'https://www.getchu.com/soft.phtml?id=' + id, mediaType: 'game', subtype: 'visual_novel', isAdult: true }; }],
      [['dmm.co.jp', 'www.dmm.co.jp', 'dlsoft.dmm.co.jp', 'fanza.com', 'www.fanza.com'], (_u, h, p) => { const m = /\\/cid=([a-z0-9_]+)/i.exec(p); return m && { namespace: 'fanza', externalId: m[1], canonicalUrl: 'https://' + (h.includes('fanza') ? 'www.fanza.com' : 'www.dmm.co.jp') + '/dc/doujin/-/detail/=/cid=' + m[1] + '/', mediaType: 'game', isAdult: true }; }],
      [['book.qidian.com', 'www.qidian.com', 'qidian.com', 'm.qidian.com', 'read.qidian.com'], (_u, _h, p) => { const m = /^\\/(?:info|book)\\/(\\d+)/.exec(p); return m && { namespace: 'qidian', externalId: m[1], canonicalUrl: 'https://book.qidian.com/info/' + m[1] + '/', fetchUrl: 'https://m.qidian.com/book/' + m[1] + '/', userAgentProfile: 'mobile', mediaType: 'book', subtype: 'web_novel' }; }],
      [['fanqienovel.com', 'www.fanqienovel.com', 'm.fanqienovel.com', 'changdunovel.com'], (_u, _h, p) => { const m = /^\\/page\\/(\\d+)/.exec(p); return m && { namespace: 'fanqie', externalId: m[1], canonicalUrl: 'https://fanqienovel.com/page/' + m[1], mediaType: 'book', subtype: 'web_novel' }; }],
      [['weread.qq.com'], (_u, _h, p) => { const m = /^\\/web\\/bookDetail\\/([a-zA-Z0-9_-]+)/.exec(p); return m && { namespace: 'weread', externalId: m[1], canonicalUrl: 'https://weread.qq.com/web/bookDetail/' + m[1], mediaType: 'book' }; }],
      [['jjwxc.net', 'www.jjwxc.net', 'm.jjwxc.net', 'my.jjwxc.net'], (u, _h, p) => { const id = (/onebook\\.php$/i.test(p) ? u.searchParams.get('novelid') : /^\\/book2\\/(\\d+)/.exec(p)?.[1]) || ''; return /^\\d+$/.test(id) && { namespace: 'jjwxc', externalId: id, canonicalUrl: 'https://www.jjwxc.net/onebook.php?novelid=' + id, mediaType: 'book', subtype: 'web_novel' }; }],
      [['ciweimao.com', 'www.ciweimao.com', 'wap.ciweimao.com', 'mip.ciweimao.com'], (_u, _h, p) => { const m = /^\\/book\\/(\\d+)/.exec(p); return m && { namespace: 'ciweimao', externalId: m[1], canonicalUrl: 'https://www.ciweimao.com/book/' + m[1], mediaType: 'book', subtype: 'web_novel' }; }],
      [['book.sfacg.com', 'sfacg.com', 'm.sfacg.com', 'www.sfacg.com'], (_u, _h, p) => { const m = /^\\/Novel\\/(\\d+)/i.exec(p); return m && { namespace: 'sfacg', externalId: m[1], canonicalUrl: 'https://book.sfacg.com/Novel/' + m[1] + '/', mediaType: 'book', subtype: 'web_novel' }; }],
      [['wenku8.net', 'www.wenku8.net', 'www.wenku8.cc', 'wenku8.cc'], (_u, _h, p) => { const m = /^\\/(?:book|novel\\/\\d+)\\/(\\d+)(?:\\.htm|\\/|$)/i.exec(p); return m && { namespace: 'wenku8', externalId: m[1], canonicalUrl: 'https://www.wenku8.net/book/' + m[1] + '.htm', mediaType: 'book', subtype: 'light_novel' }; }],
      [['books.com.tw', 'www.books.com.tw'], (_u, _h, p) => { const m = /^\\/products\\/([a-zA-Z0-9]+)/.exec(p); return m && { namespace: 'books_tw', externalId: m[1], canonicalUrl: 'https://www.books.com.tw/products/' + m[1], mediaType: 'book' }; }],
      [['readmoo.com', 'www.readmoo.com', 'store.readmoo.com'], (_u, _h, p) => { const m = /^\\/book\\/(\\d+)/.exec(p); return m && { namespace: 'readmoo', externalId: m[1], canonicalUrl: 'https://readmoo.com/book/' + m[1], mediaType: 'book' }; }],
      [['book.douban.com', 'movie.douban.com', 'music.douban.com', 'www.douban.com', 'douban.com', 'm.douban.com'], (_u, h, p) => {
        const gm = /^\\/game\\/(\\d+)(?:\\/|$)/i.exec(p);
        if (gm) return { namespace: 'douban', externalId: gm[1], canonicalUrl: 'https://www.douban.com/game/' + gm[1] + '/', mediaType: 'game' };
        const mob = /^\\/(book|movie|music)\\/subject\\/(\\d+)(?:\\/|$)/i.exec(p);
        if (mob) { const k = mob[1].toLowerCase(); return { namespace: 'douban', externalId: mob[2], canonicalUrl: 'https://' + k + '.douban.com/subject/' + mob[2] + '/', mediaType: k === 'movie' ? 'film' : k === 'music' ? 'audio' : 'book' }; }
        const sub = /^\\/subject\\/(\\d+)(?:\\/|$)/i.exec(p);
        if (!sub) return null;
        const pre = h.startsWith('book.') || h.startsWith('movie.') || h.startsWith('music.') ? h.split('.')[0] : 'www';
        return { namespace: 'douban', externalId: sub[1], canonicalUrl: 'https://' + pre + '.douban.com/subject/' + sub[1] + '/', mediaType: pre === 'movie' ? 'film' : pre === 'music' ? 'audio' : pre === 'book' ? 'book' : '' };
      }],
      [['kakuyomu.jp', 'www.kakuyomu.jp'], (_u, _h, p) => { const m = /^\\/works\\/(\\d+)/.exec(p); return m && { namespace: 'kakuyomu', externalId: m[1], canonicalUrl: 'https://kakuyomu.jp/works/' + m[1], mediaType: 'book', subtype: 'web_novel' }; }],
      [['novelpia.com', 'www.novelpia.com', 'global.novelpia.com'], (_u, _h, p) => { const m = /^\\/novel\\/(\\d+)/.exec(p); return m && { namespace: 'novelpia', externalId: m[1], canonicalUrl: 'https://novelpia.com/novel/' + m[1], mediaType: 'book', subtype: 'web_novel' }; }],
      [['series.naver.com', 'm.series.naver.com'], (u, _h, p) => { const k = /^\\/(novel|comic)\\/detail\\.series$/i.exec(p)?.[1]?.toLowerCase(); const id = k ? (u.searchParams.get('productNo') || '') : ''; return /^\\d+$/.test(id) && { namespace: 'naverseries', externalId: id, canonicalUrl: 'https://series.naver.com/' + k + '/detail.series?productNo=' + id, mediaType: 'book', subtype: k === 'comic' ? 'comic' : 'web_novel' }; }],
      [['novel.munpia.com', 'munpia.com', 'www.munpia.com'], (_u, _h, p) => { const m = /^\\/(\\d+)/.exec(p); return m && { namespace: 'munpia', externalId: m[1], canonicalUrl: 'https://novel.munpia.com/' + m[1], mediaType: 'book', subtype: 'web_novel' }; }],
      [['ridibooks.com', 'www.ridibooks.com'], (_u, _h, p) => { const m = /^\\/books\\/(\\d+)/.exec(p); return m && { namespace: 'ridibooks', externalId: m[1], canonicalUrl: 'https://ridibooks.com/books/' + m[1], mediaType: 'book' }; }],
      [['bookwalker.jp', 'global.bookwalker.jp', 'bookwalker.com.tw', 'www.bookwalker.com.tw'], (_u, h, p) => { const m = /^\\/(de[a-z0-9-]+|(?:series|product)\\/\\d+)/i.exec(p); return m && { namespace: 'bookwalker', externalId: m[1], canonicalUrl: 'https://' + h + '/' + m[1], mediaType: 'book' }; }],
      [['goodreads.com', 'www.goodreads.com'], (_u, _h, p) => { const m = /^\\/book\\/show\\/(\\d+)/.exec(p); return m && { namespace: 'goodreads', externalId: m[1], canonicalUrl: 'https://www.goodreads.com/book/show/' + m[1], mediaType: 'book' }; }],
      [['letterboxd.com', 'www.letterboxd.com'], (_u, _h, p) => { const m = /^\\/film\\/([a-z0-9-]+)/i.exec(p); return m && { namespace: 'letterboxd', externalId: m[1], canonicalUrl: 'https://letterboxd.com/film/' + m[1] + '/', mediaType: 'film', subtype: 'movie' }; }],
      [['imdb.com', 'www.imdb.com', 'm.imdb.com'], (_u, _h, p) => { const m = /^\\/title\\/(tt\\d+)/.exec(p); return m && { namespace: 'imdb', externalId: m[1], canonicalUrl: 'https://www.imdb.com/title/' + m[1] + '/', mediaType: 'film' }; }],
      [['themoviedb.org', 'www.themoviedb.org'], (_u, _h, p) => { const m = /^\\/(movie|tv)\\/(\\d+)/.exec(p); return m && { namespace: 'tmdb', externalId: m[1] + '/' + m[2], canonicalUrl: 'https://www.themoviedb.org/' + m[1] + '/' + m[2], mediaType: 'film', subtype: m[1] }; }],
      [['xiaoyuzhoufm.com', 'www.xiaoyuzhoufm.com'], (_u, _h, p) => { const m = /^\\/(podcast|episode)\\/([a-z0-9]+)/i.exec(p); return m && { namespace: 'xiaoyuzhou', externalId: m[1].toLowerCase() + '/' + m[2], canonicalUrl: 'https://www.xiaoyuzhoufm.com/' + m[1].toLowerCase() + '/' + m[2], mediaType: 'audio', subtype: 'podcast' }; }],
      [['discogs.com', 'www.discogs.com'], (_u, _h, p) => { const m = /^\\/(?:[a-z]{2}\\/)?(release|master)\\/(\\d+)/i.exec(p); return m && { namespace: 'discogs', externalId: m[1].toLowerCase() + '/' + m[2], canonicalUrl: 'https://www.discogs.com/' + m[1].toLowerCase() + '/' + m[2], mediaType: 'audio', subtype: 'album' }; }],
      [['rateyourmusic.com', 'www.rateyourmusic.com'], (_u, _h, p) => { const m = /^\\/release\\/([A-Za-z0-9_-]+\\/[A-Za-z0-9_./%-]*[A-Za-z0-9_%-])/i.exec(p); return m && { namespace: 'rym', externalId: m[1], canonicalUrl: 'https://rateyourmusic.com/release/' + m[1] + '/', mediaType: 'audio', subtype: 'album' }; }],
      [['podcasts.apple.com'], (_u, _h, p) => { const m = /^\\/(?:[a-z]{2}\\/)?podcast\\/(?:[^/]+\\/)?id(\\d+)/i.exec(p); return m && { namespace: 'applepodcasts', externalId: m[1], canonicalUrl: 'https://podcasts.apple.com/podcast/id' + m[1], mediaType: 'audio', subtype: 'podcast' }; }],
      [['music.apple.com', 'itunes.apple.com'], (u, _h, p) => {
        const song = /^\\/(?:[a-z]{2}\\/)?song\\/(?:[^/]+\\/)?(\\d+)/i.exec(p);
        if (song) return { namespace: 'applemusic', externalId: 'song/' + song[1], canonicalUrl: 'https://music.apple.com/song/' + song[1], mediaType: 'audio', subtype: 'single' };
        const album = /^\\/(?:[a-z]{2}\\/)?album\\/(?:[^/]+\\/)?(\\d+)/i.exec(p);
        if (!album) return null;
        const i = u.searchParams.get('i');
        return i && /^\\d+$/.test(i) ? { namespace: 'applemusic', externalId: 'song/' + i, canonicalUrl: 'https://music.apple.com/song/' + i, mediaType: 'audio', subtype: 'single' } : { namespace: 'applemusic', externalId: album[1], canonicalUrl: 'https://music.apple.com/album/' + album[1], mediaType: 'audio', subtype: 'album' };
      }],
      [['open.spotify.com'], (_u, _h, p) => { const m = /^\\/(?:intl-[a-z-]+\\/)?(album|track|show|episode)\\/([a-zA-Z0-9]+)/.exec(p); return m && { namespace: 'spotify', externalId: m[1] + '/' + m[2], canonicalUrl: 'https://open.spotify.com/' + m[1] + '/' + m[2], mediaType: 'audio', subtype: (m[1] === 'show' || m[1] === 'episode') ? 'podcast' : m[1] === 'track' ? 'single' : 'album' }; }],
      [['neodb.social', 'www.neodb.social'], (_u, _h, p) => { const m = /^\\/((?:book|movie|game|album|podcast|tv\\/season|tv|performance\\/production|performance)\\/[A-Za-z0-9_-]{8,64})(?:\\/|$)/i.exec(p); if (!m) return null; const pre = m[1].split('/')[0].toLowerCase(); const mediaType = pre === 'book' ? 'book' : pre === 'game' ? 'game' : (pre === 'album' || pre === 'podcast') ? 'audio' : pre === 'performance' ? 'other' : 'film'; const subtype = pre === 'movie' ? 'movie' : pre === 'tv' ? 'tv' : pre === 'album' ? 'album' : pre === 'podcast' ? 'podcast' : pre === 'performance' ? 'performance' : ''; return { namespace: 'neodb', externalId: m[1], canonicalUrl: 'https://neodb.social/' + m[1], mediaType, ...(subtype ? { subtype } : {}) }; }],
    ];
    const classifyLocalBridgeUrl = (rawUrl) => {
      const u = new URL(rawUrl), host = u.hostname.toLowerCase().replace(/\\.+$/, ''), path = u.pathname || '/';
      for (const [hosts, fn] of LOCAL_URL_RULES) { if (hosts.includes(host)) { const hit = fn(u, host, path); if (hit) return { verified: true, ...hit }; } }
      const wiki = /^([a-z-]+)\\.wikipedia\\.org$/.exec(host);
      if (wiki) { const slug = /^\\/wiki\\/([^?#]+)/.exec(path)?.[1]; if (slug) return { namespace: 'wikipedia', externalId: (wiki[1] + ':' + slug).slice(0, 180), canonicalUrl: 'https://' + wiki[1] + '.wikipedia.org/wiki/' + slug, verified: true }; }
      const bc = /^([a-z0-9-]+)\\.bandcamp\\.com$/.exec(host);
      if (bc) { const bm = /^\\/(album|track)\\/([a-z0-9-]+)/i.exec(path); if (bm) return { namespace: 'bandcamp', externalId: bc[1] + '/' + bm[1] + '/' + bm[2], canonicalUrl: 'https://' + bc[1] + '.bandcamp.com/' + bm[1] + '/' + bm[2], mediaType: 'audio', subtype: bm[1], verified: true }; }
      return { namespace: 'web', externalId: (host + path).slice(0, 200), canonicalUrl: u.origin + u.pathname + u.search, verified: false };
    };
    const LOCAL_CHALLENGE_TITLE_RE = /^(?:just a moment\\.{0,3}|attention required(?:\\s*!.*)?|checking your browser.*|access denied|403 forbidden|verify you are human|are you a human\\??|robot check|ddos-guard|security check|请完成安全验证|人机验证|禁止访问|访问受限|请求被拦截)$/i;
    const LOCAL_CHALLENGE_BODY_RE = /challenges\\.cloudflare\\.com\\/turnstile|_cf_chl_opt|cf-challenge|cf-browser-verification|attention required!\\s*\\|\\s*cloudflare|sec\\.douban\\.com|请完成安全验证|人机验证|禁止访问|verify you are human|validateCaptcha/i;
    const detectLocalChallengeBlock = (status, html, extractedTitle) => {
      if (status === 202 && html.trim().length < 4096) return 'http_202_challenge';
      if (status === 403 || status === 412 || status === 429 || status === 503) return 'upstream_http_' + status;
      const t = cleanLocalText(extractedTitle || extractLocalTitleTag(html), 200);
      if (t && (LOCAL_CHALLENGE_TITLE_RE.test(t) || /just a moment|attention required|verify you are human/i.test(t))) return 'blocked_title';
      return LOCAL_CHALLENGE_BODY_RE.test(html.slice(0, 65536)) ? 'challenge_marker' : '';
    };
    const parseLocalPodcastRss = (xml, feedUrl) => {
      if (!/<(?:rss|feed)\\b/i.test(xml)) return null;
      const idx = xml.search(/<(?:item|entry)\\b/i), head = idx > 0 ? xml.slice(0, idx) : xml.slice(0, 65536);
      const tag = (pat) => {
        const m = new RegExp('<(?:' + pat + ')\\\\b[^>]*>([\\\\s\\\\S]*?)<\\\\/(?:' + pat + ')>', 'i').exec(head);
        return m ? cleanLocalText(decodeLocalEntities(m[1].replace(/<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>/g, '$1').replace(/<[^>]+>/g, ' ')), 300) : '';
      };
      const title = tag('title');
      if (!title) return null;
      const creator = cleanLocalCreator(tag('itunes:author') || tag('googleplay:author') || tag('author'));
      const itunesImg = /<itunes:image\\b([^>]*)>/i.exec(head), imgTag = /<image\\b[^>]*>([\\s\\S]*?)<\\/image>/i.exec(head)?.[1] || '';
      const coverUrl = normalizeLocalCoverUrl((itunesImg && parseLocalTagAttrs(itunesImg[1]).href) || (/<url\\b[^>]*>([\\s\\S]*?)<\\/url>/i.exec(imgTag)?.[1] || ''), feedUrl);
      const explicit = tag('itunes:explicit').toLowerCase();
      return {
        namespace: 'podcast_rss', externalId: feedUrl.replace(/^https?:\\/\\//i, '').slice(0, 200) || 'podcast-feed',
        canonicalUrl: feedUrl, title, mediaType: 'audio', subtype: 'podcast',
        ...(creator ? { creator } : {}), ...(extractClientYear(tag('pubDate') || tag('lastBuildDate') || tag('updated')) ? { releaseYear: extractClientYear(tag('pubDate') || tag('lastBuildDate') || tag('updated')) } : {}),
        ...(coverUrl ? { coverUrl } : {}), isNsfw: explicit === 'yes' || explicit === 'true' || explicit === 'explicit', sourceVerified: false,
      };
    };
    const LOCAL_SUFFIX_CLEANUPS = {
      douban: [/\\s*\\(豆瓣\\)\\s*$/], qidian: [/_起点中文网.*$/, /-起点中文网.*$/, /_小说.*$/], weread: [/[-_]\\s*微信读书.*$/],
      jjwxc: [/_晋江文学城.*$/, /_【.*?】.*$/], fanqie: [/完整版在线免费阅读.*$/, /_番茄小说.*$/, /-番茄小说.*$/],
      novelpia: [/^노벨피아\\s*-\\s*웹소설로 꿈꾸는 세상!\\s*-\\s*/, /\\s*-\\s*노벨피아.*$/],
      erogamescape: [/\\s*(?:-\\s*)?ErogameScape.*$/i, /\\s*-\\s*エロゲー批評空間.*$/], '2dfan': [/\\s*-\\s*2DFan.*$/i, /\\s*\\|\\s*2DFan.*$/i],
      dlsite: [/\\s*\\[\\s*[^\\]]+\\s*\\]\\s*\\|\\s*DLsite.*$/i, /\\s*\\|\\s*DLsite.*$/i], fanza: [/\\s*-\\s*FANZA.*$/i, /\\s*-\\s*DMM.*$/i],
      getchu: [/\\s*-\\s*Getchu\\.com.*$/i, /\\s*（[^）]*Getchu[^）]*）.*$/i], xiaoyuzhou: [/\\s*[-|｜]\\s*小宇宙.*$/],
      steam: [/\\s+on Steam\\s*$/i, /^Steam 上的\\s*/], imdb: [/\\s*\\([^)]*\\)\\s*-\\s*IMDb.*$/i, /\\s*-\\s*IMDb.*$/i],
      letterboxd: [/\\s*\\(\\d{4}\\)\\s*•\\s*Letterboxd.*$/i, /\\s*•\\s*Letterboxd.*$/i, /\\s*-\\s*Letterboxd.*$/i],
      spotify: [/\\s*[-–—]\\s*(?:Song(?:,\\s*Lyrics,?\\s*and\\s*Music\\s*Video)?|song\\s+and\\s+lyrics|Album|Single|EP|Compilation|Podcast|Episode)\\s+by\\s+.+$/i, /\\s*\\|\\s*(?:Listen\\s+to\\s+the\\s+Podcast\\s+on\\s+)?Spotify\\s*$/i],
    };
    const parseLocalHtmlCandidate = (source, html, baseUrl) => {
      const meta = extractLocalMeta(html), ldObjs = extractLocalJsonLd(html);
      const ld = pickLocalJsonLd(ldObjs, ['Book', 'Movie', 'TVSeries', 'VideoGame', 'Game', 'MusicAlbum', 'MusicRecording', 'PodcastSeries', 'PodcastEpisode', 'Product', 'Article', 'CreativeWork']);
      const ns = source.namespace, suffixes = LOCAL_SUFFIX_CLEANUPS[ns] || [];
      let title = '', creator = '', releaseYear, coverUrl = '', isNsfw = Boolean(source.isAdult || TP_LOCAL_ADULT_NS.has(ns)), mediaType = source.mediaType || '', subtype = source.subtype || '';
      if (ns === 'erogamescape') {
        if (source.isMirror && !/ErogameScape/i.test(extractLocalTitleTag(html))) return null;
        title = cleanLocalTitle(firstLocalHtmlText(html, [/<(?:div|h1|h2)\\b[^>]*id=["']game_title["'][^>]*>([\\s\\S]*?)<\\/(?:div|h1|h2)>/i, /<(?:div|h1)\\b[^>]*id=["']soft-title["'][^>]*>([\\s\\S]*?)<\\/(?:div|h1)>/i, /<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i]) || meta.get('og:title') || extractLocalTitleTag(html), suffixes);
        if (!title || /^erogamescape(?:\\s*[-－–—]\\s*エロゲー批評空間)?$/i.test(title)) return null;
        creator = cleanLocalCreator(firstLocalHtmlText(html, [/<tr\\b[^>]*id=["']brand["'][^>]*>[\\s\\S]*?<a\\b[^>]*>([\\s\\S]*?)<\\/a>/i, /<tr\\b[^>]*id=["']brand["'][^>]*>[\\s\\S]*?<td[^>]*>([\\s\\S]*?)<\\/td>/i]));
        releaseYear = extractClientYear(firstLocalHtmlText(html, [/<tr\\b[^>]*id=["']sellday["'][^>]*>([\\s\\S]*?)<\\/tr>/i]));
        coverUrl = normalizeLocalCoverUrl(firstLocalHtmlAttr(html, [/<div\\b[^>]*id=["'](?:main_|soft_)?image["'][^>]*>[\\s\\S]*?<img\\b[^>]*src=["']([^"']+)["']/i, /<img\\b[^>]*src=["']([^"']*(?:dmm\\.co\\.jp|getchu\\.com|dlsite\\.jp|dlsite\\.com|erogamescape)[^"']+)["']/i]) || meta.get('og:image'), baseUrl);
        isNsfw = true;
      } else if (ns === '2dfan') {
        title = cleanLocalTitle(firstLocalHtmlText(html, [/<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i]) || meta.get('og:title') || extractLocalTitleTag(html), suffixes);
        creator = cleanLocalCreator(firstLocalHtmlText(html, [/(?:品牌|制作商|开发商)[:：]?\\s*(?:<\\/[^>]+>\\s*)*(?:<a[^>]*>)?([^<\\n\\r]+)/i]));
        releaseYear = extractClientYear(firstLocalHtmlText(html, [/(?:发售日期|发行日期)[:：]?\\s*([^<\\n\\r]+)/i]));
        coverUrl = normalizeLocalCoverUrl(firstLocalHtmlAttr(html, [/<div\\b[^>]*class=["'][^"']*subject-cover[^"']*["'][^>]*>[\\s\\S]*?<img\\b[^>]*src=["']([^"']+)["']/i]) || meta.get('og:image'), baseUrl);
        isNsfw = !/(?:全年龄|一般向)/u.test(html.slice(0, 65536));
      } else if (ns === 'getchu') {
        const h1m = /<h1\\b[^>]*id=["']soft-title["'][^>]*>([\\s\\S]*?)<\\/h1>/i.exec(html);
        title = cleanLocalTitle(h1m ? stripLocalTags(h1m[1].replace(/<span\\b[\\s\\S]*?<\\/span>/gi, '')) : (meta.get('og:title') || extractLocalTitleTag(html)), suffixes);
        creator = cleanLocalCreator(firstLocalHtmlText(html, [/<a\\b[^>]*id=["']brandsite["'][^>]*>([\\s\\S]*?)<\\/a>/i]));
        releaseYear = extractClientYear(firstLocalHtmlText(html, [/(?:発売日|发售日)[:：]?\\s*(?:<[^>]*>)*([^<\\n\\r]+)/i]));
        coverUrl = normalizeLocalCoverUrl(meta.get('og:image') || firstLocalHtmlAttr(html, [/<img\\b[^>]*src=["']([^"']*package[^"']+\\.(?:jpg|jpeg|png|webp))["']/i]) || ('https://www.getchu.com/brandnew/' + source.externalId + '/c' + source.externalId + 'package.jpg'), baseUrl);
        isNsfw = true;
      } else if (ns === 'xiaoyuzhou') {
        const nm = /<script\\b[^>]*id=["']__NEXT_DATA__["'][^>]*>([\\s\\S]*?)<\\/script>/i.exec(html);
        if (nm && nm[1]) {
          try {
            const pp = JSON.parse(nm[1])?.props?.pageProps || {}, pod = pp.podcast || pp.episode?.podcast || {}, ep = pp.episode || {};
            title = cleanLocalText(ep.title || pod.title, 300); creator = cleanLocalCreator(pod.author || ep.author);
            coverUrl = normalizeLocalCoverUrl((ep.image || pod.image)?.picUrl || pod.image, baseUrl);
            releaseYear = extractClientYear(ep.pubDate || pod.latestEpisodePubDate);
          } catch (err) { console.warn('[touched.page] Xiaoyuzhou __NEXT_DATA__ parse skipped:', err); }
        }
      }
      if (!title) {
        if (ns === 'jjwxc') {
          const raw = firstLocalHtmlText(html, [/<span\\b[^>]*itemprop=["']name["'][^>]*>([\\s\\S]*?)<\\/span>/i, /<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i]) || extractLocalTitleTag(html);
          title = cleanLocalTitle(/《([^》]+)》/.exec(raw)?.[1] || raw, suffixes);
          creator = creator || cleanLocalCreator(firstLocalHtmlText(html, [/<span\\b[^>]*itemprop=["']author["'][^>]*>([\\s\\S]*?)<\\/span>/i, /作者[:：]\\s*([^<\\n\\r&]+)/i]));
          coverUrl = coverUrl || normalizeLocalCoverUrl(firstLocalHtmlAttr(html, [/<img\\b[^>]*class=["'][^"']*noveldefaultimage[^"']*["'][^>]*src=["']([^"']+)["']/i]), baseUrl);
        } else if (ns === 'novelpia') {
          title = cleanLocalTitle(firstLocalHtmlText(html, [/<div\\b[^>]*class=["'][^"']*epnew-novel-title[^"']*["'][^>]*>([\\s\\S]*?)<\\/div>/i, /<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i]) || meta.get('og:title') || extractLocalTitleTag(html), suffixes);
          creator = creator || cleanLocalCreator(firstLocalHtmlText(html, [/<a\\b[^>]*class=["'][^"']*writer-name[^"']*["'][^>]*>([\\s\\S]*?)<\\/a>/i]));
          isNsfw = isNsfw || /class=["'][^"']*(?:b_19|icon_19|adult_badge|badge-19)[^"']*["']/i.test(html.slice(0, 40000));
        } else {
          const raw = meta.get('og:novel:book_name') || firstLocalHtmlText(html, [/<span\\b[^>]*property=["']v:itemreviewed["'][^>]*>([\\s\\S]*?)<\\/span>/i, /<h1\\b[^>]*id=["']bookName["'][^>]*>([\\s\\S]*?)<\\/h1>/i, /<div\\b[^>]*class=["'][^"']*bookInfo_right_header_title_text[^"']*["'][^>]*>([\\s\\S]*?)<\\/div>/i])
            || cleanLocalText(ld && (ld.name || ld.headline), 300) || meta.get('og:title') || meta.get('twitter:title') || firstLocalHtmlText(html, [/<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i]) || extractLocalTitleTag(html);
          title = cleanLocalTitle(raw, suffixes);
          if (ns === 'spotify' && /\\|\\s*Spotify\\s*$/i.test(raw) && /^Listen\\s+to\\s+/i.test(title)) {
            title = title.replace(/^Listen\\s+to\\s+/i, '').trim();
          }
        }
      }
      if (!title) return null;
      if (!creator) {
        if (ns === 'spotify') {
          creator = extractLocalSpotifyArtist(html, meta);
        } else {
          creator = cleanLocalCreator(ld && extractLocalLdNames(ld.author || ld.director || ld.byArtist || ld.creator || ld.brand))
            || cleanLocalCreator(meta.get('og:novel:author') || meta.get('book:author') || meta.get('music:musician_description') || meta.get('music:musician') || meta.get('author'))
            || cleanLocalCreator(firstLocalHtmlText(html, [/<[^>]+itemprop=["']author["'][^>]*>([\\s\\S]*?)<\\/[^>]+>/i, /<a\\b[^>]*class=["'][^"']*(?:writer|author-name|bookInfo_author_link|maker_name)[^"']*["'][^>]*>([\\s\\S]*?)<\\/a>/i, /(?:作者|著|著者|导演|开发|制作|ブランド|サークル|メーカー)[:：]?\\s*(?:<[^>]*>)*([^"'<>\\n\\r]{1,80})/i]));
        }
      }
      if (!releaseYear) {
        releaseYear = extractClientYear((ld && (ld.datePublished || ld.releaseDate || ld.startDate)) || meta.get('music:release_date') || meta.get('book:release_date') || meta.get('video:release_date') || meta.get('og:novel:update_time') || (ns === 'spotify' ? (meta.get('og:description') || meta.get('description')) : '') || firstLocalHtmlText(html, [/(?:出版年|出版日期|上映日期|发行时间|発売日|发售日期)[:：]?\\s*([^<\\n\\r]{4,40})/i]));
      }
      if (!coverUrl) {
        coverUrl = (ld && extractLocalLdImage(ld.image, baseUrl)) || normalizeLocalCoverUrl(meta.get('og:novel:image') || meta.get('og:image') || meta.get('twitter:image') || firstLocalHtmlAttr(html, [/<div\\b[^>]*id=["']mainpic["'][^>]*>[\\s\\S]*?<img\\b[^>]*src=["']([^"']+)["']/i, /<img\\b[^>]*class=["'][^"']*wr_bookCover_img[^"']*["'][^>]*src=["']([^"']+)["']/i]), baseUrl);
      }
      if (ns === 'douban' && coverUrl) coverUrl = coverUrl.replace(/\\/view\\/subject\\/s\\/public\\//i, '/view/subject/l/public/').replace(/\\/spic\\//i, '/lpic/');
      if (!mediaType) { const inferred = inferLocalMediaFromLdOrOg(ld, meta.get('og:type') || ''); mediaType = inferred.mediaType; if (!subtype && inferred.subtype) subtype = inferred.subtype; }
      if (ns === 'steam' && !coverUrl) coverUrl = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' + encodeURIComponent(source.externalId) + '/library_600x900.jpg';
      if (TP_LOCAL_ADULT_NS.has(ns)) isNsfw = true;
      return {
        namespace: ns, externalId: source.externalId, canonicalUrl: source.canonicalUrl, title,
        mediaType: mediaType || 'book', ...(subtype ? { subtype } : {}), ...(creator ? { creator } : {}),
        ...(releaseYear ? { releaseYear } : {}), ...(coverUrl ? { coverUrl } : {}), isNsfw,
        ...(source.verified === false ? { sourceVerified: false } : {}),
      };
    };
    const clientExtractUrlViaLocalBridge = async (rawUrl, _locale, outerSignal) => {
      if (typeof hasLocalFetchBridge !== 'function' || !hasLocalFetchBridge() || typeof fetchPublicTextViaBridge !== 'function') return null;
      const initial = classifyLocalBridgeUrl(rawUrl);
      const fetchTarget = (initial.fetchUrl || (initial.verified ? initial.canonicalUrl : rawUrl)).replace(/^http:\\/\\//i, 'https://');
      const res = await fetchPublicTextViaBridge(fetchTarget, {
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', timeoutMs: 8500, signal: outerSignal,
        ...(initial.userAgentProfile ? { userAgentProfile: initial.userAgentProfile } : {}),
      });
      if (!res) return null;
      let source = initial;
      if (initial.namespace !== 'qidian' && !initial.isMirror && res.finalUrl && res.finalUrl !== fetchTarget) {
        const redir = classifyLocalBridgeUrl(res.finalUrl);
        if (redir.verified || !initial.verified) source = redir;
      }
      const srcOut = { namespace: source.namespace, externalId: source.externalId, url: source.canonicalUrl, verified: Boolean(source.verified) };
      if (res.status === 404 || res.status === 410) return { ok: false, status: 'not_found', source: srcOut, reason: 'upstream_' + res.status };
      const blockReason = detectLocalChallengeBlock(res.status, res.body, '');
      if (blockReason) return { ok: false, status: 'challenge_blocked', source: srcOut, reason: blockReason };
      if (res.status >= 400) return { ok: false, status: 'error', source: srcOut, reason: 'upstream_http_' + res.status };
      const isRss = /xml|rss|atom/i.test(res.contentType || '') || /^\\s*(?:<\\?xml\\b[^>]*>\\s*)?<(?:rss|feed)\\b/i.test(res.body);
      if (isRss) {
        const rssCand = parseLocalPodcastRss(res.body, source.canonicalUrl || res.finalUrl || fetchTarget);
        return rssCand
          ? { ok: true, status: 'ok', source: { namespace: 'podcast_rss', externalId: rssCand.externalId, url: rssCand.canonicalUrl, verified: false }, candidate: rssCand }
          : { ok: false, status: 'error', reason: 'metadata_not_found' };
      }
      const cand = parseLocalHtmlCandidate(source, res.body, res.finalUrl || fetchTarget);
      if (!cand || !cand.title) return { ok: false, status: 'error', source: srcOut, reason: 'metadata_not_found' };
      const finalBlock = detectLocalChallengeBlock(res.status, res.body, cand.title);
      if (finalBlock) return { ok: false, status: 'challenge_blocked', source: srcOut, reason: finalBlock };
      if (TP_LOCAL_ADULT_NS.has(source.namespace) || source.isAdult) cand.isNsfw = true;
      return { ok: true, status: 'ok', source: srcOut, candidate: cand };
    };
`;
}
