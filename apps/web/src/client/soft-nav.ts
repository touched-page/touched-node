import { renderSoftNavRouteMatcherScript } from './soft-nav-routes.js';
import { renderSoftNavSkeletonScript } from './soft-nav-skeletons.js';
import { renderSoftNavPillMorphScript } from './soft-nav-pill-morph.js';
import { renderSoftNavDomHelpersScript } from './soft-nav-dom.js';

export function renderSoftNavScript(): string {
  return `    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;
${renderSoftNavRouteMatcherScript()}${renderSoftNavSkeletonScript()}${renderSoftNavPillMorphScript()}
      const PREFETCH_MAX = 8;
      const PREFETCH_TTL_MS = 6000;
      const SKELETON_DELAY_MS = 45;
      const prefetchCache = new Map();

      let pageMountAbort = null;
      let activeNavAbort = null;
      let activeNavKey = '';
      let activeSkelTimer = 0;
      let navSeq = 0;
      let mountCount = 0;
      let lastPathSearch = location.pathname + location.search;
      let lastPathname = location.pathname;

      const hasUnsavedChanges = () => Boolean(
        document.querySelector('[data-settings-profile-form][data-form-dirty="true"]') ||
        document.querySelector('[data-work-edit-panel][data-panel-dirty="true"]') ||
        (typeof window.__tpIsTiermakerBusy === 'function' && window.__tpIsTiermakerBusy()),
      );
      window.__tpHasUnsavedChanges = hasUnsavedChanges;

      const syncSoftNavUrlKey = () => {
        lastPathSearch = location.pathname + location.search;
        lastPathname = location.pathname;
      };
      window.__tpSyncSoftNavKey = syncSoftNavUrlKey;

      const clearSoftNavCache = () => {
        prefetchCache.clear();
      };
      window.__tpClearSoftNavCache = clearSoftNavCache;

      const getCacheKey = (urlObj) => urlObj.pathname + urlObj.search;

      const canPrefetch = () => {
        const conn = navigator && navigator.connection;
        if (conn && conn.saveData === true) return false;
        return typeof fetch === 'function';
      };

      const fetchSoftNavEntry = (relKey) => {
        const now = Date.now();
        const existing = prefetchCache.get(relKey);
        if (existing && now - existing.ts < PREFETCH_TTL_MS && !existing.aborted) {
          return existing;
        }
        if (existing) prefetchCache.delete(relKey);
        while (prefetchCache.size >= PREFETCH_MAX) {
          const oldestKey = prefetchCache.keys().next().value;
          if (oldestKey === undefined) break;
          prefetchCache.delete(oldestKey);
        }
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const entry = {
          key: relKey,
          ts: now,
          ctrl,
          aborted: false,
          result: null,
          promise: null,
        };
        entry.promise = fetch(relKey, {
          credentials: 'same-origin',
          headers: {
            Accept: 'text/html',
            'X-Touched-Soft-Nav': '1',
          },
          signal: ctrl ? ctrl.signal : undefined,
        })
          .then(async (res) => {
            const contentType = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
            const html = res.ok && contentType.toLowerCase().includes('text/html') ? await res.text() : '';
            const result = {
              ok: Boolean(res.ok),
              status: res.status,
              contentType,
              finalUrl: res.url || relKey,
              html,
            };
            entry.result = result;
            if (!result.ok || !result.html) {
              if (prefetchCache.get(relKey) === entry) prefetchCache.delete(relKey);
            }
            return result;
          })
          .catch((error) => {
            if (prefetchCache.get(relKey) === entry) prefetchCache.delete(relKey);
            if ((ctrl && ctrl.signal.aborted) || (error && error.name === 'AbortError')) {
              entry.aborted = true;
              return { aborted: true };
            }
            console.warn('[touched.page] Soft-nav fetch failed:', error);
            return { ok: false, error };
          });
        prefetchCache.set(relKey, entry);
        return entry;
      };

      const isEligibleAnchor = (anchor) => {
        if (!anchor || anchor.tagName !== 'A') return null;
        const rawHref = anchor.getAttribute('href');
        if (!rawHref || rawHref.startsWith('#') || /^javascript:/i.test(rawHref) || /^mailto:/i.test(rawHref)) return null;
        if (anchor.hasAttribute('download') || anchor.hasAttribute('data-no-soft-nav')) return null;
        const target = (anchor.getAttribute('target') || '').trim();
        if (target && target !== '_self') return null;
        let url;
        try {
          url = new URL(rawHref, location.href);
        } catch (error) {
          console.warn('[touched.page] Soft-nav anchor URL parse skipped:', error);
          return null;
        }
        const routeKind = classifySoftNavRoute(url);
        if (!routeKind) return null;
        if (url.pathname === location.pathname && url.search === location.search && url.hash) return null;
        return { url, routeKind };
      };

${renderSoftNavDomHelpersScript()}
      const navigateSoft = async (targetInput, opts) => {
        const o = opts || {};
        const mode = o.mode === 'pop' ? 'pop' : 'push';
        let targetUrl;
        try {
          targetUrl = targetInput instanceof URL ? targetInput : new URL(String(targetInput || ''), location.href);
        } catch (error) {
          console.warn('[touched.page] Soft-nav target parse failed:', error);
          return false;
        }
        const routeKind = o.routeKind || classifySoftNavRoute(targetUrl);
        if (!routeKind) {
          location.assign(targetUrl.href);
          return false;
        }

        const relKey = getCacheKey(targetUrl);
        const mySeq = ++navSeq;
        const outgoingScrollY = window.scrollY || 0;

        if (activeNavAbort && activeNavKey !== relKey) {
          try { activeNavAbort.abort(); } catch (error) { console.warn('[touched.page] Soft-nav abort fallback:', error); }
          activeNavAbort = null;
        }
        if (activeSkelTimer) {
          clearTimeout(activeSkelTimer);
          activeSkelTimer = 0;
        }

        closeOpenPopoversAndMenus();
        const originPillDir = typeof capturePillDirectionOrigin === 'function' ? capturePillDirectionOrigin() : null;
        if (mode === 'push') {
          applyOptimisticHeaderState(o.anchorEl || null, targetUrl, routeKind);
        }

        const entry = fetchSoftNavEntry(relKey);
        activeNavAbort = entry.ctrl;
        activeNavKey = relKey;

        const hasInstantCache = Boolean(entry.result && entry.result.ok && entry.result.html);
        if (!hasInstantCache) {
          activeSkelTimer = setTimeout(() => {
            activeSkelTimer = 0;
            if (navSeq !== mySeq) return;
            const main = document.querySelector('main.page-container');
            if (main) {
              if (typeof cleanupDirectionalSlide === 'function') cleanupDirectionalSlide(main);
              main.setAttribute('aria-busy', 'true');
              main.innerHTML = renderSoftNavSkeleton(routeKind);
              if (mode === 'push' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
              if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
            }
          }, SKELETON_DELAY_MS);
        }

        const res = entry.result || (await entry.promise);
        if (activeSkelTimer) {
          clearTimeout(activeSkelTimer);
          activeSkelTimer = 0;
        }
        if (navSeq !== mySeq) return false;
        activeNavAbort = null;
        activeNavKey = '';

        if (res && res.aborted) return false;
        if (!res || !res.ok || !res.html) {
          location.assign(targetUrl.href);
          return false;
        }

        let finalUrl = targetUrl;
        if (res.finalUrl) {
          try {
            finalUrl = new URL(res.finalUrl, location.href);
            if (!finalUrl.hash && targetUrl.hash) finalUrl.hash = targetUrl.hash;
          } catch (error) {
            console.warn('[touched.page] Soft-nav finalUrl parse skipped:', error);
          }
        }
        if (finalUrl.origin !== location.origin || !classifySoftNavRoute(finalUrl)) {
          location.assign(finalUrl.href);
          return false;
        }

        const finalRel = finalUrl.pathname + finalUrl.search + finalUrl.hash;
        if (mode === 'push' && typeof history !== 'undefined' && typeof history.pushState === 'function') {
          try {
            const curState = history.state && typeof history.state === 'object' ? history.state : {};
            history.replaceState({ ...curState, tpSoftNav: true, scrollY: outgoingScrollY }, '', location.href);
            history.pushState({ tpSoftNav: true, scrollY: 0 }, '', finalRel);
          } catch (error) {
            console.warn('[touched.page] Soft-nav history push failed:', error);
          }
        }

        if (!swapDocumentFromHtml(res.html, originPillDir)) {
          location.assign(finalUrl.href);
          return false;
        }

        mountPage({ preserveSlide: true });

        if (mode === 'pop') {
          const restoreY = Math.max(0, Number(o.restoreScrollY || 0) || 0);
          if (typeof window.scrollTo === 'function') {
            window.scrollTo(0, restoreY);
            if (typeof window.__tpSyncArticleScrollSpy === 'function') window.__tpSyncArticleScrollSpy();
            if (typeof requestAnimationFrame === 'function') {
              requestAnimationFrame(() => {
                if (navSeq === mySeq) {
                  window.scrollTo(0, restoreY);
                  if (typeof window.__tpSyncArticleScrollSpy === 'function') window.__tpSyncArticleScrollSpy();
                }
              });
            }
          }
        } else {
          const isMobSettings = finalUrl.pathname === '/settings' && window.innerWidth <= 860;
          const hashId = finalUrl.hash ? decodeURIComponent(finalUrl.hash.slice(1)) : '';
          const isMobSettingsTopSection = isMobSettings && (
            hashId === 'settings-profile' ||
            hashId === 'settings-keys' ||
            hashId === 'settings-protocol' ||
            hashId === 'settings-account'
          );
          if (hashId.startsWith('comment-') && typeof window.__tpFocusCommentHash === 'function') {
            window.__tpFocusCommentHash(finalUrl.hash);
          } else if (
            (hashId === 'comments' || finalUrl.searchParams.get('tab') === 'comments') &&
            typeof window.__tpScrollToArticleSection === 'function' &&
            document.querySelector('[data-article-reader-flow="with-comments"]')
          ) {
            window.__tpScrollToArticleSection('comments', { behavior: 'auto', animate: false, syncUrl: false });
          } else {
            const hashEl = hashId && !isMobSettingsTopSection ? document.getElementById(hashId) : null;
            if (hashEl && typeof hashEl.scrollIntoView === 'function') {
              hashEl.scrollIntoView({ behavior: 'auto', block: 'start' });
            } else if (typeof window.scrollTo === 'function') {
              window.scrollTo(0, 0);
            }
          }
        }
        return true;
      };
      window.__tpSoftNavigate = navigateSoft;

      if (typeof history !== 'undefined' && 'scrollRestoration' in history) {
        try {
          history.scrollRestoration = 'manual';
        } catch (error) {
          console.warn('[touched.page] Soft-nav scrollRestoration skipped:', error);
        }
      }

      const prefetchAnchor = (anchor) => {
        if (!canPrefetch() || hasUnsavedChanges()) return false;
        const eligible = isEligibleAnchor(anchor);
        if (!eligible) return false;
        const relKey = getCacheKey(eligible.url);
        if (relKey === location.pathname + location.search) return false;
        fetchSoftNavEntry(relKey);
        return true;
      };
      window.__tpSoftPrefetch = prefetchAnchor;

      document.addEventListener('pointerdown', (e) => {
        if (e.isPrimary === false) return;
        if (typeof e.button === 'number' && e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (anchor) prefetchAnchor(anchor);
      }, { passive: true });

      document.addEventListener('click', (e) => {
        if (e.defaultPrevented) return;
        if (typeof e.button === 'number' && e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!anchor) return;
        const eligible = isEligibleAnchor(anchor);
        if (!eligible) return;
        if (hasUnsavedChanges()) return;
        if (eligible.url.pathname === location.pathname && eligible.url.search === location.search) {
          if (!eligible.url.hash && location.hash) {
            e.preventDefault();
            closeOpenPopoversAndMenus();
            try {
              history.pushState({ tpSoftNav: true, scrollY: 0 }, '', eligible.url.pathname + eligible.url.search);
              window.dispatchEvent(new Event('hashchange'));
            } catch (error) {
              console.warn('[touched.page] Soft-nav hash clear fallback:', error);
            }
            return;
          }
          if (!eligible.url.hash) {
            e.preventDefault();
            closeOpenPopoversAndMenus();
            if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          return;
        }
        e.preventDefault();
        void navigateSoft(eligible.url, { mode: 'push', anchorEl: anchor, routeKind: eligible.routeKind });
      });

      document.addEventListener('submit', (e) => {
        const form = e.target && e.target.closest ? e.target.closest('form') : null;
        if (!form) return;
        const method = String(form.getAttribute('method') || 'get').toLowerCase();
        if (method !== 'get') clearSoftNavCache();
      }, true);

      window.addEventListener('popstate', (ev) => {
        const nextPathSearch = location.pathname + location.search;
        const nextPathname = location.pathname;
        if (nextPathSearch === lastPathSearch) return;
        if (lastPathname === '/settings' && nextPathname === '/settings') {
          syncSoftNavUrlKey();
          return;
        }
        const routeKind = classifySoftNavRoute(location.href);
        if (!routeKind) {
          location.reload();
          return;
        }
        const popState = (ev && ev.state) || (typeof history !== 'undefined' ? history.state : null);
        const restoreScrollY = popState && typeof popState.scrollY === 'number' ? popState.scrollY : 0;
        void navigateSoft(location.href, { mode: 'pop', routeKind, restoreScrollY });
      });

      window.__tpSoftNav = {
        classifyRoute: classifySoftNavRoute,
        renderSkeleton: renderSoftNavSkeleton,
        computePillMorphGeometry,
        getCacheSize: () => prefetchCache.size,
        clearCache: clearSoftNavCache,
        getMountCount: () => mountCount,
        isNavigating: () => Boolean(activeNavAbort),
        isPillMorphing: () => isPillMorphActive(),
        getLastPillMorph: () => lastPillMorphMeta,
      };

      mountPage();
    })();
`;
}
