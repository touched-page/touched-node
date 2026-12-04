/**
 * DOM swap, portaled overlay cleanup, optimistic header state, and unified
 * idempotent `window.__tpMountPage()` lifecycle helpers for Wave C Soft-Nav.
 */
export function renderSoftNavDomHelpersScript(): string {
  return `      const closeOpenPopoversAndMenus = () => {
        document.querySelectorAll('details[data-header-dropdown][open]').forEach((dd) => dd.removeAttribute('open'));
        if (typeof closeAllCustomSelects === 'function') closeAllCustomSelects();
        if (typeof closeMobMoreMenus === 'function') closeMobMoreMenus();
        if (typeof closeMobLibFilterPopover === 'function') closeMobLibFilterPopover(false);
        if (typeof closeBlogFilterPopovers === 'function') closeBlogFilterPopovers(null, false);
        if (typeof closeCardMuteMenus === 'function') closeCardMuteMenus();
        if (typeof closeTmQuickPopover === 'function') closeTmQuickPopover();
        if (typeof hideTmHoverCard === 'function') hideTmHoverCard(true);
      };

      const cleanupTransientOverlays = () => {
        closeOpenPopoversAndMenus();
        document.querySelectorAll('dialog[open]').forEach((dlg) => {
          if (typeof dlg.close === 'function') {
            try { dlg.close(); } catch (error) { console.warn('[touched.page] Soft-nav dialog close fallback:', error); }
          }
          dlg.removeAttribute('open');
        });
        document.querySelectorAll(
          'body > .tp-select-popover.is-portaled, body > .pn-filter-popover.is-portaled, ' +
          'body > .tp-mob-filter-popover.is-portaled, body > [data-mob-more-menu].is-portaled, ' +
          'body > [data-tm-quick-popover], body > [data-tm-toast]',
        ).forEach((el) => el.remove());
        const backdrop = document.querySelector('body > [data-mob-filter-backdrop]');
        if (backdrop) backdrop.hidden = true;
      };

      const normalizeSoftNavPath = (p) => {
        const raw = String(p || '/');
        return raw.length > 1 ? raw.replace(/\\/+$/, '') : '/';
      };

      const applyOptimisticHeaderState = (anchorEl, targetUrl, routeKind) => {
        const brand = document.querySelector('.site-header .brand-logo');
        const nav = document.querySelector('.header-space-tabs');
        const triggers = nav ? Array.from(nav.querySelectorAll('.np-tab-trigger')) : [];
        const prevActive = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
        const fromX = prevActive && typeof measureGliderTarget === 'function' ? measureGliderTarget(nav, prevActive).x : null;

        const curPath = normalizeSoftNavPath(location.pathname);
        const targetPath = normalizeSoftNavPath(targetUrl.pathname);
        const isSameRoutePath = curPath === targetPath;

        if (routeKind === 'discover' && targetPath === '/') {
          if (brand) brand.classList.add('is-active');
          if (!isSameRoutePath) {
            // Retain origin pill active indicator untouched until swap for a single continuous FLIP morph.
            return;
          }
        } else if (brand) {
          brand.classList.remove('is-active');
        }

        if (!isSameRoutePath || !nav || nav.classList.contains('is-global-page') || !triggers.length) {
          // Cross-route or return-link navigation: keep origin active glyph & glider intact until swap.
          return;
        }

        let matchedTab = null;
        if (
          anchorEl &&
          nav.contains(anchorEl) &&
          anchorEl.classList.contains('np-tab-trigger') &&
          !anchorEl.hasAttribute('data-pill-return-link')
        ) {
          const anchorHref = anchorEl.getAttribute('href') || '';
          let anchorSamePath = true;
          if (anchorHref) {
            try {
              anchorSamePath = normalizeSoftNavPath(new URL(anchorHref, location.href).pathname) === curPath;
            } catch (error) {
              console.warn('[touched.page] Optimistic header anchor URL check skipped:', error);
              anchorSamePath = false;
            }
          }
          if (anchorSamePath) matchedTab = anchorEl;
        } else {
          const targetRel = targetUrl.pathname + targetUrl.search;
          const meAltRel = routeKind === 'space-profile' ? targetUrl.pathname + '?tab=me' : '';
          matchedTab = triggers.find((btn) => {
            if (btn.hasAttribute('data-pill-return-link')) return false;
            const href = btn.getAttribute('href');
            if (!href) return false;
            try {
              const u = new URL(href, location.href);
              if (normalizeSoftNavPath(u.pathname) !== curPath) return false;
              const rel = u.pathname + u.search;
              return rel === targetRel || (meAltRel && rel === meAltRel);
            } catch (error) {
              console.warn('[touched.page] Optimistic header tab URL match skipped:', error);
              return false;
            }
          }) || null;
        }

        if (matchedTab) {
          nav.classList.remove('is-soft-nav-pending');
          triggers.forEach((btn) => {
            const active = btn === matchedTab;
            btn.classList.toggle('is-active', active);
            if (btn.getAttribute('role') === 'tab') btn.setAttribute('aria-selected', String(active));
          });
          if (typeof syncLiquidGlider === 'function') syncLiquidGlider(fromX);
        }
      };

      const syncElementDataAttrs = (targetEl, sourceEl) => {
        if (!targetEl || !sourceEl) return;
        const nextAttrs = new Map();
        Array.from(sourceEl.attributes || []).forEach((attr) => {
          if (attr.name.startsWith('data-')) nextAttrs.set(attr.name, attr.value);
        });
        Array.from(targetEl.attributes || []).forEach((attr) => {
          if (attr.name.startsWith('data-') && !nextAttrs.has(attr.name)) {
            targetEl.removeAttribute(attr.name);
          }
        });
        nextAttrs.forEach((val, name) => {
          if (targetEl.getAttribute(name) !== val) targetEl.setAttribute(name, val);
        });
      };

      const teardownCurrentPage = () => {
        if (pageMountAbort) {
          try { pageMountAbort.abort(); } catch (error) { console.warn('[touched.page] Page mount abort fallback:', error); }
          pageMountAbort = null;
        }
        if (typeof cancelActivePillMorph === 'function') cancelActivePillMorph();
        if (typeof teardownNavGliderObservers === 'function') teardownNavGliderObservers();
        if (typeof teardownDiscoverInfiniteObserver === 'function') teardownDiscoverInfiniteObserver();
      };

      const mountPage = () => {
        teardownCurrentPage();
        pageMountAbort = typeof AbortController === 'function' ? new AbortController() : null;
        const signal = pageMountAbort ? pageMountAbort.signal : undefined;
        mountCount += 1;

        if (typeof syncThemeUi === 'function') syncThemeUi();
        if (typeof initCustomSelects === 'function') initCustomSelects();
        if (typeof initNavGliderMount === 'function') initNavGliderMount(signal);
        if (pendingPillMorphSnapshot !== undefined) {
          const morphSnap = pendingPillMorphSnapshot;
          pendingPillMorphSnapshot = undefined;
          if (typeof playPillMorph === 'function') playPillMorph(morphSnap);
        }
        if (typeof window.__tpMountMobileSticky === 'function') window.__tpMountMobileSticky();
        if (typeof initViewerMutesMount === 'function') initViewerMutesMount();
        if (typeof initDiscoverInfiniteMount === 'function') initDiscoverInfiniteMount();
        if (typeof initExternalNodesFeedMount === 'function') initExternalNodesFeedMount(signal);
        if (typeof initWorkReviewsMount === 'function') initWorkReviewsMount();
        if (typeof initLibraryWorkbenchMount === 'function') initLibraryWorkbenchMount();
        if (typeof initTiermakerDom === 'function') initTiermakerDom(signal);
        if (typeof rebuildCustomSelectMenu === 'function') {
          rebuildCustomSelectMenu(document.querySelector('[data-tm-scope-select]'));
        }
        if (typeof initBlogWorkbenchMount === 'function') initBlogWorkbenchMount();
        if (typeof clearTocClickLock === 'function') clearTocClickLock();
        if (typeof syncEssayTocScrollSpy === 'function') syncEssayTocScrollSpy();
        const hasSettingsShell = Boolean(document.getElementById('settings-profile') || document.getElementById('settings-keys'));
        if (hasSettingsShell) {
          if (typeof window.__tpMountSettingsNav === 'function') window.__tpMountSettingsNav(signal);
          if (typeof initCatalogByokSettingsMount === 'function') initCatalogByokSettingsMount();
          if (typeof syncSettingsExternalNodesSummary === 'function') syncSettingsExternalNodesSummary();
          if (typeof window.__tpReadSettingsFlashToast === 'function') window.__tpReadSettingsFlashToast();
        }
        if (typeof initLibraryAddWorkMount === 'function') initLibraryAddWorkMount();
        if (typeof initWorksSearchMount === 'function') initWorksSearchMount();
        if (typeof window.__tpInitWorkEditorCreateMount === 'function') window.__tpInitWorkEditorCreateMount();
        if (typeof initFollowDialogDeepLinkMount === 'function') initFollowDialogDeepLinkMount();
        if (typeof syncReviewNoteCounter === 'function' && document.getElementsByTagName('textarea').length > 0) {
          document.querySelectorAll('[data-review-note-input]').forEach(syncReviewNoteCounter);
        }
        if (typeof window.__tpSyncPwaInstallUi === 'function') window.__tpSyncPwaInstallUi();
        if (typeof window.__tpSyncSpaceWs === 'function') window.__tpSyncSpaceWs();
        if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
        syncSoftNavUrlKey();
      };
      window.__tpMountPage = mountPage;

      const swapDocumentFromHtml = (html) => {
        const nextDoc = new DOMParser().parseFromString(html, 'text/html');
        const nextMain = nextDoc.querySelector('main.page-container');
        const curMain = document.querySelector('main.page-container');
        if (!nextMain || !curMain) return false;

        const beforePillSnapshot = typeof capturePillMorphSnapshot === 'function'
          ? capturePillMorphSnapshot()
          : null;

        cleanupTransientOverlays();
        teardownCurrentPage();

        if (nextDoc.title) document.title = nextDoc.title;
        if (typeof window.__tpSyncClientConfig === 'function') window.__tpSyncClientConfig(nextDoc);
        const nextNsfw = nextDoc.documentElement && nextDoc.documentElement.getAttribute('data-nsfw-mode');
        if (nextNsfw) document.documentElement.setAttribute('data-nsfw-mode', nextNsfw);

        if (document.body && nextDoc.body) {
          document.body.className = nextDoc.body.className;
          syncElementDataAttrs(document.body, nextDoc.body);
        }

        const nextHeader = nextDoc.querySelector('header.site-header');
        const curHeader = document.querySelector('header.site-header');
        if (nextHeader && curHeader) {
          curHeader.className = nextHeader.className;
          syncElementDataAttrs(curHeader, nextHeader);
          curHeader.innerHTML = nextHeader.innerHTML;
        }
        pendingPillMorphSnapshot = beforePillSnapshot;

        curMain.removeAttribute('aria-busy');
        curMain.className = nextMain.className;
        syncElementDataAttrs(curMain, nextMain);
        curMain.innerHTML = nextMain.innerHTML;
        try { window.dispatchEvent(new Event('tp:soft-nav:swap')); } catch (error) { console.warn('[touched.page] Soft-nav swap event dispatch skipped:', error); }

        const nextFooter = nextDoc.querySelector('footer.tp-site-footer');
        const curFooter = document.querySelector('footer.tp-site-footer');
        if (nextFooter) {
          if (curFooter) {
            curFooter.className = nextFooter.className;
            syncElementDataAttrs(curFooter, nextFooter);
            curFooter.innerHTML = nextFooter.innerHTML;
          } else {
            curMain.insertAdjacentElement('afterend', nextFooter.cloneNode(true));
          }
        } else if (curFooter) {
          curFooter.remove();
        }

        if (document.body && nextDoc.body) {
          document.body.querySelectorAll('[data-tp-soft-extra="1"]').forEach((el) => el.remove());
          const anchor = document.querySelector('[data-web-scrollbar]');
          Array.from(nextDoc.body.children).forEach((child) => {
            const tag = (child.tagName || '').toUpperCase();
            const isExtraDialog = tag === 'DIALOG' && !child.hasAttribute('data-report-dialog');
            const isExtraDataScript = tag === 'SCRIPT' && (
              child.hasAttribute('data-tp-page-data') ||
              (child.getAttribute('type') || '').toLowerCase() === 'application/json'
            );
            if (!isExtraDialog && !isExtraDataScript) return;
            const clone = child.cloneNode(true);
            clone.setAttribute('data-tp-soft-extra', '1');
            if (anchor && anchor.parentElement === document.body) {
              document.body.insertBefore(clone, anchor);
            } else {
              document.body.appendChild(clone);
            }
          });
        }

        if (activeEnterTimer) {
          clearTimeout(activeEnterTimer);
          activeEnterTimer = 0;
        }
        curMain.classList.remove('tp-soft-nav-entering');
        void curMain.offsetWidth;
        curMain.classList.add('tp-soft-nav-entering');
        activeEnterTimer = setTimeout(() => {
          activeEnterTimer = 0;
          curMain.classList.remove('tp-soft-nav-entering');
        }, 160);

        return true;
      };
`;
}
