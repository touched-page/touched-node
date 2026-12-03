import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderWave2ClientScript(config: ClientScriptConfig): ClientScriptParts {
  const w2 = config.i18nStrings.wave2;
  const titleRequiredJs = cfgJs(config, 'TP_CFG.i18nStrings?.wave2?.titleRequired || ""', w2.titleRequired);
  const addWorkFailedJs = cfgJs(config, 'TP_CFG.i18nStrings?.wave2?.addWorkFailed || ""', w2.addWorkFailed);
  const addingJs = cfgJs(config, 'TP_CFG.i18nStrings?.wave2?.adding || ""', w2.adding);
  const createSubmitBtnJs = cfgJs(config, 'TP_CFG.i18nStrings?.wave2?.createSubmitBtn || ""', w2.createSubmitBtn);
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
          if (errEl) { errEl.textContent = ${titleRequiredJs}; errEl.hidden = false; }
          return;
        }
        const noteInput = addWorkForm.querySelector('[data-review-note-input]');
        if (noteInput && weightedReviewLength(payload.note) > (Number(noteInput.getAttribute('data-review-note-input')) || 2000)) {
          syncReviewNoteCounter(noteInput);
          if (errEl) { errEl.textContent = noteInput.getAttribute('data-review-note-err') || ${addWorkFailedJs}; errEl.hidden = false; }
          noteInput.focus();
          return;
        }
        if (errEl) errEl.hidden = true;
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = ${addingJs}; }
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
            if (!r.ok || !data.ok) throw new Error(data.error || ${addWorkFailedJs});
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            location.href = data.redirectUrl || location.href;
          })
          .catch((error) => {
            console.warn('[touched.page] Create-work failed:', error);
            if (errEl) {
              errEl.textContent = (error && error.message) || ${addWorkFailedJs};
              errEl.hidden = false;
            }
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = ${createSubmitBtnJs}; }
          });
        return;
      }
`,
    after: `    function applyDiscoverFilters() {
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
          const qCompact = q.replace(/\\s+/g, '');
          const matchQ = !q || hay.includes(q) || (qCompact && hay.replace(/\\s+/g, '').includes(qCompact));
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
