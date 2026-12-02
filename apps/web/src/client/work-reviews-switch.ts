import type { ClientScriptParts } from './index.js';

export function renderWorkReviewsSwitchScript(): ClientScriptParts {
  return {
    setup: `    let tpWorkReviewsAbort = null;
    let tpWorkReviewsReqSeq = 0;
    const TP_WORK_LAYOUT_KEY = 'tp-work-layout-v1';
    const readWorkLayoutPref = () => {
      try {
        return localStorage.getItem(TP_WORK_LAYOUT_KEY) === 'list' ? 'list' : 'grid';
      } catch (error) {
        console.warn('[touched.page] Read work layout preference fallback:', error);
        return 'grid';
      }
    };
    const saveWorkLayoutPref = (layout) => {
      try {
        localStorage.setItem(TP_WORK_LAYOUT_KEY, layout);
      } catch (error) {
        console.warn('[touched.page] Save work layout preference skipped:', error);
      }
    };
    const applyWorkLayout = (region, layout) => {
      if (!region) return;
      const mode = layout === 'list' ? 'list' : 'grid';
      region.setAttribute('data-work-layout', mode);
      region.querySelectorAll('[data-work-layout-btn]').forEach((btn) => {
        const active = btn.getAttribute('data-work-layout-btn') === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    };
    const setWorkSortVisual = (region, sortMode) => {
      if (!region || !sortMode) return;
      region.querySelectorAll('a[data-work-sort]').forEach((a) => {
        const active = a.getAttribute('data-work-sort') === sortMode;
        a.classList.toggle('is-active', active);
        a.setAttribute('aria-pressed', String(active));
        if (active) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    const setWorkTierVisual = (region, tierKey) => {
      if (!region || !tierKey) return;
      region.querySelectorAll('a[data-work-tier-pill]').forEach((a) => {
        const active = a.getAttribute('data-work-tier-pill') === tierKey;
        a.classList.toggle('is-active', active);
        if (active) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    const setWorkLoadingState = (region, loading) => {
      if (!region) return;
      const activeTab = region.getAttribute('data-work-active-tab') === 'posts' ? 'posts' : 'reviews';
      region.classList.toggle('is-loading', Boolean(loading));
      if (loading) region.setAttribute('aria-busy', 'true');
      else region.removeAttribute('aria-busy');
      region.querySelectorAll('[data-work-tab-panel]').forEach((panel) => {
        const isActivePanel = panel.getAttribute('data-work-tab-panel') === activeTab;
        const busy = Boolean(loading && isActivePanel);
        panel.classList.toggle('is-loading', busy);
        if (busy) panel.setAttribute('aria-busy', 'true');
        else panel.removeAttribute('aria-busy');
      });
    };
    const syncWorkSortHrefs = (region, tab) => {
      if (!region) return;
      const workId = region.getAttribute('data-work-id') || '';
      if (!workId) return;
      const tier = region.getAttribute('data-work-tier-active') || 'all';
      const hasViewer = region.getAttribute('data-work-has-viewer') === '1';
      const loginPath = region.getAttribute('data-work-login-path') || '/login';
      const buildHref = (sortMode) => {
        const params = new URLSearchParams();
        if (tab === 'posts') params.set('tab', 'posts');
        params.set('sort', sortMode);
        if (tab !== 'posts' && tier && tier !== 'all') params.set('tier', tier);
        return '/works/' + encodeURIComponent(workId) + '?' + params.toString();
      };
      region.querySelectorAll('a[data-work-sort]').forEach((a) => {
        const sortMode = a.getAttribute('data-work-sort') || 'latest';
        const rawHref = buildHref(sortMode);
        a.setAttribute('href', !hasViewer && sortMode === 'taste' ? loginPath + '?returnTo=' + encodeURIComponent(rawHref) : rawHref);
      });
    };
    const syncWorkRegionFromNext = (region, nextRegion) => {
      const preservedTab = region.getAttribute('data-work-active-tab') === 'posts' ? 'posts' : 'reviews';
      const nextSort = nextRegion.getAttribute('data-work-sort-active') || region.getAttribute('data-work-sort-active') || 'latest';
      const nextTier = nextRegion.getAttribute('data-work-tier-active') || 'all';
      region.classList.toggle('is-single-review', nextRegion.classList.contains('is-single-review'));
      region.classList.toggle('is-two-reviews', nextRegion.classList.contains('is-two-reviews'));
      region.setAttribute('data-work-sort-active', nextSort);
      region.setAttribute('data-work-tier-active', nextTier);

      const curReviewsBody = region.querySelector('[data-work-panel-body="reviews"]');
      const nextReviewsBody = nextRegion.querySelector('[data-work-panel-body="reviews"]');
      const curPostsBody = region.querySelector('[data-work-panel-body="posts"]');
      const nextPostsBody = nextRegion.querySelector('[data-work-panel-body="posts"]');
      if (curReviewsBody && nextReviewsBody && curPostsBody && nextPostsBody) {
        curReviewsBody.innerHTML = nextReviewsBody.innerHTML;
        curPostsBody.innerHTML = nextPostsBody.innerHTML;

        ['reviews', 'posts'].forEach((tabKey) => {
          const curTabEl = region.querySelector('[data-work-tab="' + tabKey + '"]');
          const nextTabEl = nextRegion.querySelector('[data-work-tab="' + tabKey + '"]');
          if (curTabEl && nextTabEl) {
            const href = nextTabEl.getAttribute('href');
            if (href) curTabEl.setAttribute('href', href);
            const curCnt = curTabEl.querySelector('[data-work-tab-count]');
            const nextCnt = nextTabEl.querySelector('[data-work-tab-count]');
            if (curCnt && nextCnt) curCnt.textContent = nextCnt.textContent;
          }
        });
        region.querySelectorAll('a[data-work-sort]').forEach((a) => {
          const key = a.getAttribute('data-work-sort') || '';
          const nextA = nextRegion.querySelector('a[data-work-sort="' + key + '"]');
          if (nextA) {
            const href = nextA.getAttribute('href');
            if (href) a.setAttribute('href', href);
          }
        });
        setWorkSortVisual(region, nextSort);
        syncWorkSortHrefs(region, preservedTab);

        region.querySelectorAll('a[data-work-tier-pill]').forEach((a) => {
          const key = a.getAttribute('data-work-tier-pill') || '';
          const nextA = nextRegion.querySelector('a[data-work-tier-pill="' + key + '"]');
          if (nextA) {
            const href = nextA.getAttribute('href');
            if (href) a.setAttribute('href', href);
            a.classList.toggle('is-zero', nextA.classList.contains('is-zero'));
            const curCnt = a.querySelector('[data-tier-count]');
            const nextCnt = nextA.querySelector('[data-tier-count]');
            if (curCnt && nextCnt) curCnt.textContent = nextCnt.textContent;
          }
        });
        setWorkTierVisual(region, nextTier);
      } else {
        region.className = nextRegion.className;
        for (const attr of ['data-work-active-tab', 'data-work-sort-active', 'data-work-tier-active']) {
          const val = nextRegion.getAttribute(attr);
          if (val !== null) region.setAttribute(attr, val);
        }
        region.innerHTML = nextRegion.innerHTML;
      }

      region.setAttribute('data-work-active-tab', preservedTab);
      region.querySelectorAll('[data-work-tab]').forEach((tabEl) => {
        const active = tabEl.getAttribute('data-work-tab') === preservedTab;
        tabEl.classList.toggle('is-active', active);
        tabEl.setAttribute('aria-selected', String(active));
      });
      region.querySelectorAll('[data-work-tab-panel]').forEach((panel) => {
        panel.hidden = panel.getAttribute('data-work-tab-panel') !== preservedTab;
      });
      applyWorkLayout(region, readWorkLayoutPref());
    };
`,
    clicks: {
      workReviews: `      const workLayoutBtn = e.target.closest('[data-work-reviews-region] [data-work-layout-btn]');
      if (workLayoutBtn) {
        e.preventDefault();
        const region = workLayoutBtn.closest('[data-work-reviews-region]');
        const mode = workLayoutBtn.getAttribute('data-work-layout-btn') === 'list' ? 'list' : 'grid';
        saveWorkLayoutPref(mode);
        applyWorkLayout(region, mode);
        if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
        return;
      }
      const workTabLink = e.target.closest('[data-work-reviews-region] [data-work-tab]');
      if (workTabLink) {
        const isPlainLeftClick =
          !e.defaultPrevented &&
          (typeof e.button !== 'number' || e.button === 0) &&
          !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
        const region = workTabLink.closest('[data-work-reviews-region]');
        if (isPlainLeftClick && region) {
          e.preventDefault();
          const nextTab = workTabLink.getAttribute('data-work-tab') === 'posts' ? 'posts' : 'reviews';
          region.setAttribute('data-work-active-tab', nextTab);
          region.querySelectorAll('[data-work-tab]').forEach((tabEl) => {
            const active = tabEl.getAttribute('data-work-tab') === nextTab;
            tabEl.classList.toggle('is-active', active);
            tabEl.setAttribute('aria-selected', String(active));
          });
          region.querySelectorAll('[data-work-tab-panel]').forEach((panel) => {
            panel.hidden = panel.getAttribute('data-work-tab-panel') !== nextTab;
          });
          syncWorkSortHrefs(region, nextTab);
          const nextHref = workTabLink.getAttribute('href');
          if (nextHref) {
            try {
              const u = new URL(nextHref, location.href);
              history.replaceState(null, '', u.pathname + u.search);
              if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
            } catch (error) {
              console.warn('[touched.page] Work tab replaceState skipped:', error);
            }
          }
          if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
          return;
        }
      }
      const workReviewFilterLink = e.target.closest(
        '[data-work-reviews-region] a[data-work-sort], [data-work-reviews-region] a[data-work-tier-pill], [data-work-reviews-region] a[data-work-tier-reset]',
      );
      if (workReviewFilterLink) {
        const isPlainLeftClick =
          !e.defaultPrevented &&
          (typeof e.button !== 'number' || e.button === 0) &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.shiftKey &&
          !e.altKey &&
          (!workReviewFilterLink.target || workReviewFilterLink.target === '_self') &&
          !workReviewFilterLink.hasAttribute('download') &&
          !workReviewFilterLink.hasAttribute('data-work-sort-guest');
        const rawHref = workReviewFilterLink.getAttribute('href') || '';
        if (isPlainLeftClick && rawHref) {
          let targetUrl = null;
          try {
            targetUrl = new URL(rawHref, location.href);
          } catch (error) {
            console.warn('[touched.page] Invalid work review filter URL:', error);
          }
          if (targetUrl && targetUrl.origin === location.origin && targetUrl.pathname === location.pathname) {
            const region = workReviewFilterLink.closest('[data-work-reviews-region]');
            if (region) {
              e.preventDefault();
              const hadInFlight = Boolean(tpWorkReviewsAbort);
              if (tpWorkReviewsAbort) {
                tpWorkReviewsAbort.abort();
                tpWorkReviewsAbort = null;
              }
              const targetRel = targetUrl.pathname + targetUrl.search;
              const currentRel = location.pathname + location.search;
              const clickedSort = workReviewFilterLink.getAttribute('data-work-sort');
              const clickedTier = workReviewFilterLink.getAttribute('data-work-tier-pill');
              const isReset = workReviewFilterLink.hasAttribute('data-work-tier-reset');
              if (!hadInFlight && targetRel === currentRel) {
                tpWorkReviewsReqSeq += 1;
                if (clickedSort) setWorkSortVisual(region, clickedSort);
                if (clickedTier) setWorkTierVisual(region, clickedTier);
                if (isReset) setWorkTierVisual(region, 'all');
                setWorkLoadingState(region, false);
                return;
              }
              const prevSort = region.getAttribute('data-work-sort-active') || 'latest';
              const prevTier = region.getAttribute('data-work-tier-active') || 'all';
              if (clickedSort) setWorkSortVisual(region, clickedSort);
              if (clickedTier) setWorkTierVisual(region, clickedTier);
              if (isReset) setWorkTierVisual(region, 'all');

              const reqSeq = ++tpWorkReviewsReqSeq;
              const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
              tpWorkReviewsAbort = ctrl;
              setWorkLoadingState(region, true);
              const savedScrollX = window.scrollX || 0;
              const savedScrollY = window.scrollY || 0;
              fetch(targetRel, {
                credentials: 'same-origin',
                headers: { accept: 'text/html', 'x-requested-with': 'fetch' },
                signal: ctrl ? ctrl.signal : undefined,
              })
                .then(async (res) => {
                  if (reqSeq !== tpWorkReviewsReqSeq) return;
                  if (!res.ok) throw new Error('HTTP ' + res.status);
                  if (res.url) {
                    const finalUrl = new URL(res.url, location.href);
                    if (finalUrl.origin !== location.origin || finalUrl.pathname !== location.pathname) {
                      location.assign(finalUrl.href);
                      return;
                    }
                  }
                  const html = await res.text();
                  if (reqSeq !== tpWorkReviewsReqSeq) return;
                  const parsed = new DOMParser().parseFromString(html, 'text/html');
                  const nextRegion = parsed.querySelector('[data-work-reviews-region]');
                  if (!nextRegion) throw new Error('Missing [data-work-reviews-region]');
                  syncWorkRegionFromNext(region, nextRegion);
                  setWorkLoadingState(region, false);
                  const activeTabNow = region.getAttribute('data-work-active-tab') === 'posts' ? 'posts' : 'reviews';
                  const finalSyncUrl = new URL(targetRel, location.href);
                  if (activeTabNow === 'posts') finalSyncUrl.searchParams.set('tab', 'posts');
                  else finalSyncUrl.searchParams.delete('tab');
                  history.replaceState(null, '', finalSyncUrl.pathname + finalSyncUrl.search);
                  if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
                  if (
                    typeof window.scrollTo === 'function' &&
                    ((window.scrollX || 0) !== savedScrollX || (window.scrollY || 0) !== savedScrollY)
                  ) {
                    window.scrollTo(savedScrollX, savedScrollY);
                  }
                  if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
                })
                .catch((error) => {
                  if (
                    reqSeq !== tpWorkReviewsReqSeq ||
                    (ctrl && ctrl.signal && ctrl.signal.aborted) ||
                    (error && error.name === 'AbortError')
                  ) {
                    return;
                  }
                  setWorkSortVisual(region, prevSort);
                  setWorkTierVisual(region, prevTier);
                  setWorkLoadingState(region, false);
                  console.warn('[touched.page] Work reviews in-place switch failed, falling back:', error);
                  location.assign(targetUrl.href);
                })
                .finally(() => {
                  if (reqSeq === tpWorkReviewsReqSeq) tpWorkReviewsAbort = null;
                });
              return;
            }
          }
        }
      }
`,
    },
    after: `    const initWorkReviewsMount = () => {
      if (tpWorkReviewsAbort) {
        try { tpWorkReviewsAbort.abort(); } catch (error) { console.warn('[touched.page] Work reviews abort fallback:', error); }
        tpWorkReviewsAbort = null;
      }
      tpWorkReviewsReqSeq += 1;
      const workRegion = document.querySelector('[data-work-reviews-region]');
      if (workRegion) applyWorkLayout(workRegion, readWorkLayoutPref());
    };
    if (typeof tpDeferInitToMount === 'undefined') initWorkReviewsMount();
`,
  };
}
