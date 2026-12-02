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
          !workReviewFilterLink.hasAttribute('download');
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
              if (tpWorkReviewsAbort) {
                tpWorkReviewsAbort.abort();
                tpWorkReviewsAbort = null;
              }
              const targetRel = targetUrl.pathname + targetUrl.search;
              const currentRel = location.pathname + location.search;
              if (targetRel === currentRel) {
                tpWorkReviewsReqSeq += 1;
                region.classList.remove('is-loading');
                region.removeAttribute('aria-busy');
                return;
              }
              const reqSeq = ++tpWorkReviewsReqSeq;
              const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
              tpWorkReviewsAbort = ctrl;
              region.classList.add('is-loading');
              region.setAttribute('aria-busy', 'true');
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
                  region.className = nextRegion.className;
                  for (const attr of ['data-work-active-tab', 'data-work-sort-active', 'data-work-tier-active']) {
                    const val = nextRegion.getAttribute(attr);
                    if (val !== null) region.setAttribute(attr, val);
                  }
                  region.classList.remove('is-loading');
                  region.removeAttribute('aria-busy');
                  region.innerHTML = nextRegion.innerHTML;
                  applyWorkLayout(region, readWorkLayoutPref());
                  history.replaceState(null, '', targetRel);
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
                  region.classList.remove('is-loading');
                  region.removeAttribute('aria-busy');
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
    after: `    (() => {
      const workRegion = document.querySelector('[data-work-reviews-region]');
      if (workRegion) applyWorkLayout(workRegion, readWorkLayoutPref());
    })();
`,
  };
}
