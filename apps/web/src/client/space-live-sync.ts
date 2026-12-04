/**
 * Owner-only real-time Personal Space (`/@:handle`) WebSocket sync (`wss://.../api/me/ws`)
 * plus idempotent `<main>` partial swap and `window.__tpReinitSpace` mount controller.
 */
export function renderSpaceLiveSyncScript(): string {
  return `    (() => {
      let spaceMountAbort = null;

      const mountTiermakerNow = (signal) => {
        if (typeof tmMoveState !== 'undefined' && tmMoveState && typeof tmMoveState.clear === 'function') {
          tmMoveState.clear();
        }
        if (typeof tmLastUndo !== 'undefined') tmLastUndo = null;
        if (typeof tmQuickTargetCard !== 'undefined') tmQuickTargetCard = null;
        if (typeof initTiermakerDom === 'function') initTiermakerDom(signal);
        if (typeof portalTmOverlayToBody === 'function') {
          if (typeof getTmQuickPopover === 'function') portalTmOverlayToBody(getTmQuickPopover());
          if (typeof getTmToast === 'function') portalTmOverlayToBody(getTmToast());
        }
      };

      const reinitSpace = () => {
        if (spaceMountAbort) {
          try { spaceMountAbort.abort(); } catch (error) { console.warn('[touched.page] Space reinit abort fallback:', error); }
          spaceMountAbort = null;
        }
        spaceMountAbort = typeof AbortController === 'function' ? new AbortController() : null;
        const signal = spaceMountAbort ? spaceMountAbort.signal : undefined;
        if (typeof window !== 'undefined') window.__tpSpaceMountSignal = signal;
        if (typeof initCustomSelects === 'function') initCustomSelects();
        if (typeof initLibraryWorkbenchMount === 'function') initLibraryWorkbenchMount();
        mountTiermakerNow(signal);
        if (typeof rebuildCustomSelectMenu === 'function') {
          rebuildCustomSelectMenu(document.querySelector('[data-tm-scope-select]'));
        }
        if (typeof initBlogWorkbenchMount === 'function') initBlogWorkbenchMount();
        if (typeof syncReviewNoteCounter === 'function') {
          document.querySelectorAll('[data-review-note-input]').forEach(syncReviewNoteCounter);
        }
        if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
      };

      if (typeof window !== 'undefined') window.__tpReinitSpace = reinitSpace;

      const hasOwnerSyncRoot = () => Boolean(document.querySelector('[data-space-live-sync="owner"]'));
      if (typeof WebSocket !== 'function') {
        if (typeof window !== 'undefined') window.__tpSyncSpaceWs = () => {};
        return;
      }

      const BACKOFF_MS = [1000, 2000, 5000, 15000, 30000];
      const DEBOUNCE_MS = 300;
      let ws = null;
      let reconnectAttempt = 0;
      let reconnectTimer = null;
      let debounceTimer = null;
      let pendingSync = false;
      let syncInFlight = false;
      let syncAbort = null;
      let pausedForHidden = false;
      let hiddenAt = 0;
      let unloading = false;

      const isSpaceBusy = () => {
        const active = document.activeElement;
        if (active && active !== document.body && active !== document.documentElement) {
          const tag = (active.tagName || '').toUpperCase();
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable) {
            return true;
          }
          if (typeof active.closest === 'function' && active.closest('[contenteditable="true"]')) {
            return true;
          }
        }
        if (document.querySelector('dialog[open]')) return true;
        if (document.querySelector(
          '.pn-filter-popover.is-open, .tp-mob-filter-popover.is-open, .tp-custom-select.is-open, ' +
          '[data-mob-more-wrap].is-open, [data-tm-quick-popover].is-open, #np-share-modal.is-open, ' +
          '.tp-notif-popover.is-open, details[data-header-dropdown][open]'
        )) {
          return true;
        }
        if (typeof window !== 'undefined' && typeof window.__tpIsTiermakerBusy === 'function' && window.__tpIsTiermakerBusy()) {
          return true;
        }
        return false;
      };

      const cleanupPortaledOverlays = () => {
        if (typeof hideTmHoverCard === 'function') hideTmHoverCard();
        document.querySelectorAll(
          'body > .tp-select-popover.is-portaled, body > .pn-filter-popover.is-portaled, ' +
          'body > .tp-mob-filter-popover.is-portaled, body > [data-mob-more-menu].is-portaled, ' +
          'body > [data-tm-quick-popover], body > [data-tm-toast]'
        ).forEach((el) => el.remove());
        const backdrop = document.querySelector('body > [data-mob-filter-backdrop]');
        if (backdrop) backdrop.hidden = true;
      };

      const performMainSync = async () => {
        if (!hasOwnerSyncRoot() || unloading) return false;
        if (isSpaceBusy()) {
          pendingSync = true;
          return false;
        }
        pendingSync = false;
        if (syncAbort) {
          syncAbort.abort();
          syncAbort = null;
        }
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        syncAbort = ctrl;
        syncInFlight = true;
        try {
          const res = await fetch(location.href, {
            credentials: 'same-origin',
            headers: {
              accept: 'text/html',
              'X-Touched-Sync': '1',
              'Cache-Control': 'no-cache',
            },
            signal: ctrl ? ctrl.signal : undefined,
          });
          if (ctrl && ctrl.signal.aborted) return false;
          if (!res.ok) return false;
          if (res.url) {
            const finalUrl = new URL(res.url, location.href);
            if (finalUrl.origin === location.origin && finalUrl.pathname !== location.pathname) {
              location.assign(finalUrl.href);
              return true;
            }
          }
          const html = await res.text();
          if (ctrl && ctrl.signal.aborted) return false;
          if (isSpaceBusy()) {
            pendingSync = true;
            return false;
          }
          const parsed = new DOMParser().parseFromString(html, 'text/html');
          const nextMain = parsed.querySelector('main.page-container');
          const curMain = document.querySelector('main.page-container');
          if (!nextMain || !curMain) return false;
          if (!nextMain.querySelector('[data-space-live-sync="owner"]')) {
            location.reload();
            return true;
          }

          const savedScrollX = window.scrollX || 0;
          const savedScrollY = window.scrollY || 0;
          const savedSidebarScroll = curMain.querySelector('.pn-sidebar-scroll')?.scrollTop || 0;
          const savedWorkId =
            curMain.querySelector('.pn-stage')?.getAttribute('data-current-work-id') ||
            curMain.querySelector('.pn-list-item.is-active')?.getAttribute('data-pn-work-select') ||
            '';
          const savedPcSearch = curMain.querySelector('[data-pn-search]')?.value || '';
          const savedMobSearch = curMain.querySelector('[data-mob-lib-search]')?.value || '';
          const savedBlogSearch = curMain.querySelector('input[data-blog-search]')?.value || '';
          const savedActiveTab =
            document.querySelector('.header-space-tabs .np-tab-trigger.is-active')?.getAttribute('data-np-tab-btn') || '';
          const savedGroupMode =
            curMain.querySelector('[data-pn-group-mode].is-active')?.getAttribute('data-pn-group-mode') || '';
          const savedLibView =
            curMain.querySelector('[data-library-view-btn].is-active')?.getAttribute('data-library-view-btn') || '';
          const savedTmScope = curMain.querySelector('[data-tm-scope-select]')?.value || '';

          cleanupPortaledOverlays();
          curMain.innerHTML = nextMain.innerHTML;
          if (parsed.title) document.title = parsed.title;

          reinitSpace();

          if (savedActiveTab) {
            curMain.querySelectorAll('[data-np-tab-panel]').forEach((p) => {
              p.style.display = p.getAttribute('data-np-tab-panel') === savedActiveTab ? '' : 'none';
            });
          }
          if (savedLibView) {
            curMain.querySelectorAll('[data-library-view-btn]').forEach((b) => {
              b.classList.toggle('is-active', b.getAttribute('data-library-view-btn') === savedLibView);
            });
            curMain.querySelectorAll('[data-library-view-panel]').forEach((p) => {
              p.style.display = p.getAttribute('data-library-view-panel') === savedLibView ? '' : 'none';
            });
          }
          if (savedGroupMode) {
            curMain.querySelectorAll('[data-pn-group-mode]').forEach((b) => {
              const active = b.getAttribute('data-pn-group-mode') === savedGroupMode;
              b.classList.toggle('is-active', active);
              b.setAttribute('aria-selected', String(active));
            });
            curMain.querySelectorAll('[data-pn-groups-panel]').forEach((p) => {
              p.style.display = p.getAttribute('data-pn-groups-panel') === savedGroupMode ? '' : 'none';
            });
          }
          if (savedTmScope) {
            const nextScopeSel = curMain.querySelector('[data-tm-scope-select]');
            if (nextScopeSel && nextScopeSel.value !== savedTmScope) {
              const hasOpt = Array.from(nextScopeSel.options).some((o) => o.value === savedTmScope);
              if (hasOpt) {
                nextScopeSel.value = savedTmScope;
                if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(nextScopeSel);
                if (typeof applyTmScope === 'function') applyTmScope(savedTmScope);
              }
            }
          }
          if (savedPcSearch) {
            const pcIn = curMain.querySelector('[data-pn-search]');
            if (pcIn) {
              pcIn.value = savedPcSearch;
              if (typeof applyLibraryFilters === 'function') applyLibraryFilters();
            }
          }
          if (savedMobSearch) {
            const mobIn = curMain.querySelector('[data-mob-lib-search]');
            if (mobIn) {
              mobIn.value = savedMobSearch;
              if (typeof applyMobileStreamFilters === 'function') applyMobileStreamFilters();
            }
          }
          if (savedBlogSearch) {
            const blogWb = curMain.querySelector('[data-blog-workbench]');
            if (blogWb && typeof syncBlogWorkbench === 'function') {
              syncBlogWorkbench(blogWb, { query: savedBlogSearch, syncUrl: false });
            }
          }
          if (savedWorkId && typeof selectWorkOnStage === 'function') {
            const matchItem =
              curMain.querySelector('[data-pn-groups-panel="list"] [data-pn-work-select="' + savedWorkId + '"]') ||
              curMain.querySelector('[data-pn-work-select="' + savedWorkId + '"]');
            if (matchItem) selectWorkOnStage(matchItem, true);
          }
          const nextSidebarScroll = curMain.querySelector('.pn-sidebar-scroll');
          if (nextSidebarScroll && savedSidebarScroll > 0) nextSidebarScroll.scrollTop = savedSidebarScroll;
          if (
            typeof window.scrollTo === 'function' &&
            ((window.scrollX || 0) !== savedScrollX || (window.scrollY || 0) !== savedScrollY)
          ) {
            window.scrollTo(savedScrollX, savedScrollY);
          }
          if (typeof syncTierExpandButtons === 'function') syncTierExpandButtons();
          if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
          return true;
        } catch (error) {
          if ((ctrl && ctrl.signal.aborted) || (error && error.name === 'AbortError')) return false;
          console.warn('[touched.page] Space live sync fetch skipped:', error);
          return false;
        } finally {
          if (syncAbort === ctrl) syncAbort = null;
          syncInFlight = false;
          if (pendingSync && !isSpaceBusy()) scheduleSync();
        }
      };

      const scheduleSync = () => {
        if (unloading || !hasOwnerSyncRoot()) return;
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          debounceTimer = null;
          void performMainSync();
        }, DEBOUNCE_MS);
      };

      const flushPendingIfIdle = () => {
        if (!pendingSync || syncInFlight || unloading) return;
        if (!isSpaceBusy()) scheduleSync();
      };

      const connectWs = () => {
        if (unloading || document.hidden || !hasOwnerSyncRoot()) return;
        if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
        const wsProto = location.protocol === 'https:' ? 'wss://' : 'ws://';
        const wsUrl = wsProto + location.host + '/api/me/ws';
        try {
          const socket = new WebSocket(wsUrl);
          ws = socket;
          socket.addEventListener('open', () => {
            if (ws !== socket) return;
            reconnectAttempt = 0;
          });
          socket.addEventListener('message', (event) => {
            if (ws !== socket) return;
            try {
              const payload = JSON.parse(String(event.data || '{}'));
              if (payload && payload.type === 'space.updated') {
                if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
                if (document.hidden) pendingSync = true;
                else scheduleSync();
              }
            } catch (error) {
              console.warn('[touched.page] Ignored invalid space WS message:', error);
            }
          });
          socket.addEventListener('close', () => {
            if (ws === socket) ws = null;
            if (unloading || pausedForHidden || document.hidden || !hasOwnerSyncRoot()) return;
            const delay = BACKOFF_MS[Math.min(reconnectAttempt, BACKOFF_MS.length - 1)];
            reconnectAttempt += 1;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            reconnectTimer = setTimeout(() => {
              reconnectTimer = null;
              connectWs();
            }, delay);
          });
          socket.addEventListener('error', () => {
            // Browser closes socket immediately after error; reconnect runs in close handler.
          });
        } catch (error) {
          console.warn('[touched.page] Space WS connect skipped:', error);
        }
      };

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          pausedForHidden = true;
          hiddenAt = Date.now();
          if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
          }
          if (ws) {
            const closing = ws;
            ws = null;
            try { closing.close(1000, 'tab hidden'); } catch (error) { console.warn('[touched.page] WS hide close skipped:', error); }
          }
        } else {
          const wasPaused = pausedForHidden;
          const elapsed = hiddenAt ? Date.now() - hiddenAt : 0;
          pausedForHidden = false;
          hiddenAt = 0;
          reconnectAttempt = 0;
          connectWs();
          if (pendingSync || (wasPaused && elapsed >= 1000)) {
            scheduleSync();
          }
        }
      });

      document.addEventListener('focusout', () => setTimeout(flushPendingIfIdle, 40));
      document.addEventListener('click', () => setTimeout(flushPendingIfIdle, 60));
      document.addEventListener('close', () => setTimeout(flushPendingIfIdle, 40), true);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') setTimeout(flushPendingIfIdle, 40);
      });
      window.addEventListener('tp:space-idle', () => setTimeout(flushPendingIfIdle, 20));
      const closeActiveWs = (reason) => {
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
        if (debounceTimer) { clearTimeout(debounceTimer); debounceTimer = null; }
        if (syncAbort) { syncAbort.abort(); syncAbort = null; }
        pendingSync = false;
        if (ws) {
          const closing = ws;
          ws = null;
          try { closing.close(1000, reason || 'leave space'); } catch (error) { console.warn('[touched.page] WS close skipped:', error); }
        }
      };
      const teardownWs = () => {
        unloading = true;
        closeActiveWs('page unload');
      };
      const syncSpaceWsLifecycle = () => {
        if (unloading) return;
        if (!hasOwnerSyncRoot()) {
          reconnectAttempt = 0;
          closeActiveWs('soft nav leave');
          return;
        }
        reconnectAttempt = 0;
        if (!document.hidden) connectWs();
      };
      window.addEventListener('pagehide', teardownWs);
      window.addEventListener('beforeunload', teardownWs);

      if (typeof window !== 'undefined') {
        window.__tpSyncSpaceWs = syncSpaceWsLifecycle;
        window.__tpSpaceLiveSync = {
          getState: () => ({
            connected: Boolean(ws && ws.readyState === 1),
            readyState: ws ? ws.readyState : -1,
            pendingSync,
            syncInFlight,
            reconnectAttempt,
          }),
          isBusy: isSpaceBusy,
          triggerSync: () => performMainSync(),
        };
      }
      if (typeof tpDeferInitToMount === 'undefined') syncSpaceWsLifecycle();
    })();
`;
}
