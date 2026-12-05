export function renderPwaShareScript(): string {
  return `
    (() => {
      const form = document.querySelector('[data-pwa-share-form]');
      if (!form) return;

      const syncRadioGroup = (gridSel) => {
        const grid = form.querySelector(gridSel);
        if (!grid) return;
        grid.querySelectorAll('.pn-tier-choice').forEach((label) => {
          const input = label.querySelector('input[type="radio"]');
          label.classList.toggle('is-selected', Boolean(input && input.checked));
        });
      };

      form.addEventListener('change', (ev) => {
        if (ev.target?.name === 'rating') syncRadioGroup('[data-pwa-share-tier-grid]');
        if (ev.target?.name === 'visibility') syncRadioGroup('[data-pwa-share-vis-grid]');
      });

      const noteEl = form.querySelector('[data-review-note-input]');
      if (noteEl && typeof syncReviewNoteCounter === 'function') {
        noteEl.addEventListener('input', () => syncReviewNoteCounter(noteEl));
        syncReviewNoteCounter(noteEl);
      }

      if (form.getAttribute('data-already-matched') === 'true') return;
      if (typeof window !== 'undefined' && window.TouchedNative && window.TouchedNative.isNativeShell === true) return;

      const edgeUrl = (form.getAttribute('data-catalog-edge-url') || '').trim();
      const shareUrl = (form.getAttribute('data-share-url') || '').trim();
      const titleInput = form.querySelector('[data-pwa-share-title-input]');
      const sourceInput = form.querySelector('[data-pwa-share-url-input]');
      const mediaSelect = form.querySelector('[data-pwa-share-media-select]');
      const coverInput = form.querySelector('[data-pwa-share-cover-input]');
      const origTitleInput = form.querySelector('[data-pwa-share-orig-title-input]');
      const yearInput = form.querySelector('[data-pwa-share-year-input]');
      const creatorInput = form.querySelector('[data-pwa-share-creator-input]');
      const subtypeInput = form.querySelector('[data-pwa-share-subtype-input]');
      const nsfwCheckbox = form.querySelector('[data-pwa-share-nsfw-input]');
      const previewWrap = form.querySelector('[data-pwa-share-preview]');
      const posterWrap = form.querySelector('[data-pwa-share-preview-poster-wrap]');
      const previewImg = form.querySelector('[data-pwa-share-preview-img]');
      const previewTitle = form.querySelector('[data-pwa-share-preview-title]');
      const previewMeta = form.querySelector('[data-pwa-share-preview-meta]');
      const platformBadge = form.querySelector('[data-pwa-share-platform-badge]');
      const enrichBadge = form.querySelector('[data-pwa-share-enrich-badge]');
      const nsfwBadge = form.querySelector('[data-pwa-share-nsfw-badge]');
      const statusEl = form.querySelector('[data-pwa-share-enrich-status]');

      let userEditedTitle = false, userEditedMedia = false, userEditedNsfw = false, programmaticMediaChange = false;
      let activeAbort = null, extractSeq = 0, debounceTimer = null;

      const isProxyPath = (raw) => {
        const s = String(raw || '').trim();
        if (/^\\/api\\/(?:proxy\\/image|image-proxy)(?:[/?#]|$)/i.test(s)) return true;
        try { return /^\\/api\\/(?:proxy\\/image|image-proxy)(?:\\/|$)/i.test(new URL(s).pathname); }
        catch (err) { console.warn('[touched.page] Share cover path check skipped:', err); return false; }
      };

      const safeDirectHttpsCover = (raw) => {
        const s = String(raw || '').trim();
        if (!s || !/^https:\\/\\//i.test(s) || isProxyPath(s)) return '';
        try {
          const u = new URL(s);
          return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
        } catch (err) { console.warn('[touched.page] Share cover URL invalid:', err); return ''; }
      };

      const isValidHttpShareUrl = (raw) => {
        const s = String(raw || '').trim();
        if (!s || s.length > 2048 || /\\s/.test(s) || !/^https?:\\/\\//i.test(s)) return false;
        try {
          const u = new URL(s);
          return (u.protocol === 'https:' || u.protocol === 'http:') && Boolean(u.hostname);
        } catch (err) { console.warn('[touched.page] Share URL parse skipped:', err); return false; }
      };

      const parseJsonMap = (attr) => {
        const raw = form.getAttribute(attr);
        if (!raw) return {};
        try {
          const parsed = JSON.parse(raw);
          return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (err) { console.warn('[touched.page] Share attr JSON parse fallback:', err); return {}; }
      };

      const syncShareNsfwVisual = (isNsfw) => {
        const mode = (document.documentElement.getAttribute('data-nsfw-mode') || 'blur').trim().toLowerCase();
        const shouldBlur = Boolean(isNsfw) && mode !== 'show';
        if (nsfwBadge) nsfwBadge.hidden = !shouldBlur;
        if (previewImg) {
          previewImg.setAttribute('referrerpolicy', 'no-referrer');
          if (isNsfw) {
            previewImg.setAttribute('data-no-proxy', '1');
            previewImg.setAttribute('data-nsfw-img', '1');
            if (isProxyPath(previewImg.getAttribute('src') || '')) {
              previewImg.removeAttribute('src'); previewImg.hidden = true;
            }
          } else {
            previewImg.removeAttribute('data-no-proxy');
            previewImg.removeAttribute('data-nsfw-img');
          }
        }
        if (!posterWrap) return;
        const veil = posterWrap.querySelector('[data-nsfw-veil]');
        const reblurChip = posterWrap.querySelector('[data-nsfw-reblur-chip]');
        if (shouldBlur) {
          const rev = form.getAttribute('data-nsfw-reveal-label') || 'Reveal NSFW cover';
          const hid = form.getAttribute('data-nsfw-hide-label') || 'Blur NSFW cover';
          posterWrap.classList.add('tp-nsfw-cover', 'is-nsfw-blurred', 'is-nsfw-compact');
          posterWrap.classList.remove('is-nsfw-revealed');
          posterWrap.setAttribute('data-nsfw-cover', '1');
          posterWrap.setAttribute('data-nsfw-revealed', 'false');
          posterWrap.setAttribute('data-nsfw-reveal-label', rev);
          posterWrap.setAttribute('data-nsfw-hide-label', hid);
          posterWrap.setAttribute('role', 'button');
          posterWrap.setAttribute('tabindex', '0');
          posterWrap.setAttribute('aria-pressed', 'false');
          posterWrap.setAttribute('aria-label', rev);
          posterWrap.setAttribute('title', rev);
          if (veil) veil.hidden = false;
          if (reblurChip) reblurChip.hidden = false;
        } else {
          posterWrap.classList.remove('tp-nsfw-cover', 'is-nsfw-blurred', 'is-nsfw-revealed', 'is-nsfw-compact');
          posterWrap.setAttribute('data-nsfw-cover', '0');
          ['data-nsfw-revealed', 'role', 'tabindex', 'aria-pressed', 'aria-label', 'title'].forEach((a) => posterWrap.removeAttribute(a));
          if (veil) veil.hidden = true;
          if (reblurChip) reblurChip.hidden = true;
        }
      };

      titleInput?.addEventListener('input', () => { userEditedTitle = true; });
      mediaSelect?.addEventListener('change', () => { if (!programmaticMediaChange) userEditedMedia = true; });
      nsfwCheckbox?.addEventListener('change', () => {
        userEditedNsfw = true;
        syncShareNsfwVisual(Boolean(nsfwCheckbox.checked));
      });

      const parseYear = (raw) => {
        const m = String(raw || '').match(/\\b(18\\d{2}|19\\d{2}|20\\d{2}|21\\d{2})\\b/);
        return m ? Number(m[1]) : 0;
      };

      const fetchJsonWithTimeout = async (url, init, timeoutMs, outerSignal) => {
        const controller = new AbortController();
        let timedOut = false;
        const onOuterAbort = () => controller.abort();
        if (outerSignal) {
          if (outerSignal.aborted) { const e = new Error('Aborted'); e.name = 'AbortError'; throw e; }
          outerSignal.addEventListener('abort', onOuterAbort, { once: true });
        }
        const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs || 5000);
        try {
          const response = await fetch(url, {
            ...init, signal: controller.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
          });
          return response.ok ? await response.json() : null;
        } catch (err) {
          if (timedOut) { const t = new Error('Timeout'); t.name = 'TimeoutError'; throw t; }
          throw err;
        } finally {
          clearTimeout(timer);
          if (outerSignal) outerSignal.removeEventListener('abort', onOuterAbort);
        }
      };

      const extractViaCatalogEdge = async (targetUrl, outerSignal) => {
        if (!edgeUrl) return null;
        const locale = document.documentElement.getAttribute('data-hl') || 'zh-CN';
        return requestEdgeExtractUrl(edgeUrl, targetUrl, locale, outerSignal, form);
      };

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
              const mediaType = cat === 'book' ? 'book' : cat === 'game' ? 'game' : (cat === 'music' || cat === 'album' || cat === 'podcast') ? 'music' : 'movie';
              const subtype = cat === 'movie' ? 'movie' : cat.startsWith('tv') ? 'tv' : (cat === 'music' || cat === 'album') ? 'album' : cat === 'podcast' ? 'podcast' : '';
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

      const mapEdgeCandidateToShareMeta = (res, targetUrl) => {
        const c = res.candidate || {};
        const title = String(c.title || '').trim();
        const normTitle = title.toLowerCase();
        const altPool = [];
        if (typeof c.originalTitle === 'string' && c.originalTitle.trim()) altPool.push(c.originalTitle.trim());
        if (c.altTitles && typeof c.altTitles === 'object') {
          Object.values(c.altTitles).forEach((arr) => {
            if (Array.isArray(arr)) arr.forEach((v) => { if (typeof v === 'string' && v.trim()) altPool.push(v.trim()); });
          });
        }
        const originalTitle = altPool.find((v) => v.toLowerCase() !== normTitle) || '';
        const m = String(c.mediaType || '').trim().toLowerCase();
        const sub = String(c.subtype || '').trim().toLowerCase();
        const mediaType = m === 'book' ? 'book'
          : m === 'game' ? 'game'
          : (m === 'audio' || m === 'music') ? 'music'
          : (m === 'anime' || sub === 'anime') ? 'anime'
          : (m === 'film' || m === 'screen' || m === 'movie') ? 'movie' : 'other';
        const ns = String(c.namespace || res.source?.namespace || '').trim().toLowerCase();
        const sourceNames = parseJsonMap('data-source-names');
        let host = '';
        try { host = new URL(targetUrl).hostname.replace(/^(?:www|m)\\./i, ''); }
        catch (err) { console.warn('[touched.page] Share edge host parse skipped:', err); }
        const sourceLabel = (ns && sourceNames[ns]) || (ns && typeof TP_CATALOG_SOURCE_META !== 'undefined' && TP_CATALOG_SOURCE_META[ns]?.name) || host || ns;
        return {
          source: sourceLabel, title, originalTitle,
          coverUrl: c.coverUrl || '', creatorText: String(c.creator || '').trim(),
          releaseYear: Number(c.releaseYear) || 0, mediaType, subtype: sub, isNsfw: c.isNsfw === true,
        };
      };

      const applyShareMeta = (meta) => {
        const directCover = safeDirectHttpsCover(meta.coverUrl);
        if (titleInput && !userEditedTitle && meta.title) titleInput.value = meta.title;
        if (mediaSelect && !userEditedMedia && meta.mediaType) {
          programmaticMediaChange = true;
          try {
            mediaSelect.value = meta.mediaType;
            if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(mediaSelect);
          } finally { programmaticMediaChange = false; }
        }
        if (coverInput) coverInput.value = directCover;
        if (origTitleInput && meta.originalTitle) origTitleInput.value = meta.originalTitle;
        if (yearInput && meta.releaseYear > 0) yearInput.value = String(meta.releaseYear);
        if (creatorInput && meta.creatorText) creatorInput.value = meta.creatorText;
        if (subtypeInput && meta.subtype) subtypeInput.value = meta.subtype;
        if (nsfwCheckbox && !userEditedNsfw && meta.isNsfw) nsfwCheckbox.checked = true;
        const effectiveNsfw = Boolean(nsfwCheckbox ? nsfwCheckbox.checked : meta.isNsfw);
        if (previewWrap) {
          const tpl = form.getAttribute('data-enriched-tpl') || '{source}';
          const mediaLabels = parseJsonMap('data-media-labels');
          if (platformBadge) { platformBadge.textContent = meta.source || ''; platformBadge.hidden = !meta.source; }
          if (enrichBadge) { enrichBadge.textContent = tpl.replace('{source}', meta.source || ''); enrichBadge.hidden = !meta.source; }
          if (previewTitle) previewTitle.textContent = meta.title || (titleInput ? titleInput.value : '');
          if (previewMeta) {
            const mediaLbl = meta.mediaType ? (mediaLabels[meta.mediaType] || '') : '';
            previewMeta.textContent = [mediaLbl, meta.creatorText, meta.releaseYear > 0 ? String(meta.releaseYear) : '', meta.originalTitle].filter(Boolean).join(' · ');
          }
          if (previewImg) {
            previewImg.setAttribute('referrerpolicy', 'no-referrer');
            if (directCover) {
              previewImg.src = directCover; previewImg.alt = meta.title || ''; previewImg.hidden = false;
              if (posterWrap) posterWrap.hidden = false;
            } else {
              previewImg.removeAttribute('src'); previewImg.hidden = true;
              if (posterWrap) posterWrap.hidden = true;
            }
          }
          syncShareNsfwVisual(effectiveNsfw);
          previewWrap.hidden = false;
        }
      };

      const runShareExtract = async (targetUrl) => {
        if (typeof window !== 'undefined' && window.TouchedNative && window.TouchedNative.isNativeShell === true) return;
        if (!isValidHttpShareUrl(targetUrl)) return;
        const mySeq = ++extractSeq;
        if (activeAbort) { try { activeAbort.abort(); } catch (err) { console.warn('[touched.page] Share extract abort skipped:', err); } }
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        activeAbort = ctrl;
        if (statusEl) {
          statusEl.textContent = form.getAttribute('data-enriching-label') || '';
          statusEl.classList.add('is-loading'); statusEl.hidden = false;
        }
        let blocked = false;
        try {
          const byok = typeof ensureCatalogByokHydrated === 'function'
            ? await ensureCatalogByokHydrated()
            : (typeof readCatalogByok === 'function' ? readCatalogByok() : { bangumiToken: '' });
          if (mySeq !== extractSeq || (sourceInput && sourceInput.value.trim() !== targetUrl)) return;
          const enricher = detectCorsEnricher(targetUrl, byok);
          if (enricher && enricher.preferDirect) {
            try {
              const directMeta = await enricher.run(ctrl ? ctrl.signal : undefined);
              if (mySeq !== extractSeq || (sourceInput && sourceInput.value.trim() !== targetUrl)) return;
              if (directMeta && (directMeta.title || directMeta.coverUrl)) {
                if (statusEl) { statusEl.classList.remove('is-loading'); statusEl.hidden = true; }
                applyShareMeta(directMeta);
                return;
              }
            } catch (directErr) {
              if (directErr && directErr.name === 'AbortError' && ctrl && ctrl.signal.aborted) return;
              console.warn('[touched.page] Share direct Bangumi enrich failed, falling back to edge:', directErr);
            }
          }
          if (edgeUrl) {
            try {
              const res = await extractViaCatalogEdge(targetUrl, ctrl ? ctrl.signal : undefined);
              if (mySeq !== extractSeq || (sourceInput && sourceInput.value.trim() !== targetUrl)) return;
              if (res && res.ok && res.candidate) {
                const meta = mapEdgeCandidateToShareMeta(res, targetUrl);
                if (meta.title || meta.coverUrl || meta.creatorText || meta.isNsfw) {
                  if (statusEl) { statusEl.classList.remove('is-loading'); statusEl.hidden = true; }
                  applyShareMeta(meta);
                  return;
                }
              } else if (res && res.status === 'challenge_blocked') {
                blocked = true;
              }
            } catch (edgeErr) {
              if (edgeErr && edgeErr.name === 'AbortError' && ctrl && ctrl.signal.aborted) return;
              console.warn('[touched.page] Share edge extract failed, trying CORS enricher:', edgeErr);
            }
          }
          if (enricher && !enricher.preferDirect) {
            const meta = await enricher.run(ctrl ? ctrl.signal : undefined);
            if (mySeq !== extractSeq || (sourceInput && sourceInput.value.trim() !== targetUrl)) return;
            if (meta && (meta.title || meta.coverUrl)) {
              if (statusEl) { statusEl.classList.remove('is-loading'); statusEl.hidden = true; }
              applyShareMeta(meta);
              return;
            }
          }
          if (mySeq !== extractSeq) return;
          if (statusEl) {
            statusEl.classList.remove('is-loading');
            const fbText = blocked ? (form.getAttribute('data-native-fallback-label') || '') : '';
            statusEl.textContent = fbText;
            statusEl.hidden = !fbText;
          }
        } catch (err) {
          if (err && err.name === 'AbortError' && ctrl && ctrl.signal.aborted) return;
          if (mySeq !== extractSeq) return;
          if (statusEl) { statusEl.classList.remove('is-loading'); statusEl.hidden = true; }
          console.debug('[touched.page] Client-side share enrichment unavailable:', err);
        }
      };

      sourceInput?.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        extractSeq += 1;
        if (activeAbort) { try { activeAbort.abort(); } catch (err) { console.warn('[touched.page] Share input abort skipped:', err); } activeAbort = null; }
        for (const input of [coverInput, origTitleInput, yearInput, creatorInput, subtypeInput]) {
          if (input) input.value = '';
        }
        if (previewWrap) previewWrap.hidden = true;
        if (statusEl) { statusEl.classList.remove('is-loading'); statusEl.hidden = true; }
        const val = (sourceInput.value || '').trim();
        if (isValidHttpShareUrl(val)) {
          debounceTimer = setTimeout(() => void runShareExtract(val), 350);
        }
      });

      sourceInput?.addEventListener('paste', (ev) => {
        const clip = (ev.clipboardData && typeof ev.clipboardData.getData === 'function' ? ev.clipboardData.getData('text') : '') || '';
        setTimeout(() => {
          const cur = (sourceInput.value || '').trim();
          const target = isValidHttpShareUrl(cur) ? cur : (isValidHttpShareUrl(clip.trim()) && (!cur || cur === clip.trim()) ? clip.trim() : '');
          if (!target) return;
          if (!cur) sourceInput.value = target;
          clearTimeout(debounceTimer);
          void runShareExtract(target);
        }, 0);
      });

      if (shareUrl) void runShareExtract(shareUrl);
    })();
`;
}
