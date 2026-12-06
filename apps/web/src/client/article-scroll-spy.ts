import type { ClientScriptParts } from './index.js';

/**
 * Wave 60 — Continuous Post Reading Flow Scroll-Spy & Smooth Anchor Controller.
 *
 * Syncs the `正文 | 回复` Liquid-Glass Pill (desktop centered header pill + mobile
 * floating bottom dock) with scroll position on `/articles/:id` pages:
 * - Click `回复`: smooth scroll to `#comments` (header / safe-top offset) + `replaceState`
 * - Click `正文`: smooth scroll to top (`y = 0`) + `replaceState`
 * - Inline `[data-article-reply-jump]`: smooth scroll to `#comments` + focus composer
 * - Scroll-Spy (`IntersectionObserver` + RAF-throttled `scroll`): auto-glides active pill
 *   when scrolling naturally across the author card <-> `#comments` boundary, with a short
 *   click-lock during programmatic smooth scroll and hysteresis deadband to prevent flicker
 * - Deep links (`#comments`, `#comment-<id>`, `?tab=comments`) & clean Soft-Nav teardown
 */
export function renderArticleScrollSpyScript(): ClientScriptParts {
  return {
    setup: `    let articleSpyIo = null;
    let articleSpyRaf = 0;
    let articleSpyClickLockSection = '';
    let articleSpyClickLockUntil = 0;
    let articleSpyClickLockTimer = 0;
    let articleSpyFocusTimer = 0;

    const getArticleFlowRoot = () => document.querySelector('[data-article-reader-flow="with-comments"]');
    const getArticleCommentsEl = () => {
      const root = getArticleFlowRoot();
      if (!root) return null;
      return root.querySelector('#comments') || document.getElementById('comments');
    };
    const isArticleFlowPage = () => Boolean(getArticleFlowRoot() && getArticleCommentsEl());

    const clearArticleSpyClickLock = () => {
      articleSpyClickLockSection = '';
      articleSpyClickLockUntil = 0;
      if (articleSpyClickLockTimer) {
        clearTimeout(articleSpyClickLockTimer);
        articleSpyClickLockTimer = 0;
      }
    };

    const getArticleScrollOffset = () => {
      if (typeof window === 'undefined') return 16;
      const isDesktop = (window.innerWidth || 0) > 768;
      if (isDesktop) {
        const header = document.querySelector('.site-header');
        const h = header && typeof header.getBoundingClientRect === 'function' ? header.getBoundingClientRect().height : 0;
        return Math.round((h > 0 ? h : 62) + 20);
      }
      let safeTop = 0;
      try {
        const raw = getComputedStyle(document.documentElement).getPropertyValue('--tp-safe-top') || '';
        const parsed = parseFloat(raw);
        if (Number.isFinite(parsed) && parsed > 0) safeTop = parsed;
      } catch (error) {
        console.warn('[touched.page] Safe-top offset read skipped:', error);
      }
      return Math.round(safeTop + 16);
    };

    const syncArticleSectionUrl = (section) => {
      if (typeof history === 'undefined' || typeof history.replaceState !== 'function' || typeof location === 'undefined') return;
      try {
        const nextUrl = new URL(location.href);
        nextUrl.searchParams.delete('tab');
        if (section === 'comments') {
          nextUrl.hash = '#comments';
        } else if (nextUrl.hash === '#comments' || nextUrl.hash === '#essay-top' || nextUrl.hash.startsWith('#comment-')) {
          nextUrl.hash = '';
        }
        const rel = nextUrl.pathname + nextUrl.search + nextUrl.hash;
        if (rel !== location.pathname + location.search + location.hash) {
          history.replaceState(history.state, '', rel);
          if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
        }
      } catch (error) {
        console.warn('[touched.page] Article section URL sync skipped:', error);
      }
    };

    const setArticleSectionPill = (section, opts) => {
      const target = section === 'comments' ? 'comments' : 'article';
      const o = opts || {};
      const nav = document.querySelector('.header-space-tabs');
      if (!nav) return false;
      const buttons = Array.from(nav.querySelectorAll('[data-article-section-link]'));
      if (buttons.length < 2) return false;
      const prevBtn = nav.querySelector('.np-tab-trigger.is-active');
      const prevSection = prevBtn ? prevBtn.getAttribute('data-article-section-link') : '';

      if (typeof o.lockMs === 'number' && o.lockMs > 0) {
        articleSpyClickLockSection = target;
        articleSpyClickLockUntil = Date.now() + o.lockMs;
        if (articleSpyClickLockTimer) clearTimeout(articleSpyClickLockTimer);
        articleSpyClickLockTimer = setTimeout(() => {
          articleSpyClickLockTimer = 0;
          articleSpyClickLockSection = '';
          articleSpyClickLockUntil = 0;
          evaluateArticleScrollSpy();
        }, o.lockMs + 40);
      }

      const fromX =
        o.animate !== false && prevBtn && prevSection !== target && typeof measureGliderTarget === 'function'
          ? measureGliderTarget(nav, prevBtn).x
          : null;

      buttons.forEach((btn) => {
        const isActive = btn.getAttribute('data-article-section-link') === target;
        btn.classList.toggle('is-active', isActive);
        if (isActive) btn.setAttribute('aria-current', 'location');
        else btn.removeAttribute('aria-current');
      });

      const tocCommentsLink = document.querySelector('.essay-toc-comments-link');
      if (tocCommentsLink) {
        const inComments = target === 'comments';
        tocCommentsLink.classList.toggle('is-active', inComments);
        if (inComments) {
          document.querySelectorAll('[data-toc-link]').forEach((el) => el.classList.remove('is-active'));
        } else if (typeof syncEssayTocScrollSpy === 'function') {
          syncEssayTocScrollSpy();
        }
      }

      if (prevSection !== target && typeof syncLiquidGlider === 'function') {
        syncLiquidGlider(fromX);
      }
      if (o.syncUrl) syncArticleSectionUrl(target);
      return true;
    };

    const focusArticleReplyComposer = () => {
      const commentsEl = getArticleCommentsEl();
      if (!commentsEl) return;
      const form = commentsEl.querySelector('form[data-inline-reply-form]');
      if (!form) return;
      if (
        typeof hasLiveCommentStage === 'function' &&
        hasLiveCommentStage(form) &&
        typeof getEffectiveCommentMode === 'function' &&
        getEffectiveCommentMode(form) === 'live' &&
        typeof ensureCommentTiptapMounted === 'function'
      ) {
        void ensureCommentTiptapMounted(form, { focus: true });
        return;
      }
      const input = typeof getCommentInputEl === 'function' ? getCommentInputEl(form) : form.querySelector('textarea[name="content"]');
      if (input && typeof input.focus === 'function') {
        try {
          input.focus({ preventScroll: true });
        } catch (error) {
          console.warn('[touched.page] Composer focus fallback:', error);
          input.focus();
        }
      }
    };

    const scrollToArticleSection = (section, opts) => {
      if (!isArticleFlowPage()) return false;
      const target = section === 'comments' ? 'comments' : 'article';
      const o = opts || {};
      const reduced = typeof prefersReducedNavMotion === 'function' ? prefersReducedNavMotion() : false;
      const behavior = o.behavior || (reduced ? 'auto' : 'smooth');
      const lockMs = typeof o.lockMs === 'number' ? o.lockMs : (behavior === 'smooth' ? 1200 : 260);
      setArticleSectionPill(target, { animate: o.animate !== false, lockMs, syncUrl: Boolean(o.syncUrl) });

      if (articleSpyFocusTimer) {
        clearTimeout(articleSpyFocusTimer);
        articleSpyFocusTimer = 0;
      }

      if (target === 'article') {
        if (typeof window.scrollTo === 'function') {
          try { window.scrollTo({ top: 0, behavior }); }
          catch (error) { console.warn('[touched.page] Article scroll top fallback:', error); window.scrollTo(0, 0); }
        }
        return true;
      }

      const commentsEl = getArticleCommentsEl();
      if (!commentsEl) return false;
      const docEl = document.documentElement;
      const vh = window.innerHeight || (docEl ? docEl.clientHeight : 700) || 700;
      const scrollY = Math.max(0, window.scrollY || 0);
      const maxScroll = Math.max(0, (docEl ? docEl.scrollHeight : 0) - vh);
      const rectTop = typeof commentsEl.getBoundingClientRect === 'function' ? commentsEl.getBoundingClientRect().top : 0;
      const rawTop = Math.max(0, Math.round(rectTop + scrollY - getArticleScrollOffset()));
      const targetTop = maxScroll > 0 ? Math.min(rawTop, maxScroll) : rawTop;
      const dist = Math.abs(targetTop - scrollY);

      if (typeof window.scrollTo === 'function') {
        try { window.scrollTo({ top: targetTop, behavior }); }
        catch (error) { console.warn('[touched.page] Comments scroll fallback:', error); window.scrollTo(0, targetTop); }
      } else if (typeof commentsEl.scrollIntoView === 'function') {
        commentsEl.scrollIntoView({ behavior, block: 'start' });
      }

      if (o.focusComposer) {
        const delay = behavior === 'smooth' && dist > 24 ? 360 : 20;
        articleSpyFocusTimer = setTimeout(() => {
          articleSpyFocusTimer = 0;
          focusArticleReplyComposer();
        }, delay);
      }
      return true;
    };

    const computeArticleSpySection = () => {
      const commentsEl = getArticleCommentsEl();
      if (!commentsEl || typeof commentsEl.getBoundingClientRect !== 'function') return 'article';
      const docEl = document.documentElement;
      const vh = window.innerHeight || (docEl ? docEl.clientHeight : 700) || 700;
      const scrollY = Math.max(0, window.scrollY || 0);
      if (scrollY <= 12) return 'article';
      const maxScroll = Math.max(0, (docEl ? docEl.scrollHeight : 0) - vh);
      const rect = commentsEl.getBoundingClientRect();
      const offset = getArticleScrollOffset();
      const enterLine = Math.max(offset + 24, vh * 0.42);
      const exitLine = Math.max(offset + 56, vh * 0.48);
      const atBottomIntoComments = maxScroll > 24 && scrollY >= maxScroll - 16 && rect.top < vh * 0.78;
      const activeBtn = document.querySelector('.header-space-tabs .np-tab-trigger.is-active');
      const current = activeBtn ? activeBtn.getAttribute('data-article-section-link') : 'article';
      if (current === 'comments') {
        return rect.top <= exitLine || atBottomIntoComments ? 'comments' : 'article';
      }
      return rect.top <= enterLine || atBottomIntoComments ? 'comments' : 'article';
    };

    const evaluateArticleScrollSpy = () => {
      if (!isArticleFlowPage()) return;
      if (articleSpyClickLockSection && Date.now() < articleSpyClickLockUntil) {
        return;
      }
      if (articleSpyClickLockSection) clearArticleSpyClickLock();
      const next = computeArticleSpySection();
      setArticleSectionPill(next, { animate: true, syncUrl: false });
    };

    const scheduleArticleScrollSpy = () => {
      if (articleSpyRaf) return;
      articleSpyRaf = requestAnimationFrame(() => {
        articleSpyRaf = 0;
        evaluateArticleScrollSpy();
      });
    };

    const teardownArticleScrollSpy = () => {
      if (articleSpyIo) {
        try { articleSpyIo.disconnect(); } catch (error) { console.warn('[touched.page] Article scroll-spy disconnect fallback:', error); }
        articleSpyIo = null;
      }
      if (articleSpyRaf) {
        cancelAnimationFrame(articleSpyRaf);
        articleSpyRaf = 0;
      }
      if (articleSpyFocusTimer) {
        clearTimeout(articleSpyFocusTimer);
        articleSpyFocusTimer = 0;
      }
      clearArticleSpyClickLock();
    };

    const initArticleScrollSpyMount = (signal) => {
      teardownArticleScrollSpy();
      if (!isArticleFlowPage()) return;
      const commentsEl = getArticleCommentsEl();
      if (!commentsEl) return;

      const passiveOpt = signal ? { passive: true, signal } : { passive: true };
      const keyOpt = signal ? { passive: true, signal } : { passive: true };
      const onManualScrollIntent = () => {
        if (articleSpyClickLockSection) clearArticleSpyClickLock();
      };

      window.addEventListener('scroll', scheduleArticleScrollSpy, passiveOpt);
      window.addEventListener('scrollend', () => {
        if (articleSpyClickLockSection) {
          clearArticleSpyClickLock();
          evaluateArticleScrollSpy();
        }
      }, passiveOpt);
      window.addEventListener('resize', scheduleArticleScrollSpy, passiveOpt);
      window.addEventListener('wheel', onManualScrollIntent, passiveOpt);
      window.addEventListener('touchmove', onManualScrollIntent, passiveOpt);
      window.addEventListener('keydown', (ev) => {
        if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', ' ', 'Home', 'End'].includes(ev.key)) {
          onManualScrollIntent();
        }
      }, keyOpt);
      window.addEventListener('hashchange', () => {
        if (!isArticleFlowPage()) return;
        const h = location.hash || '';
        if (h === '#comments') scrollToArticleSection('comments', { syncUrl: false });
        else if (h === '#essay-top') scrollToArticleSection('article', { syncUrl: false });
      }, signal ? { signal } : undefined);

      if (typeof IntersectionObserver !== 'undefined') {
        articleSpyIo = new IntersectionObserver(() => {
          scheduleArticleScrollSpy();
        }, {
          rootMargin: '0px 0px -35% 0px',
          threshold: [0, 0.05, 0.15, 0.3, 0.5, 0.75, 1],
        });
        articleSpyIo.observe(commentsEl);
      }

      const hash = typeof location !== 'undefined' ? (location.hash || '') : '';
      const tabParam = typeof location !== 'undefined' ? (new URLSearchParams(location.search || '').get('tab') || '') : '';
      if (hash.startsWith('#comment-')) {
        setArticleSectionPill('comments', { animate: false, lockMs: 1100, syncUrl: false });
      } else if (hash === '#comments' || tabParam === 'comments') {
        scrollToArticleSection('comments', { behavior: 'auto', animate: false, lockMs: 360, syncUrl: false });
        requestAnimationFrame(() => {
          if (isArticleFlowPage()) {
            scrollToArticleSection('comments', { behavior: 'auto', animate: false, lockMs: 320, syncUrl: false });
          }
        });
      } else {
        evaluateArticleScrollSpy();
      }
    };

    if (typeof window !== 'undefined') {
      window.__tpSetArticleSectionPill = setArticleSectionPill;
      window.__tpScrollToArticleSection = scrollToArticleSection;
      window.__tpSyncArticleScrollSpy = evaluateArticleScrollSpy;
      window.__tpTeardownArticleScrollSpy = teardownArticleScrollSpy;
      window.__tpInitArticleScrollSpyMount = initArticleScrollSpyMount;
    }
    if (typeof tpDeferInitToMount === 'undefined') initArticleScrollSpyMount();
`,
    clicks: {
      articleScrollSpy: `      const articleSectionLink = e.target.closest('[data-article-section-link]');
      if (articleSectionLink && isArticleFlowPage()) {
        const targetSection = articleSectionLink.getAttribute('data-article-section-link');
        if (targetSection === 'article' || targetSection === 'comments') {
          e.preventDefault();
          const focusComposer = articleSectionLink.hasAttribute('data-article-reply-jump');
          scrollToArticleSection(targetSection, { syncUrl: true, focusComposer });
          return;
        }
      }
`,
    },
    after: '',
  };
}
