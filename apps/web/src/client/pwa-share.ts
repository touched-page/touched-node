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

      const shareUrl = (form.getAttribute('data-share-url') || '').trim();
      if (!shareUrl) return;

      const titleInput = form.querySelector('[data-pwa-share-title-input]');
      const sourceInput = form.querySelector('[data-pwa-share-url-input]');
      const mediaSelect = form.querySelector('[data-pwa-share-media-select]');
      const coverInput = form.querySelector('[data-pwa-share-cover-input]');
      const origTitleInput = form.querySelector('[data-pwa-share-orig-title-input]');
      const yearInput = form.querySelector('[data-pwa-share-year-input]');
      const creatorInput = form.querySelector('[data-pwa-share-creator-input]');
      const previewWrap = form.querySelector('[data-pwa-share-preview]');
      const posterWrap = form.querySelector('[data-pwa-share-preview-poster-wrap]');
      const previewImg = form.querySelector('[data-pwa-share-preview-img]');
      const previewTitle = form.querySelector('[data-pwa-share-preview-title]');
      const previewMeta = form.querySelector('[data-pwa-share-preview-meta]');
      const platformBadge = form.querySelector('[data-pwa-share-platform-badge]');
      const enrichBadge = form.querySelector('[data-pwa-share-enrich-badge]');
      const statusEl = form.querySelector('[data-pwa-share-enrich-status]');

      let userEditedTitle = false;
      let userEditedMedia = false;
      if (titleInput) titleInput.addEventListener('input', () => { userEditedTitle = true; });
      if (mediaSelect) mediaSelect.addEventListener('change', () => { userEditedMedia = true; });
      sourceInput?.addEventListener('input', () => {
        for (const input of [coverInput, origTitleInput, yearInput, creatorInput]) {
          if (input) input.value = '';
        }
        if (previewWrap) previewWrap.hidden = true;
        if (statusEl) statusEl.hidden = true;
      });

      const parseYear = (raw) => {
        const m = String(raw || '').match(/\\b(19\\d{2}|20\\d{2}|21\\d{2})\\b/);
        return m ? Number(m[1]) : 0;
      };

      const fetchJsonWithTimeout = async (url, init) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const response = await fetch(url, {
            ...init,
            signal: controller.signal,
            credentials: 'omit',
            redirect: 'error',
            referrerPolicy: 'no-referrer',
          });
          return response.ok ? await response.json() : null;
        } finally {
          clearTimeout(timer);
        }
      };

      const detectCorsEnricher = (rawUrl) => {
        const bgm = rawUrl.match(/^https?:\\/\\/(?:bgm\\.tv|bangumi\\.tv|chii\\.in)\\/subject\\/(\\d+)/i);
        if (bgm) {
          return {
            source: 'Bangumi',
            run: async () => {
              const d = await fetchJsonWithTimeout('https://api.bgm.tv/v0/subjects/' + bgm[1], {
                headers: { Accept: 'application/json' },
              });
              if (!d) return null;
              const typeMap = { 1: 'book', 2: 'anime', 3: 'music', 4: 'game', 6: 'movie' };
              const title = String(d.name_cn || d.name || '').trim();
              const originalTitle = String(d.name || '').trim();
              const coverUrl = String(d.images?.large || d.images?.common || d.images?.medium || '').trim();
              return {
                source: 'Bangumi',
                title,
                originalTitle: originalTitle && originalTitle !== title ? originalTitle : '',
                coverUrl,
                releaseYear: parseYear(d.date),
                creatorText: '',
                mediaType: typeMap[d.type] || 'anime',
              };
            },
          };
        }

        const vndb = rawUrl.match(/^https?:\\/\\/(?:www\\.)?vndb\\.org\\/(v\\d+)/i);
        if (vndb) {
          return {
            source: 'VNDB',
            run: async () => {
              const data = await fetchJsonWithTimeout('https://api.vndb.org/kana/vn', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                  filters: ['id', '=', vndb[1].toLowerCase()],
                  fields: 'title, alttitle, released, image.url, developers.name',
                }),
              });
              const item = Array.isArray(data?.results) ? data.results[0] : null;
              if (!item) return null;
              const title = String(item.title || item.alttitle || '').trim();
              const originalTitle = String(item.alttitle || '').trim();
              const devs = Array.isArray(item.developers)
                ? item.developers.map((dev) => dev?.name).filter(Boolean).slice(0, 3).join(', ')
                : '';
              return {
                source: 'VNDB',
                title,
                originalTitle: originalTitle && originalTitle !== title ? originalTitle : '',
                coverUrl: String(item.image?.url || '').trim(),
                releaseYear: parseYear(item.released),
                creatorText: devs,
                mediaType: 'game',
              };
            },
          };
        }

        const anilist = rawUrl.match(/^https?:\\/\\/(?:www\\.)?anilist\\.co\\/(anime|manga)\\/(\\d+)/i);
        if (anilist) {
          const kind = anilist[1].toUpperCase();
          return {
            source: 'AniList',
            run: async () => {
              const payload = await fetchJsonWithTimeout('https://graphql.anilist.co', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                  query: 'query ($id: Int, $type: MediaType) { Media(id: $id, type: $type) { title { native romaji english } coverImage { extraLarge large } startDate { year } studios(isMain: true) { nodes { name } } } }',
                  variables: { id: Number(anilist[2]), type: kind },
                }),
              });
              const m = payload?.data?.Media;
              if (!m) return null;
              const title = String(m.title?.english || m.title?.romaji || m.title?.native || '').trim();
              const originalTitle = String(m.title?.native || '').trim();
              const studios = Array.isArray(m.studios?.nodes)
                ? m.studios.nodes.map((n) => n?.name).filter(Boolean).slice(0, 2).join(', ')
                : '';
              return {
                source: 'AniList',
                title,
                originalTitle: originalTitle && originalTitle !== title ? originalTitle : '',
                coverUrl: String(m.coverImage?.extraLarge || m.coverImage?.large || '').trim(),
                releaseYear: Number(m.startDate?.year) || 0,
                creatorText: studios,
                mediaType: kind === 'MANGA' ? 'book' : 'anime',
              };
            },
          };
        }

        return null;
      };

      const enricher = detectCorsEnricher(shareUrl);
      if (!enricher) return;

      if (statusEl) {
        statusEl.textContent = form.getAttribute('data-enriching-label') || '';
        statusEl.hidden = false;
      }

      enricher.run().then((meta) => {
        if (statusEl) statusEl.hidden = true;
        if (sourceInput && sourceInput.value.trim() !== shareUrl) return;
        if (!meta || (!meta.title && !meta.coverUrl)) return;
        const directCover = /^https:\\/\\//i.test(meta.coverUrl) ? meta.coverUrl : '';
        if (titleInput && !userEditedTitle && meta.title) titleInput.value = meta.title;
        if (mediaSelect && !userEditedMedia && meta.mediaType) {
          mediaSelect.value = meta.mediaType;
          if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(mediaSelect);
        }
        if (coverInput && directCover) coverInput.value = directCover;
        if (origTitleInput && meta.originalTitle) origTitleInput.value = meta.originalTitle;
        if (yearInput && meta.releaseYear > 0) yearInput.value = String(meta.releaseYear);
        if (creatorInput && meta.creatorText) creatorInput.value = meta.creatorText;
        if (previewWrap) {
          const tpl = form.getAttribute('data-enriched-tpl') || '{source}';
          if (platformBadge) {
            platformBadge.textContent = meta.source;
            platformBadge.hidden = !meta.source;
          }
          if (enrichBadge) {
            enrichBadge.textContent = tpl.replace('{source}', meta.source);
            enrichBadge.hidden = !meta.source;
          }
          if (previewTitle) previewTitle.textContent = meta.title || (titleInput ? titleInput.value : '');
          if (previewMeta) {
            previewMeta.textContent = [meta.originalTitle, meta.creatorText, meta.releaseYear > 0 ? String(meta.releaseYear) : '']
              .filter(Boolean)
              .join(' · ');
          }
          if (previewImg) {
            if (directCover) {
              previewImg.src = directCover;
              previewImg.hidden = false;
              if (posterWrap) posterWrap.hidden = false;
            } else {
              previewImg.hidden = true;
              if (posterWrap) posterWrap.hidden = true;
            }
          }
          previewWrap.hidden = false;
        }
      }).catch((err) => {
        if (statusEl) statusEl.hidden = true;
        console.debug('[touched.page] Client-side CORS share enrichment unavailable:', err);
      });
    })();
`;
}
