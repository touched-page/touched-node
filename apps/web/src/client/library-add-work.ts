import type { ClientScriptConfig, ClientScriptParts } from './index.js';

export function renderWave2ClientScript(_config: ClientScriptConfig): ClientScriptParts {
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
    if (typeof registerDismissiblePopover === 'function') registerDismissiblePopover({
      id: 'mob-more-menu',
      isOpen: () => Boolean(document.querySelector('[data-mob-more-wrap].is-open')),
      contains: (target) => Boolean(target && target.closest && (target.closest('[data-mob-more-wrap]') || target.closest('[data-mob-more-menu]'))),
      close: (restoreFocus) => closeMobMoreMenus(null, restoreFocus),
    });
`,
    clicks: {
      wave2: `      const mobMoreTrigger = e.target.closest('[data-mob-more-trigger]');
      if (mobMoreTrigger) {
        e.preventDefault();
        const wrap = mobMoreTrigger.closest('[data-mob-more-wrap]');
        const menu = getMobMoreMenu(wrap);
        if (wrap && menu) {
          const willOpen = menu.hidden;
          closeMobMoreMenus(wrap);
          if (willOpen) {
            if (typeof closeRegisteredPopovers === 'function') closeRegisteredPopovers('mob-more-menu', false);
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
      const manageTopicsLink = e.target.closest('#tp-manage-topics-dialog a[href]');
      if (manageTopicsLink && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        const openDlg = document.getElementById('tp-manage-topics-dialog');
        if (openDlg && openDlg.hasAttribute('open')) {
          closeStageDialog(openDlg);
        }
        const staleToast = document.getElementById('tp-global-toast');
        if (staleToast && !staleToast.hidden) {
          staleToast.hidden = true;
          staleToast.classList.remove('is-visible');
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
      const discoverClearBtn = e.target.closest('[data-discover-search-clear]');
      if (discoverClearBtn) {
        e.preventDefault();
        const form = discoverClearBtn.closest('[data-discover-search-form]');
        const formInput = form ? form.querySelector('input[name="q"]') : null;
        const deskInput = document.getElementById('np-discover-search');
        const mobInput = document.querySelector('[data-discover-search-mob]');
        if (deskInput) deskInput.value = '';
        if (mobInput) mobInput.value = '';
        document.querySelectorAll('[data-discover-search-clear]').forEach((btn) => { btn.hidden = true; });
        const focusTarget = formInput || deskInput || mobInput;
        if (focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus();
        return;
      }
      const discoverResetBtn = e.target.closest('[data-discover-search-reset]');
      if (discoverResetBtn) {
        e.preventDefault();
        const allFilterBtn = document.querySelector('[data-feed-filter="all"]');
        if (allFilterBtn) {
          document.querySelectorAll('[data-feed-filter]').forEach((b) => {
            const active = b === allFilterBtn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
        }
        applyDiscoverFilters();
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
    submit: '',
    after: `    function applyDiscoverFilters() {
      const discoverLayout = document.querySelector('.tp-discover-layout');
      if (!discoverLayout) return;
      const activeFilterBtn = document.querySelector('[data-feed-filter].is-active');
      const kind = activeFilterBtn ? (activeFilterBtn.getAttribute('data-feed-filter') || 'all') : 'all';
      const normalizedKind = kind === 'footprint' ? 'review' : kind;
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
          const vis = normalizedKind === 'all' || cardKind === normalizedKind;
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
        const emptyBoxText = emptyBox ? emptyBox.querySelector('.tp-discover-search-empty-text') : null;
        if (panelName === 'following') {
          const subsEmpty = panel.querySelector('[data-discover-subs-empty]');
          const attrHost = subsEmpty || panel;
          const fCount = Number(attrHost.getAttribute('data-following-count') || panel.getAttribute('data-following-count') || 0);
          const emptyMsg = fCount <= 0
            ? (attrHost.getAttribute('data-empty-zero') || '')
            : normalizedKind === 'review'
              ? (attrHost.getAttribute('data-empty-review') || attrHost.getAttribute('data-empty-all') || '')
              : normalizedKind === 'article'
                ? (attrHost.getAttribute('data-empty-article') || attrHost.getAttribute('data-empty-all') || '')
                : (attrHost.getAttribute('data-empty-all') || '');
          if (subsEmpty) {
            const titleEl = subsEmpty.querySelector('.tp-subs-empty-title');
            if (titleEl && emptyMsg) titleEl.textContent = emptyMsg;
            subsEmpty.hidden = visCount > 0;
            if (emptyBox) emptyBox.hidden = true;
          } else if (emptyBox) {
            const showEmpty = cards.length > 0 && visCount === 0 && normalizedKind !== 'all';
            if (emptyBoxText) {
              emptyBoxText.textContent = normalizedKind !== 'all' && emptyMsg
                ? emptyMsg
                : (emptyBoxText.getAttribute('data-default-text') || emptyBoxText.textContent || '');
            }
            emptyBox.hidden = !showEmpty;
          }
        } else if (emptyBox) {
          if (emptyBoxText) emptyBoxText.textContent = emptyBoxText.getAttribute('data-default-text') || emptyBoxText.textContent || '';
          emptyBox.hidden = !(cards.length > 0 && visCount === 0 && normalizedKind !== 'all');
        }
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
      window.addEventListener('scroll', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('[data-mob-more-menu]')) return;
        closeMobMoreMenus();
      }, { passive: true, capture: true });
    }
`,
  };
}
