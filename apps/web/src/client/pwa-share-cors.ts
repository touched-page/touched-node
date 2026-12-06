export function renderPwaShareCorsScript(): string {
  return `
      const detectCorsEnricher = (rawUrl, byok) => {
        const bgm = rawUrl.match(/^https?:\\/\\/(?:bgm\\.tv|bangumi\\.tv|chii\\.in)\\/subject\\/(\\d+)/i);
        if (bgm) {
          const bgmToken = String(byok?.bangumiToken || '').trim();
          return {
            source: 'Bangumi',
            preferDirect: Boolean(bgmToken),
            run: async (sig) => {
              const headers = { Accept: 'application/json' };
              if (bgmToken) headers.Authorization = 'Bearer ' + bgmToken;
              const d = await fetchJsonWithTimeout('https://api.bgm.tv/v0/subjects/' + bgm[1], { headers }, 5000, sig);
              if (!d) return null;
              const typeMap = { 1: 'book', 2: 'anime', 3: 'music', 4: 'game', 6: 'movie' };
              const title = String(d.name_cn || d.name || '').trim(), originalTitle = String(d.name || '').trim();
              const infoHit = Array.isArray(d.infobox) ? d.infobox.find((e) => e && /^(?:作者|导演|监督|开发|原作)$/.test(String(e.key || '').trim())) : null;
              const creatorText = infoHit && typeof infoHit.value === 'string' ? infoHit.value.replace(/\\s+/g, ' ').trim().slice(0, 160) : '';
              return {
                source: 'Bangumi', title, originalTitle: originalTitle && originalTitle !== title ? originalTitle : '',
                coverUrl: String(d.images?.large || d.images?.common || d.images?.medium || '').trim(),
                releaseYear: parseYear(d.date), creatorText, mediaType: typeMap[d.type] || 'anime', isNsfw: Boolean(d.nsfw),
              };
            },
          };
        }
        const vndb = rawUrl.match(/^https?:\\/\\/(?:www\\.)?vndb\\.org\\/(v\\d+)/i);
        if (vndb) {
          return {
            source: 'VNDB',
            run: async (sig) => {
              const data = await fetchJsonWithTimeout('https://api.vndb.org/kana/vn', {
                method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ filters: ['id', '=', vndb[1].toLowerCase()], fields: 'title, alttitle, released, image{url,sexual,violence}, developers.name' }),
              }, 5000, sig);
              const item = Array.isArray(data?.results) ? data.results[0] : null;
              if (!item) return null;
              const title = String(item.title || item.alttitle || '').trim(), originalTitle = String(item.alttitle || '').trim();
              const devs = Array.isArray(item.developers) ? item.developers.map((dev) => dev?.name).filter(Boolean).slice(0, 3).join(', ') : '';
              return {
                source: 'VNDB', title, originalTitle: originalTitle && originalTitle !== title ? originalTitle : '',
                coverUrl: String(item.image?.url || '').trim(), releaseYear: parseYear(item.released), creatorText: devs,
                mediaType: 'game', subtype: 'visual_novel',
                isNsfw: Number(item.image?.sexual ?? 0) >= 1 || Number(item.image?.violence ?? 0) >= 2,
              };
            },
          };
        }
        const anilist = rawUrl.match(/^https?:\\/\\/(?:www\\.)?anilist\\.co\\/(anime|manga)\\/(\\d+)/i);
        if (anilist) {
          const kind = anilist[1].toUpperCase();
          return {
            source: 'AniList',
            run: async (sig) => {
              const payload = await fetchJsonWithTimeout('https://graphql.anilist.co', {
                method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                  query: 'query ($id: Int, $type: MediaType) { Media(id: $id, type: $type) { title { native romaji english } coverImage { extraLarge large } startDate { year } isAdult studios(isMain: true) { nodes { name } } } }',
                  variables: { id: Number(anilist[2]), type: kind },
                }),
              }, 5000, sig);
              const m = payload?.data?.Media;
              if (!m) return null;
              const title = String(m.title?.english || m.title?.romaji || m.title?.native || '').trim();
              const originalTitle = String(m.title?.native || '').trim();
              const studios = Array.isArray(m.studios?.nodes) ? m.studios.nodes.map((n) => n?.name).filter(Boolean).slice(0, 2).join(', ') : '';
              return {
                source: 'AniList', title, originalTitle: originalTitle && originalTitle !== title ? originalTitle : '',
                coverUrl: String(m.coverImage?.extraLarge || m.coverImage?.large || '').trim(),
                releaseYear: Number(m.startDate?.year) || 0, creatorText: studios, mediaType: kind === 'MANGA' ? 'book' : 'anime', isNsfw: Boolean(m.isAdult),
              };
            },
          };
        }
        const neodb = rawUrl.match(/^https?:\\/\\/(?:www\\.)?neodb\\.social\\/((?:book|movie|game|album|podcast|tv\\/season|tv|performance\\/production|performance)\\/[A-Za-z0-9_-]{8,64})(?:[/?#]|$)/i);
        if (neodb) {
          const parts = neodb[1].split('/');
          const uuid = parts.pop();
          const prefix = parts.map((s) => s.toLowerCase()).join('/');
          const extId = prefix + '/' + uuid;
          return {
            source: 'NeoDB',
            run: async (sig) => {
              const d = await fetchJsonWithTimeout('https://neodb.social/api/' + extId, { headers: { Accept: 'application/json' } }, 5000, sig);
              if (!d || typeof d !== 'object') return null;
              const loc = (document.documentElement.getAttribute('data-hl') || 'zh-CN').toLowerCase();
              const wantLang = loc === 'zh-tw' ? 'zh-tw' : loc.startsWith('zh') ? 'zh-cn' : loc;
              const locHit = Array.isArray(d.localized_title)
                ? d.localized_title.find((e) => e && String(e.lang || '').toLowerCase().replace(/_/g, '-') === wantLang && String(e.text || '').trim())
                : null;
              const title = String(locHit?.text || d.display_title || d.title || '').trim();
              const orig = String(d.orig_title || d.title || '').trim();
              const rawCover = String(d.cover_image_url || '').trim();
              const coverUrl = rawCover.startsWith('/') ? ('https://neodb.social' + rawCover) : rawCover;
              const names = [];
              for (const k of ['author', 'director', 'developer', 'artist', 'host', 'hosts']) {
                const v = d[k];
                if (Array.isArray(v)) v.forEach((n) => { if (typeof n === 'string' && n.trim() && !names.includes(n.trim())) names.push(n.trim()); });
                else if (typeof v === 'string' && v.trim() && !names.includes(v.trim())) names.push(v.trim());
                if (names.length >= 3) break;
              }
              const cat = String(d.category || prefix).toLowerCase();
              const isPerf = cat === 'performance' || prefix.startsWith('performance');
              const mediaType = cat === 'book' ? 'book' : cat === 'game' ? 'game' : (cat === 'music' || cat === 'album' || cat === 'podcast') ? 'music' : isPerf ? 'other' : 'movie';
              const subtype = cat === 'movie' ? 'movie' : cat.startsWith('tv') ? 'tv' : (cat === 'music' || cat === 'album') ? 'album' : cat === 'podcast' ? 'podcast' : isPerf ? 'performance' : '';
              return {
                source: 'NeoDB', title, originalTitle: orig && orig.toLowerCase() !== title.toLowerCase() ? orig : '',
                coverUrl, releaseYear: parseYear(d.year || d.pub_year || d.release_date || d.opening_date),
                creatorText: names.slice(0, 3).join(', '), mediaType, subtype, isNsfw: Boolean(d.nsfw || d.is_nsfw),
              };
            },
          };
        }
        const xbox = rawUrl.match(/^https?:\\/\\/(?:www\\.)?xbox\\.com\\/(?:[a-z]{2}(?:-[a-z]{2})?\\/)?games\\/store\\/(?:[^/]+\\/)?([A-Za-z0-9]{12})(?:[/?#]|$)/i)
          || rawUrl.match(/^https?:\\/\\/apps\\.microsoft\\.com\\/(?:store\\/)?detail\\/(?:[^/]+\\/)?([A-Za-z0-9]{12})(?:[/?#]|$)/i);
        if (xbox) {
          const bigId = xbox[1].toUpperCase();
          return {
            source: 'Xbox',
            run: async (sig) => {
              const loc = (document.documentElement.getAttribute('data-hl') || 'zh-CN');
              const lang = loc === 'zh-TW' ? 'zh-TW,zh-CN,en-US' : loc === 'ja' ? 'ja-JP,en-US' : loc === 'ko' ? 'ko-KR,en-US' : loc.startsWith('zh') ? 'zh-CN,en-US' : 'en-US';
              const d = await fetchJsonWithTimeout('https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=' + encodeURIComponent(bigId) + '&market=US&languages=' + encodeURIComponent(lang), { headers: { Accept: 'application/json' } }, 5000, sig);
              const prod = Array.isArray(d?.Products) ? d.Products[0] : null, lp = prod?.LocalizedProperties?.[0];
              const title = String(lp?.ProductTitle || '').trim().replace(/^《([^《》]+)》$/, '$1');
              if (!title) return null;
              const imgs = Array.isArray(lp?.Images) ? lp.Images : [];
              const rawImg = (imgs.find((i) => i?.ImagePurpose === 'Poster') || imgs.find((i) => i?.ImagePurpose === 'BrandedKeyArt') || imgs.find((i) => i?.ImagePurpose === 'BoxArt'))?.Uri || '';
              const coverUrl = rawImg.startsWith('//') ? ('https:' + rawImg) : rawImg;
              const yr = parseYear(prod?.MarketProperties?.[0]?.OriginalReleaseDate);
              return { source: 'Xbox', title, originalTitle: '', coverUrl, releaseYear: yr && yr <= new Date().getUTCFullYear() + 5 ? yr : 0, creatorText: String(lp?.DeveloperName || lp?.PublisherName || '').trim(), mediaType: 'game', subtype: '', isNsfw: false };
            },
          };
        }
        return null;
      };
`;
}
