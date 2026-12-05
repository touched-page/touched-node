/**
 * Shared smart-sticky scroll controller & virtual-keyboard dock controller for mobile (`<= 768px`):
 * - Smart-sticky topbars: Home `/`, Mobile `库` (`.tp-mobile-toolbar`), Mobile `随笔` (`.tp-mobile-toolbar`)
 * - Mirrors mobile Home `/` search input <-> desktop `#np-discover-search`
 * - Hides the fixed mobile bottom floating dock (`.site-header`) whenever a text-entry control is
 *   focused or `window.visualViewport` shrinks for the soft keyboard (`tp-kbd-open`), preventing
 *   dock overlap over comment composers and inputs.
 * Bound once globally via delegation + idempotent `window.__tpMountMobileSticky()` for soft-nav.
 */
export function renderMobileSmartStickyScript(): string {
  return `    (() => {
      const bars = () => Array.from(document.querySelectorAll('[data-mobile-smart-sticky]'));
      const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 768px)') : null;
      const NON_TEXT_INPUT_TYPES = new Set([
        'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color', 'hidden', 'image',
      ]);
      let lastY = window.scrollY || 0;
      let rafPending = false;
      let kbdBlurTimer = null;

      const isMobileViewport = () => (mq ? mq.matches : window.innerWidth <= 768);

      const isTextEditableElement = (el) => {
        if (!el || el.nodeType !== 1) return false;
        if (el.disabled || el.readOnly) return false;
        const tag = (el.tagName || '').toUpperCase();
        if (tag === 'TEXTAREA') return true;
        if (tag === 'INPUT') {
          const type = String(el.getAttribute('type') || el.type || 'text').toLowerCase();
          return !NON_TEXT_INPUT_TYPES.has(type);
        }
        const ce = el.getAttribute ? el.getAttribute('contenteditable') : null;
        if (ce !== null && String(ce).toLowerCase() === 'false') return false;
        const closestCe = el.closest ? el.closest('[contenteditable]') : null;
        if (closestCe) {
          const closestVal = String(closestCe.getAttribute('contenteditable') || '').toLowerCase();
          if (closestVal === 'false') return false;
          if (closestVal === '' || closestVal === 'true' || closestVal === 'plaintext-only') return true;
        }
        if (el.isContentEditable) return true;
        const prose = el.closest ? el.closest('.ProseMirror') : null;
        if (prose) {
          const proseCe = prose.getAttribute ? prose.getAttribute('contenteditable') : null;
          if (proseCe === null || String(proseCe).toLowerCase() !== 'false') return true;
        }
        return false;
      };

      const isVisualKeyboardOpen = () => {
        const vv = window.visualViewport;
        if (!vv || !window.innerHeight) return false;
        return vv.height < window.innerHeight * 0.78;
      };

      const setKeyboardDockClass = (open) => {
        document.documentElement.classList.toggle('tp-kbd-open', open);
        if (document.body) document.body.classList.toggle('tp-kbd-open', open);
      };

      const syncKeyboardDockState = () => {
        const mobile = isMobileViewport();
        const open = mobile && (isTextEditableElement(document.activeElement) || isVisualKeyboardOpen());
        setKeyboardDockClass(open);
        return open;
      };

      const ensureActiveComposerVisible = () => {
        const active = document.activeElement;
        if (!isMobileViewport() || !isTextEditableElement(active)) return;
        const target =
          (active.closest && active.closest('.tp-article-reply-form, .tp-comment-composer-box, .tp-comment-live-stage, .ProseMirror')) || active;
        if (target && typeof target.scrollIntoView === 'function') {
          const reduced =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          try {
            target.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
          } catch (error) {
            console.warn('[touched.page] Composer scrollIntoView fallback:', error);
            target.scrollIntoView(false);
          }
        }
      };

      const isBarLocked = (bar) => {
        if (!bar) return false;
        const active = document.activeElement;
        if (active && active !== document.body && bar.contains(active) && isTextEditableElement(active)) {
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
        if (!isMobileViewport()) {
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
        syncKeyboardDockState();
        if (bars().length) requestAnimationFrame(syncSmartSticky);
      }, { passive: true });
      if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
        window.visualViewport.addEventListener('resize', () => {
          const open = syncKeyboardDockState();
          if (open && isVisualKeyboardOpen()) {
            requestAnimationFrame(ensureActiveComposerVisible);
          }
        }, { passive: true });
      }
      document.addEventListener('focusin', (e) => {
        if (kbdBlurTimer) {
          clearTimeout(kbdBlurTimer);
          kbdBlurTimer = null;
        }
        syncKeyboardDockState();
        const bar = e.target && e.target.closest ? e.target.closest('[data-mobile-smart-sticky]') : null;
        if (bar) bar.classList.remove('is-sticky-hidden');
      });
      document.addEventListener('focusout', () => {
        if (kbdBlurTimer) clearTimeout(kbdBlurTimer);
        kbdBlurTimer = setTimeout(() => {
          kbdBlurTimer = null;
          syncKeyboardDockState();
        }, 60);
      });
      document.addEventListener('click', (e) => {
        const bar = e.target && e.target.closest ? e.target.closest('[data-mobile-smart-sticky]') : null;
        if (bar) requestAnimationFrame(() => { if (isBarLocked(bar)) bar.classList.remove('is-sticky-hidden'); });
      });
      document.addEventListener('input', (e) => {
        const t = e.target;
        if (!t || !t.matches) return;
        if (t.matches('[data-discover-search-mob]')) {
          const deskSearch = document.getElementById('np-discover-search');
          if (deskSearch && deskSearch.value !== t.value) deskSearch.value = t.value;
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
        syncKeyboardDockState();
      };
      if (typeof window !== 'undefined') window.__tpMountMobileSticky = mountMobileSticky;
      if (typeof tpDeferInitToMount === 'undefined') mountMobileSticky();
    })();
`;
}
