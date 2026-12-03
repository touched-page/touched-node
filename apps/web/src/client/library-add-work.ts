import type { ClientScriptConfig, ClientScriptParts } from './index.js';

export function renderWave2ClientScript(config: ClientScriptConfig): ClientScriptParts {
  const w2 = config.i18nStrings.wave2;
  return {
    setup: `    const getMobMoreMenu = (wrap) => (wrap && (wrap._tpMoreMenu || wrap.querySelector('[data-mob-more-menu]'))) || null;
    const closeMobMoreMenus = (exceptWrap, restoreFocus) => {
      document.querySelectorAll('[data-mob-more-wrap].is-open').forEach((wrap) => {
        if (wrap === exceptWrap) return;
        const trig = wrap.querySelector('[data-mob-more-trigger]');
        const menu = getMobMoreMenu(wrap);
        wrap.classList.remove('is-open');
        if (trig) {
          trig.classList.remove('is-open');
          trig.setAttribute('aria-expanded', 'false');
        }
        if (menu) {
          menu.hidden = true;
          menu.classList.remove('is-portaled');
          menu.style.cssText = '';
          if (menu.parentElement !== wrap) wrap.appendChild(menu);
        }
        if (restoreFocus && trig && typeof trig.focus === 'function') trig.focus();
      });
    };
    const positionMobMoreMenu = (wrap, menu) => {
      if (!wrap || !menu || !document.body) return;
      if (typeof window !== 'undefined' && typeof window.happyDOM !== 'undefined') return;
      const trig = wrap.querySelector('[data-mob-more-trigger]');
      if (!trig) return;
      wrap._tpMoreMenu = menu;
      menu._tpMoreOwnerWrap = wrap;
      if (menu.parentElement !== document.body) document.body.appendChild(menu);
      menu.classList.add('is-portaled');
      const rect = trig.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 700;
      const bottomReserve = vw <= 768 ? 78 : 16;
      const popW = Math.min(244, Math.max(204, vw - 24));
      const left = Math.max(12, Math.min(rect.right - popW, vw - popW - 12));
      const spaceBelow = Math.max(0, vh - rect.bottom - bottomReserve - 8);
      const spaceAbove = Math.max(0, rect.top - 16);
      const openDown = spaceBelow >= 160 || spaceBelow >= spaceAbove;
      const maxH = Math.max(120, Math.min(340, openDown ? spaceBelow : spaceAbove));
      menu.style.position = 'fixed';
      menu.style.left = Math.round(left) + 'px';
      menu.style.right = 'auto';
      menu.style.width = Math.round(popW) + 'px';
      menu.style.minWidth = Math.round(popW) + 'px';
      menu.style.maxWidth = Math.round(vw - 24) + 'px';
      menu.style.maxHeight = Math.round(maxH) + 'px';
      menu.style.zIndex = '420';
      if (openDown) {
        menu.style.top = Math.round(rect.bottom + 6) + 'px';
        menu.style.bottom = 'auto';
      } else {
        menu.style.top = 'auto';
        menu.style.bottom = Math.round(vh - rect.top + 6) + 'px';
      }
    };
`,
    clicks: {
      outside: `      if (!e.target.closest('[data-mob-more-wrap]') && !e.target.closest('[data-mob-more-menu]')) {
        closeMobMoreMenus();
      }
`,
      wave2: `      const mobMoreTrigger = e.target.closest('[data-mob-more-trigger]');
      if (mobMoreTrigger) {
        e.preventDefault();
        const wrap = mobMoreTrigger.closest('[data-mob-more-wrap]');
        const menu = getMobMoreMenu(wrap);
        if (wrap && menu) {
          const willOpen = menu.hidden;
          closeMobMoreMenus(wrap);
          if (typeof closeAllCustomSelects === 'function') closeAllCustomSelects();
          if (willOpen) {
            menu.hidden = false;
            wrap.classList.add('is-open');
            mobMoreTrigger.classList.add('is-open');
            mobMoreTrigger.setAttribute('aria-expanded', 'true');
            positionMobMoreMenu(wrap, menu);
          } else {
            closeMobMoreMenus();
          }
        }
        return;
      }
      const mobMoreAction = e.target.closest('[data-mob-more-menu] [role="menuitem"]');
      if (mobMoreAction) {
        if (!mobMoreAction.hasAttribute('data-copy-discourse-md')) {
          closeMobMoreMenus();
        }
        if (mobMoreAction.hasAttribute('data-library-view-btn')) {
          // Fall through to workbench.clicks.library to swap cleanly to the archive/inbox view.
        }
      }
      const openManageTopicsBtn = e.target.closest('[data-open-manage-topics]');
      if (openManageTopicsBtn) {
        const dlg = document.getElementById('tp-manage-topics-dialog');
        if (dlg) {
          e.preventDefault();
          closeMobMoreMenus();
          const filterPop = document.getElementById('pn-filter-popover');
          if (filterPop && filterPop.classList.contains('is-open')) {
            if (typeof closeDesktopLibFilterPopover === 'function') closeDesktopLibFilterPopover(false);
            else filterPop.classList.remove('is-open');
          }
          openStageDialog(dlg);
          if (typeof dlg.focus === 'function') dlg.focus({ preventScroll: true });
          return;
        }
      }
      const openAddWorkBtn = e.target.closest('[data-open-add-work-dialog], [data-me-onboarding-add-work]');
      if (openAddWorkBtn) {
        const dlg = document.getElementById('pn-add-work-dialog');
        if (dlg) {
          e.preventDefault();
          setAddWorkTab(dlg, 'search');
          resetAddWorkExternalState(dlg, true);
          openStageDialog(dlg);
          dlg.querySelectorAll('[data-review-note-input]').forEach((el) => syncReviewNoteCounter(el));
          const searchIn = dlg.querySelector('[data-add-work-search]');
          if (searchIn) {
            searchIn.value = '';
            loadAddWorkSearchResults(dlg, '');
            setTimeout(() => searchIn.focus(), 30);
          }
          return;
        }
      }
      const addWorkTabBtn = e.target.closest('[data-add-work-tab]');
      if (addWorkTabBtn) {
        e.preventDefault();
        const dlg = addWorkTabBtn.closest('[data-add-work-dialog]');
        const tab = addWorkTabBtn.getAttribute('data-add-work-tab') || 'search';
        if (dlg) setAddWorkTab(dlg, tab);
        return;
      }
      const switchCreateBtn = e.target.closest('[data-add-work-switch-create]');
      if (switchCreateBtn) {
        e.preventDefault();
        const dlg = switchCreateBtn.closest('[data-add-work-dialog]');
        if (dlg) {
          const q = (dlg.querySelector('[data-add-work-search]')?.value || '').trim();
          setAddWorkTab(dlg, 'create');
          const titleIn = dlg.querySelector('[data-add-work-title-input]');
          if (titleIn) {
            if (q && !titleIn.value) titleIn.value = q;
            titleIn.focus();
          }
        }
        return;
      }
      const addWorkCollectBtn = e.target.closest('[data-add-work-collect]');
      if (addWorkCollectBtn) {
        e.preventDefault();
        if (addWorkCollectBtn.getAttribute('data-added') === 'true') return;
        const workId = addWorkCollectBtn.getAttribute('data-add-work-collect') || '';
        const dlg = addWorkCollectBtn.closest('[data-add-work-dialog]');
        const handle = dlg?.getAttribute('data-study-handle') || ${JSON.stringify(config.currentUserHandle || '')};
        if (!workId) return;
        addWorkCollectBtn.disabled = true;
        addWorkCollectBtn.textContent = ${JSON.stringify(w2.adding)};
        fetch('/works/' + encodeURIComponent(workId) + '/mark', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ systemList: 'ready', rating: 'ready' }),
        })
          .then((r) => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            addWorkCollectBtn.setAttribute('data-added', 'true');
            addWorkCollectBtn.textContent = ${JSON.stringify(w2.addedToLib)};
            addWorkCollectBtn.classList.add('is-added');
            if (handle) {
              location.href = '/@' + encodeURIComponent(handle) + '?tab=library&work=' + encodeURIComponent(workId);
            }
          })
          .catch((error) => {
            console.warn('[touched.page] Add-work collect failed:', error);
            addWorkCollectBtn.disabled = false;
            addWorkCollectBtn.textContent = ${JSON.stringify(w2.addToLibBtn)};
          });
        return;
      }
      const mobSearchClearBtn = e.target.closest('[data-mob-lib-search-clear]');
      if (mobSearchClearBtn) {
        e.preventDefault();
        const mobSearch = document.querySelector('[data-mob-lib-search]');
        if (mobSearch) {
          mobSearch.value = '';
          mobSearchClearBtn.hidden = true;
          if (typeof applyMobileStreamFilters === 'function') applyMobileStreamFilters();
          mobSearch.focus();
        }
        return;
      }
      const authTabBtn = e.target.closest('[data-auth-tab]');
      if (authTabBtn) {
        e.preventDefault();
        const mode = authTabBtn.getAttribute('data-auth-tab') || 'signin';
        const shell = authTabBtn.closest('[data-auth-tabs-root]') || document;
        shell.querySelectorAll('[data-auth-tab]').forEach((b) => {
          const active = b.getAttribute('data-auth-tab') === mode;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        shell.querySelectorAll('[data-auth-panel]').forEach((panel) => {
          const active = panel.getAttribute('data-auth-panel') === mode;
          panel.hidden = !active;
          if (active) {
            const firstInput = panel.querySelector('input:not([type="hidden"])');
            if (firstInput) setTimeout(() => firstInput.focus(), 10);
          }
        });
        return;
      }
      const discoverClearBtn = e.target.closest('[data-discover-search-clear], [data-discover-search-reset]');
      if (discoverClearBtn) {
        e.preventDefault();
        const input = document.getElementById('np-discover-search');
        if (input) input.value = '';
        const allFilterBtn = document.querySelector('[data-feed-filter="all"]');
        if (allFilterBtn) {
          document.querySelectorAll('[data-feed-filter]').forEach((b) => {
            const active = b === allFilterBtn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
        }
        applyDiscoverFilters();
        if (input) input.focus();
        return;
      }
      const feedFilterBtnW2 = e.target.closest('[data-feed-filter]');
      if (feedFilterBtnW2) {
        document.querySelectorAll('[data-feed-filter]').forEach((b) => {
          const active = b === feedFilterBtnW2;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        applyDiscoverFilters();
        return;
      }
`,
    },
    submit: `      const addWorkForm = e.target.closest('[data-add-work-create-form]');
      if (addWorkForm) {
        e.preventDefault();
        const errEl = addWorkForm.querySelector('[data-add-work-error]');
        const submitBtn = addWorkForm.querySelector('[data-add-work-submit]');
        const fd = new FormData(addWorkForm);
        const payload = {
          title: String(fd.get('title') || '').trim(),
          mediaType: String(fd.get('mediaType') || 'game').trim(),
          sourceUrl: String(fd.get('sourceUrl') || '').trim(),
          rating: String(fd.get('rating') || 'ready').trim(),
          note: String(fd.get('note') || '').trim(),
        };
        if (!payload.title && !payload.sourceUrl) {
          if (errEl) { errEl.textContent = ${JSON.stringify(w2.titleRequired)}; errEl.hidden = false; }
          return;
        }
        const noteInput = addWorkForm.querySelector('[data-review-note-input]');
        if (noteInput && weightedReviewLength(payload.note) > (Number(noteInput.getAttribute('data-review-note-input')) || 2000)) {
          syncReviewNoteCounter(noteInput);
          if (errEl) { errEl.textContent = noteInput.getAttribute('data-review-note-err') || ${JSON.stringify(w2.addWorkFailed)}; errEl.hidden = false; }
          noteInput.focus();
          return;
        }
        if (errEl) errEl.hidden = true;
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = ${JSON.stringify(w2.adding)}; }
        fetch('/works/create', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify(payload),
        })
          .then(async (r) => {
            const data = await r.json().catch((error) => {
              console.warn('[touched.page] Invalid create-work JSON response:', error);
              return {};
            });
            if (!r.ok || !data.ok) throw new Error(data.error || ${JSON.stringify(w2.addWorkFailed)});
            location.href = data.redirectUrl || location.href;
          })
          .catch((error) => {
            console.warn('[touched.page] Create-work failed:', error);
            if (errEl) {
              errEl.textContent = (error && error.message) || ${JSON.stringify(w2.addWorkFailed)};
              errEl.hidden = false;
            }
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = ${JSON.stringify(w2.createSubmitBtn)}; }
          });
        return;
      }
`,
    after: `    let addWorkSearchTimer = null;
    function setAddWorkTab(dlg, tab) {
      dlg.querySelectorAll('[data-add-work-tab]').forEach((b) => {
        const active = b.getAttribute('data-add-work-tab') === tab;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      dlg.querySelectorAll('[data-add-work-panel]').forEach((p) => {
        p.hidden = p.getAttribute('data-add-work-panel') !== tab;
      });
    }
    function renderAddWorkSearchItems(dlg, items) {
      const box = dlg.querySelector('[data-add-work-results]');
      const scrollArea = dlg.querySelector('[data-add-work-scroll-area]');
      const emptyEl = dlg.querySelector('[data-add-work-empty]');
      const localHead = dlg.querySelector('[data-add-work-local-head]');
      const emptyExtBtn = dlg.querySelector('[data-add-work-empty-external]');
      const q = (dlg.querySelector('[data-add-work-search]')?.value || '').trim();
      const extActive = dlg.getAttribute('data-ext-active') === '1';
      if (!box) return;
      if (!items || items.length === 0) {
        box.innerHTML = '';
        if (scrollArea) scrollArea.setAttribute('data-has-local', '0');
        if (localHead) localHead.hidden = true;
        if (emptyEl) emptyEl.hidden = extActive;
        const extMatchesQ = extActive && dlg.getAttribute('data-ext-query') === q;
        if (emptyExtBtn) emptyExtBtn.hidden = !(Boolean(q) && !extMatchesQ);
        return;
      }
      if (scrollArea) scrollArea.setAttribute('data-has-local', '1');
      if (emptyEl) emptyEl.hidden = true;
      if (localHead) localHead.hidden = !extActive;
      const catLabels = ${JSON.stringify(w2.mediaTypeLabels)};
      box.innerHTML = items.map((w) => {
        const clean = cleanCatalogTitle(w.title || '');
        const isNsfw = Boolean(w.isNsfw);
        const showNsfwTag = isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient();
        const catText = catLabels[w.subtype] || catLabels[w.category] || w.category || '';
        const subParts = [w.creatorText || '', w.releaseYear > 0 ? String(w.releaseYear) : '', catText].filter(Boolean);
        const coverHtml = buildCatalogCoverWrapHtml({ wrapClass: 'tp-add-work-thumb-wrap', imgClass: 'tp-add-work-thumb', coverUrl: w.coverUrl || '', isNsfw, isSquareArtwork: w.category === 'audio', title: clean, subLabel: catText });
        const btnHtml = w.inLibrary
          ? '<span class="tp-add-work-added-tag" data-added="true">' + escapeClientHtml(${JSON.stringify(w2.addedToLib)}) + '</span>'
          : '<button type="button" class="tp-btn-outline tp-btn-sm tp-add-work-pick-btn" data-add-work-collect="' + escapeClientHtml(w.id) + '">' + escapeClientHtml(${JSON.stringify(w2.addToLibBtn)}) + '</button>';
        return '<div class="tp-add-work-row" role="listitem" data-local-work-id="' + escapeClientHtml(w.id) + '">' + coverHtml + '<div class="tp-add-work-meta"><div class="tp-add-work-item-title">' + escapeClientHtml(clean) + (showNsfwTag ? ' <span class="tp-nsfw-tag">NSFW</span>' : '') + '</div>' + (subParts.length ? '<div class="tp-add-work-item-sub">' + escapeClientHtml(subParts.join(' · ')) + '</div>' : '') + '</div>' + btnHtml + '</div>';
      }).join('');
      if (typeof pruneDuplicateExternalRows === 'function') {
        pruneDuplicateExternalRows(
          box,
          dlg.querySelector('[data-add-work-external-results]'),
          dlg.querySelector('[data-add-work-external-status]'),
          dlg.querySelector('[data-add-work-external-chips]'),
        );
      }
    }
    function loadAddWorkSearchResults(dlg, q) {
      const media = dlg.getAttribute('data-add-work-active-media') || 'all';
      fetch('/works/search?format=json&q=' + encodeURIComponent(q || '') + '&media=' + encodeURIComponent(media) + '&limit=12', {
        headers: { accept: 'application/json' },
      })
        .then((r) => (r.ok ? r.json() : { works: [] }))
        .then((data) => renderAddWorkSearchItems(dlg, data.works || []))
        .catch((error) => {
          console.warn('[touched.page] Work search failed:', error);
          renderAddWorkSearchItems(dlg, []);
        });
    }
    function applyDiscoverFilters() {
      const searchIn = document.getElementById('np-discover-search');
      if (!searchIn) return;
      const q = (searchIn.value || '').trim().toLowerCase();
      const clearBtn = document.querySelector('[data-discover-search-clear]');
      if (clearBtn) clearBtn.hidden = !q;
      const trendingSec = document.querySelector('[data-discover-trending-section]');
      if (trendingSec) trendingSec.hidden = Boolean(q);
      const activeFilterBtn = document.querySelector('[data-feed-filter].is-active');
      const kind = activeFilterBtn ? (activeFilterBtn.getAttribute('data-feed-filter') || 'all') : 'all';
      let activeCount = null;
      ['latest', 'following'].forEach((panelName) => {
        const panel = document.querySelector('[data-tab-panel="' + panelName + '"]');
        if (!panel) return;
        const cards = Array.from(panel.querySelectorAll('.tp-discover-stream > article, .np-masonry > article'));
        let visCount = 0;
        cards.forEach((card) => {
          if (card.getAttribute('data-muted-hidden') === '1' || card.getAttribute('data-direct-dedup-hidden') === '1') {
            card.style.display = 'none';
            return;
          }
          const rawKind = card.getAttribute('data-feed-kind') || (card.hasAttribute('data-article-id') ? 'article' : 'review');
          const cardKind = rawKind === 'footprint' ? 'review' : rawKind;
          const normalizedKind = kind === 'footprint' ? 'review' : kind;
          const matchKind = normalizedKind === 'all' || cardKind === normalizedKind;
          const hay = ((card.textContent || '') + ' ' + (card.getAttribute('data-work-aliases') || '')).toLowerCase();
          const qCompact = q.replace(/\s+/g, '');
          const matchQ = !q || hay.includes(q) || (qCompact && hay.replace(/\s+/g, '').includes(qCompact));
          const vis = matchKind && matchQ;
          card.style.display = vis ? '' : 'none';
          if (vis) visCount += 1;
        });
        const visibleDays = new Set(
          cards.filter((c) => c.style.display !== 'none').map((c) => c.getAttribute('data-feed-day') || '').filter(Boolean),
        );
        panel.querySelectorAll('.tp-feed-day-sep').forEach((sep) => {
          const day = sep.getAttribute('data-feed-day') || '';
          sep.style.display = visibleDays.has(day) ? '' : 'none';
        });
        const badge = document.querySelector('[data-discover-tab-count="' + panelName + '"]');
        if (badge) badge.textContent = String(visCount);
        if (panel.style.display !== 'none') activeCount = visCount;
        const emptyBox = panel.querySelector('[data-discover-search-empty]');
        if (emptyBox) emptyBox.hidden = !(cards.length > 0 && visCount === 0 && (Boolean(q) || kind !== 'all'));
      });
      const liveCountEl = document.querySelector('[data-discover-live-count]');
      if (liveCountEl && activeCount !== null) liveCountEl.textContent = String(activeCount);
    }
    document.addEventListener('input', (e) => {
      if (e.target && e.target.matches?.('[data-review-note-input]')) {
        syncReviewNoteCounter(e.target);
        return;
      }
      if (e.target && e.target.matches?.('[data-add-work-search]')) {
        const dlg = e.target.closest('[data-add-work-dialog]');
        if (!dlg) return;
        const hintEl = dlg.querySelector('[data-add-work-hint]');
        if (hintEl) hintEl.hidden = true;
        const val = e.target.value || '';
        clearTimeout(addWorkSearchTimer);
        addWorkSearchTimer = setTimeout(() => loadAddWorkSearchResults(dlg, val), 140);
        return;
      }
      if (e.target && e.target.matches?.('[data-mob-lib-search]')) {
        const clearBtn = document.querySelector('[data-mob-lib-search-clear]');
        if (clearBtn) clearBtn.hidden = !e.target.value.trim();
        if (typeof applyMobileStreamFilters === 'function') applyMobileStreamFilters();
        return;
      }
      if (e.target && e.target.id === 'np-discover-search') {
        applyDiscoverFilters();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openTopicsDlg = document.getElementById('tp-manage-topics-dialog');
        if (openTopicsDlg && openTopicsDlg.hasAttribute('open')) {
          e.preventDefault();
          closeStageDialog(openTopicsDlg);
          return;
        }
      }
      const openWrap = document.querySelector('[data-mob-more-wrap].is-open');
      if (!openWrap) return;
      const menu = getMobMoreMenu(openWrap);
      if (!menu || menu.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobMoreMenus(null, true);
        return;
      }
      const items = Array.from(menu.querySelectorAll('[role="menuitem"]')).filter((el) => !el.hidden);
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(idx + 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    });
    const initLibraryAddWorkMount = () => {
      if (typeof window === 'undefined') return;
      try {
        const params = new URLSearchParams(location.search);
        if (params.get('add') === '1') {
          const dlg = document.getElementById('pn-add-work-dialog');
          if (dlg) {
            setAddWorkTab(dlg, 'search');
            resetAddWorkExternalState(dlg, true);
            openStageDialog(dlg);
            loadAddWorkSearchResults(dlg, '');
            params.delete('add');
            const qs = params.toString();
            history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
            if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
          }
        }
      } catch (error) { console.warn('[touched.page] Add-work query trigger skipped:', error); }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => closeMobMoreMenus(), { passive: true });
      window.addEventListener('scroll', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('[data-mob-more-menu]')) return;
        closeMobMoreMenus();
      }, { passive: true, capture: true });
    }
`,
  };
}
