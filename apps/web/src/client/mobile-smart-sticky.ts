/**
 * Shared smart-sticky scroll controller for mobile topbars (`<= 768px`):
 * - Mobile Home `/` (search + filter bar)
 * - Mobile `库` (`.tp-mobile-toolbar`)
 * - Mobile `随笔` (`.tp-mobile-toolbar`)
 * Also mirrors mobile Home `/` search input <-> desktop `#np-discover-search`.
 * Bound once globally via delegation + idempotent `window.__tpMountMobileSticky()` for soft-nav.
 */
export function renderMobileSmartStickyScript(): string {
  return `    (() => {
      const bars = () => Array.from(document.querySelectorAll('[data-mobile-smart-sticky]'));
      const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 768px)') : null;
      let lastY = window.scrollY || 0;
      let rafPending = false;

      const isBarLocked = (bar) => {
        if (!bar) return false;
        const active = document.activeElement;
        if (active && active !== document.body && bar.contains(active) && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
          return true;
        }
        return Boolean(
          bar.querySelector(
            '[aria-expanded="true"], .is-open, .pn-filter-popover:not([hidden]), .tp-mob-more-popover:not([hidden])',
          ),
        );
      };

      const revealAll = () => {
        bars().forEach((bar) => bar.classList.remove('is-sticky-hidden', 'is-sticky-stuck'));
      };

      const syncSmartSticky = () => {
        rafPending = false;
        const list = bars();
        const y = Math.max(0, window.scrollY || 0);
        if (!list.length) {
          lastY = y;
          return;
        }
        const isMob = mq ? mq.matches : window.innerWidth <= 768;
        if (!isMob) {
          list.forEach((bar) => {
            bar.classList.remove('is-sticky-hidden', 'is-sticky-stuck');
          });
          lastY = y;
          return;
        }
        const delta = y - lastY;
        list.forEach((bar) => {
          bar.classList.toggle('is-sticky-stuck', y > 8);
          if (y <= 56 || isBarLocked(bar)) {
            bar.classList.remove('is-sticky-hidden');
          } else if (delta > 10) {
            bar.classList.add('is-sticky-hidden');
          } else if (delta < -6) {
            bar.classList.remove('is-sticky-hidden');
          }
        });
        lastY = y;
      };

      const syncClearBtns = (val) => {
        document.querySelectorAll('[data-discover-search-clear]').forEach((btn) => {
          btn.hidden = !String(val || '').trim();
        });
      };

      window.addEventListener(
        'scroll',
        () => {
          if (rafPending || !bars().length) return;
          rafPending = true;
          requestAnimationFrame(syncSmartSticky);
        },
        { passive: true },
      );
      window.addEventListener('resize', () => {
        if (bars().length) requestAnimationFrame(syncSmartSticky);
      }, { passive: true });
      document.addEventListener('focusin', (e) => {
        const bar = e.target && e.target.closest ? e.target.closest('[data-mobile-smart-sticky]') : null;
        if (bar) bar.classList.remove('is-sticky-hidden');
      });
      document.addEventListener('click', (e) => {
        const bar = e.target && e.target.closest ? e.target.closest('[data-mobile-smart-sticky]') : null;
        if (bar) requestAnimationFrame(() => { if (isBarLocked(bar)) bar.classList.remove('is-sticky-hidden'); });
        if (e.target && e.target.closest && e.target.closest('[data-discover-search-clear], [data-discover-search-reset]')) {
          const mobSearch = document.querySelector('[data-discover-search-mob]');
          if (mobSearch) mobSearch.value = '';
          syncClearBtns('');
        }
      });
      document.addEventListener('input', (e) => {
        const t = e.target;
        if (!t || !t.matches) return;
        if (t.matches('[data-discover-search-mob]')) {
          const deskSearch = document.getElementById('np-discover-search');
          if (deskSearch && deskSearch.value !== t.value) {
            deskSearch.value = t.value;
            deskSearch.dispatchEvent(new Event('input', { bubbles: true }));
          }
          syncClearBtns(t.value);
        } else if (t.id === 'np-discover-search') {
          const mobSearch = document.querySelector('[data-discover-search-mob]');
          if (mobSearch && mobSearch.value !== t.value) mobSearch.value = t.value;
          syncClearBtns(t.value);
        }
      });

      const mountMobileSticky = () => {
        lastY = Math.max(0, window.scrollY || 0);
        revealAll();
      };
      if (typeof window !== 'undefined') window.__tpMountMobileSticky = mountMobileSticky;
      if (typeof tpDeferInitToMount === 'undefined') mountMobileSticky();
    })();
`;
}
