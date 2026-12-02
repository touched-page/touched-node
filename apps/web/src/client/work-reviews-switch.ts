import type { ClientScriptParts } from './index.js';

export function renderWorkReviewsSwitchScript(): ClientScriptParts {
  return {
    setup: `    let tpWorkReviewsAbort = null;
    let tpWorkReviewsReqSeq = 0;
`,
    clicks: {
      workReviews: `      const workReviewFilterLink = e.target.closest(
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
                  region.classList.remove('is-loading');
                  region.removeAttribute('aria-busy');
                  region.innerHTML = nextRegion.innerHTML;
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
    after: '',
  };
}
