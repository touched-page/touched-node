import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';
import { NAV_SWIPE_SCRIPT } from './nav-swipe.js';
import { NAV_SCROLLBAR_SCRIPT } from './nav-scrollbar.js';
import { NAV_PILL_SCRUB_SCRIPT } from './nav-pill-scrub.js';

export function renderNavGlider(config: ClientScriptConfig): ClientScriptParts {
  const darkLabelJs = cfgJs(config, 'TP_CFG.darkLabel || ""', config.darkLabel);
  const lightLabelJs = cfgJs(config, 'TP_CFG.lightLabel || ""', config.lightLabel);
  const currentHandleJs = cfgJs(config, 'TP_CFG.currentUserHandle || ""', config.currentUserHandle || '');
  return {
    setup: `    const resolveThemeMode = (mode) => (mode === 'light' || mode === 'dark')
      ? mode
      : (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    const persistThemeCookie = (mode) => {
      try {
        if (typeof document !== 'undefined') document.cookie = 'tp_theme=' + mode + '; path=/; max-age=31536000; SameSite=Lax';
      } catch (error) { console.warn('[touched.page] Fallback:', error); }
    };
    let lastTauriThemeBridge = null;
    let lastTauriThemeValue = '';
    const syncThemeUi = () => {
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
      const currentMode = document.documentElement.getAttribute('data-theme-mode') || currentTheme;
      const schemeVal = currentTheme === 'light' ? 'only light' : 'dark';
      document.documentElement.style.colorScheme = schemeVal;
      const colorSchemeMeta = document.getElementById('tp-color-scheme-meta');
      if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', schemeVal);
      document.querySelectorAll('[data-theme-select]').forEach((sel) => {
        if (['system', 'dark', 'light'].includes(currentMode) && sel.value !== currentMode) {
          sel.value = currentMode;
          if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(sel);
        }
      });
      document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
        const label = btn.querySelector('[data-theme-label]');
        if (label) label.textContent = currentTheme === 'dark' ? ${darkLabelJs} : ${lightLabelJs};
        else btn.textContent = currentTheme === 'dark' ? ${darkLabelJs} : ${lightLabelJs};
      });
      Array.from(document.getElementsByTagName('touched-work-card')).forEach((el) => {
        el.setAttribute('theme', currentTheme);
      });
      const themeColorMeta = document.getElementById('tp-theme-color-meta');
      if (themeColorMeta) themeColorMeta.setAttribute('content', currentTheme === 'light' ? '#F4F5F8' : '#09090B');
      try {
        const nextNativeTheme = currentTheme === 'light' ? 'light' : 'dark';
        if (typeof window !== 'undefined' && window.TouchedNative && typeof window.TouchedNative.setStatusBarTheme === 'function') {
          window.TouchedNative.setStatusBarTheme(nextNativeTheme);
        }
        const tauriBridge = typeof window !== 'undefined' ? window.__TOUCHED_TAURI_BRIDGE__ : null;
        if (tauriBridge && typeof tauriBridge.setNativeTheme === 'function') {
          if (lastTauriThemeBridge !== tauriBridge || lastTauriThemeValue !== nextNativeTheme) {
            lastTauriThemeBridge = tauriBridge;
            lastTauriThemeValue = nextNativeTheme;
            Promise.resolve(tauriBridge.setNativeTheme(nextNativeTheme)).catch((err) => {
              console.warn('[touched.page] Tauri native theme sync failed:', err);
            });
          }
        }
        if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
          window.dispatchEvent(new CustomEvent('tp:theme-change', { detail: { theme: currentTheme } }));
        }
      } catch (error) { console.warn('[touched.page] Native status bar sync failed:', error); }
    };
    const applyThemeMode = (mode) => {
      const validMode = ['system', 'dark', 'light'].includes(mode) ? mode : 'dark';
      const effective = resolveThemeMode(validMode);
      document.documentElement.setAttribute('data-theme-mode', validMode);
      document.documentElement.setAttribute('data-theme', effective);
      try { localStorage.setItem('tp-theme', validMode); } catch (error) { console.warn('[touched.page] Fallback:', error); }
      persistThemeCookie(validMode);
      syncThemeUi();
    };
    const syncThemeFromStorage = () => {
      try {
        const stored = localStorage.getItem('tp-theme');
        if (stored === 'system' || stored === 'dark' || stored === 'light') {
          document.documentElement.setAttribute('data-theme-mode', stored);
          document.documentElement.setAttribute('data-theme', resolveThemeMode(stored));
          persistThemeCookie(stored);
          syncThemeUi();
        }
      } catch (error) { console.warn('[touched.page] Fallback:', error); }
    };
    if (typeof tpDeferInitToMount === 'undefined') syncThemeUi();
    if (typeof window !== 'undefined') {
      if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: light)');
        const onSchemeChange = () => {
          if ((document.documentElement.getAttribute('data-theme-mode') || 'dark') === 'system') {
            document.documentElement.setAttribute('data-theme', mq.matches ? 'light' : 'dark');
            syncThemeUi();
          }
        };
        if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSchemeChange);
      }
      window.addEventListener('pageshow', (ev) => { if (ev.persisted) syncThemeFromStorage(); });
      window.addEventListener('storage', (ev) => { if (ev.key === 'tp-theme') syncThemeFromStorage(); });
    }
    let gliderSyncRaf = 0;
    let gliderAnimatingUntil = 0;
    let gliderAnimTimer = 0;
    let gliderDeferredTimer = 0;
    let gliderMorphLocked = false;
    let gliderScrubbing = false;
    let pendingScrubFromX = null;
    let lastGliderActiveBtn = null;
    const prefersReducedNavMotion = () => Boolean(
      typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    const tpSlideCleanups = typeof WeakMap === 'function' ? new WeakMap() : null;
    if (typeof window !== 'undefined') window.__tpLastSlideMeta = null;
    const cleanupDirectionalSlide = (el) => {
      if (!el) return;
      if (tpSlideCleanups) {
        const prev = tpSlideCleanups.get(el);
        if (prev) {
          if (prev.timer) clearTimeout(prev.timer);
          if (prev.handler && typeof el.removeEventListener === 'function') {
            el.removeEventListener('animationend', prev.handler);
          }
          tpSlideCleanups.delete(el);
        }
      }
      if (el.classList) {
        el.classList.remove('tp-slide-in-right', 'tp-slide-in-left', 'tp-soft-nav-entering', 'panel-slide-right', 'panel-slide-left');
      }
    };
    const playDirectionalSlide = (el, direction, meta) => {
      if (!el) return false;
      cleanupDirectionalSlide(el);
      const extra = meta && typeof meta === 'object' ? meta : {};
      if (prefersReducedNavMotion()) {
        if (typeof window !== 'undefined') {
          window.__tpLastSlideMeta = Object.assign({ direction: 'none', reducedMotion: true, completed: true }, extra);
        }
        return false;
      }
      const dir = direction === 'right' ? 'right' : (direction === 'left' ? 'left' : 'fade');
      const cls = dir === 'right' ? 'tp-slide-in-right' : (dir === 'left' ? 'tp-slide-in-left' : 'tp-soft-nav-entering');
      const record = Object.assign({ direction: dir, className: cls, reducedMotion: false, completed: false }, extra);
      if (typeof window !== 'undefined') window.__tpLastSlideMeta = record;
      void el.offsetWidth;
      el.classList.add(cls);
      const onEnd = (ev) => {
        if (ev && ev.target !== el) return;
        record.completed = true;
        cleanupDirectionalSlide(el);
      };
      const timer = setTimeout(() => {
        record.completed = true;
        cleanupDirectionalSlide(el);
      }, 300);
      if (typeof el.addEventListener === 'function') el.addEventListener('animationend', onEnd);
      if (tpSlideCleanups) tpSlideCleanups.set(el, { timer, handler: onEnd });
      return true;
    };
    if (typeof window !== 'undefined') window.__tpPlayDirectionalSlide = playDirectionalSlide;
    const measureGliderTarget = (nav, btn) => {
      const navRect = nav && nav.getBoundingClientRect ? nav.getBoundingClientRect() : null;
      const btnRect = btn && btn.getBoundingClientRect ? btn.getBoundingClientRect() : null;
      const useRect = Boolean(navRect && btnRect && navRect.width > 0 && btnRect.width > 0);
      return {
        x: useRect ? (btnRect.left - navRect.left - (nav.clientLeft || 0)) : btn.offsetLeft,
        width: useRect ? btnRect.width : btn.offsetWidth,
      };
    };
    const isGliderAnimating = (glider) => Boolean(
      gliderScrubbing
      || gliderMorphLocked
      || (glider && (glider.classList.contains('is-stretching') || glider.classList.contains('is-animating')) && Date.now() < gliderAnimatingUntil)
      || Date.now() < gliderAnimatingUntil
    );
    const lockLiquidGliderForMorph = (durationMs) => {
      gliderMorphLocked = true;
      gliderAnimatingUntil = Math.max(gliderAnimatingUntil, Date.now() + Math.max(80, Number(durationMs || 0) || 320));
      if (gliderDeferredTimer) { clearTimeout(gliderDeferredTimer); gliderDeferredTimer = 0; }
    };
    const releaseLiquidGliderAfterMorph = (resync = true) => {
      gliderMorphLocked = false;
      gliderAnimatingUntil = 0;
      if (gliderDeferredTimer) { clearTimeout(gliderDeferredTimer); gliderDeferredTimer = 0; }
      if (resync) syncLiquidGliderPassive();
    };
    const syncLiquidGlider = (fromX = null, opts = null) => {
      const fromScrub = Boolean((opts && opts.fromScrub) || pendingScrubFromX !== null);
      let effectiveFromX = pendingScrubFromX !== null ? pendingScrubFromX : fromX;
      pendingScrubFromX = null;
      if (prefersReducedNavMotion()) effectiveFromX = null;
      if (effectiveFromX !== null && typeof window.__tpCancelPillMorph === 'function') {
        window.__tpCancelPillMorph();
      }
      const nav = document.querySelector('.header-space-tabs');
      const glider = nav ? nav.querySelector('[data-liquid-glider]') : null;
      const activeBtn = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
      if (!nav || !glider || !activeBtn) {
        if (glider) {
          glider.classList.remove('is-animating', 'is-stretching', 'is-scrubbing');
          glider.style.opacity = '0';
        }
        if (nav) nav.classList.remove('has-glider-ready', 'is-scrubbing', 'has-scrub-other');
        gliderAnimatingUntil = 0;
        lastGliderActiveBtn = null;
        try { sessionStorage.removeItem('tp-glider-x'); } catch (error) { console.warn('[touched.page] Fallback:', error); }
        return;
      }
      const metrics = measureGliderTarget(nav, activeBtn);
      const toX = metrics.x;
      const width = metrics.width;
      lastGliderActiveBtn = activeBtn;
      if (effectiveFromX === null) {
        if (gliderAnimTimer) { clearTimeout(gliderAnimTimer); gliderAnimTimer = 0; }
        gliderAnimatingUntil = 0;
        glider.classList.remove('is-animating', 'is-stretching', 'is-scrubbing');
        glider.style.width = width + 'px';
        glider.style.transform = 'translate3d(' + toX + 'px, 0, 0)';
        glider.style.opacity = '1';
        void glider.offsetWidth;
      } else {
        const animDuration = fromScrub ? 260 : 420;
        gliderAnimatingUntil = Date.now() + animDuration;
        if (gliderAnimTimer) clearTimeout(gliderAnimTimer);
        glider.classList.remove('is-scrubbing', 'is-stretching');
        glider.classList.add('is-animating');
        glider.style.opacity = '1';
        glider.style.width = width + 'px';
        if (!fromScrub && Math.abs(effectiveFromX - toX) > 2) {
          glider.style.setProperty('--glider-from-x', effectiveFromX + 'px');
          glider.style.setProperty('--glider-to-x', toX + 'px');
          void glider.offsetWidth;
          glider.classList.add('is-stretching');
        }
        glider.style.transform = 'translate3d(' + toX + 'px, 0, 0)';
        gliderAnimTimer = setTimeout(() => {
          gliderAnimTimer = 0;
          gliderAnimatingUntil = 0;
          glider.classList.remove('is-stretching');
        }, animDuration);
      }
      nav.classList.add('has-glider-ready');
      try { sessionStorage.setItem('tp-glider-x', String(toX)); } catch (error) { console.warn('[touched.page] Fallback:', error); }
    };
    const syncLiquidGliderPassive = () => {
      const nav = document.querySelector('.header-space-tabs');
      const glider = nav ? nav.querySelector('[data-liquid-glider]') : null;
      const activeBtn = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
      if (!nav || !glider || !activeBtn) return;
      if (isGliderAnimating(glider)) {
        const waitMs = Math.max(40, gliderAnimatingUntil - Date.now() + 20);
        if (gliderDeferredTimer) clearTimeout(gliderDeferredTimer);
        gliderDeferredTimer = setTimeout(() => {
          gliderDeferredTimer = 0;
          syncLiquidGliderPassive();
        }, waitMs);
        return;
      }
      const metrics = measureGliderTarget(nav, activeBtn);
      glider.style.width = metrics.width + 'px';
      glider.style.transform = 'translate3d(' + metrics.x + 'px, 0, 0)';
      glider.style.opacity = '1';
      nav.classList.add('has-glider-ready');
      lastGliderActiveBtn = activeBtn;
    };
    const scheduleLiquidGliderSync = () => {
      if (gliderSyncRaf) cancelAnimationFrame(gliderSyncRaf);
      gliderSyncRaf = requestAnimationFrame(() => {
        gliderSyncRaf = 0;
        syncLiquidGliderPassive();
      });
    };
    let gliderRo = null;
    let gliderMo = null;
    const teardownNavGliderObservers = () => {
      if (gliderRo) {
        try { gliderRo.disconnect(); } catch (error) { console.warn('[touched.page] Glider ResizeObserver disconnect fallback:', error); }
        gliderRo = null;
      }
      if (gliderMo) {
        try { gliderMo.disconnect(); } catch (error) { console.warn('[touched.page] Glider MutationObserver disconnect fallback:', error); }
        gliderMo = null;
      }
      if (gliderSyncRaf) { cancelAnimationFrame(gliderSyncRaf); gliderSyncRaf = 0; }
      if (gliderAnimTimer) { clearTimeout(gliderAnimTimer); gliderAnimTimer = 0; }
      if (gliderDeferredTimer) { clearTimeout(gliderDeferredTimer); gliderDeferredTimer = 0; }
      gliderMorphLocked = false;
      gliderScrubbing = false;
      pendingScrubFromX = null;
      gliderAnimatingUntil = 0;
    };
    window.addEventListener('load', () => syncLiquidGliderPassive());
    window.addEventListener('resize', scheduleLiquidGliderSync);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(scheduleLiquidGliderSync);
    }

    const switchSpaceTab = (target, opts) => {
      const panels = document.querySelectorAll('[data-np-tab-panel]');
      if (!panels.length) return false;
      const hasTargetPanel = Array.from(panels).some((p) => p.getAttribute('data-np-tab-panel') === target);
      if (!hasTargetPanel) return false;
      if (typeof window.__tpCancelPillMorph === 'function') window.__tpCancelPillMorph();
      const nav = document.querySelector('.header-space-tabs');
      const prevBtn = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
      const prevTab = prevBtn ? prevBtn.getAttribute('data-np-tab-btn') : null;
      const fromX = prevBtn ? measureGliderTarget(nav, prevBtn).x : null;
      const order = Array.from(document.querySelectorAll('.header-space-tabs [data-np-tab-btn]')).map((b) => b.getAttribute('data-np-tab-btn'));
      const fromIndex = prevTab ? order.indexOf(prevTab) : -1;
      const toIndex = order.indexOf(target);
      document.querySelectorAll('.header-space-tabs [data-np-tab-btn]').forEach((b) => {
        const active = b.getAttribute('data-np-tab-btn') === target;
        b.classList.toggle('is-active', active);
        if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', String(active));
      });
      syncLiquidGlider(fromX);
      panels.forEach((p) => {
        const isMatch = p.getAttribute('data-np-tab-panel') === target;
        cleanupDirectionalSlide(p);
        p.style.display = isMatch ? '' : 'none';
        if (isMatch && prevTab !== target && fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex) {
          playDirectionalSlide(p, fromIndex < toIndex ? 'right' : 'left', { fromIndex, toIndex, surface: 'local-pill' });
        }
      });
      try {
        const nextUrl = new URL(location.href);
        nextUrl.searchParams.set('tab', target);
        nextUrl.searchParams.delete('feed');
        history.replaceState(history.state, '', nextUrl.href);
        if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
      } catch (error) { console.warn('[touched.page] Fallback:', error); }
      syncHeaderSettingsHref();
      if (typeof syncExternalNodesPanelVisibility === 'function') syncExternalNodesPanelVisibility(target);
      if (typeof applyDiscoverFilters === 'function') applyDiscoverFilters();
      requestAnimationFrame(syncWebScrollbar);
      if (!(opts && opts.preserveScroll) && typeof location !== 'undefined' && location.pathname.startsWith('/articles/')) window.scrollTo({ top: 0, behavior: 'instant' });
      return true;
    };
${NAV_SCROLLBAR_SCRIPT}
    const syncHeaderSettingsHref = () => {
      const link = document.querySelector('[data-header-settings-link]');
      if (!link || typeof location === 'undefined') return;
      const isPn = Boolean(document.querySelector('[data-header-cloud-link], [data-header-lock-btn]'));
      const p = (location.pathname || '/').replace(/\\/+$/, '') || '/';
      const sp = new URLSearchParams(location.search || '');
      const tab = (sp.get('tab') || '').toLowerCase();
      const ownHandle = (${currentHandleJs}).toLowerCase();
      let nextHref = '/settings';
      if (isPn) {
        if (p === '/discover') nextHref = '/settings?from=discover';
        else if (p === '/' && tab === 'library') nextHref = '/settings?from=library';
      } else {
        if (p === '/' || p === '/discover') nextHref = '/settings?from=discover';
        else if (ownHandle && p.toLowerCase() === '/@' + encodeURIComponent(ownHandle).toLowerCase() && tab === 'library') nextHref = '/settings?from=library';
      }
      if (link.getAttribute('href') !== nextHref) link.setAttribute('href', nextHref);
    };
    const getVisiblePillTabs = () => {
      const nav = document.querySelector('.header-space-tabs');
      if (!nav || getComputedStyle(nav).display === 'none') return [];
      return Array.from(nav.querySelectorAll('.np-tab-trigger'));
    };
    const activatePillTabByElement = (targetBtn) => {
      if (!targetBtn) return false;
      if (targetBtn.hasAttribute('data-pill-return-link')) {
        targetBtn.click();
        return true;
      }
      if (targetBtn.hasAttribute('data-discover-tab-switch') || targetBtn.hasAttribute('data-work-edit-tab') || targetBtn.hasAttribute('data-ws-studio-tab')) {
        targetBtn.click();
        return true;
      }
      const npTarget = targetBtn.getAttribute('data-np-tab-btn');
      if (npTarget && document.querySelectorAll('[data-np-tab-panel]').length > 0) {
        return switchSpaceTab(npTarget);
      }
      return false;
    };

    const initNavGliderMount = (signal) => {
      teardownNavGliderObservers();
      syncHeaderSettingsHref();
      syncLiquidGlider(null);
      requestAnimationFrame(syncLiquidGliderPassive);
      const observedGliderNav = document.querySelector('.header-space-tabs');
      if (observedGliderNav) {
        if (typeof ResizeObserver !== 'undefined') {
          gliderRo = new ResizeObserver(scheduleLiquidGliderSync);
          gliderRo.observe(observedGliderNav);
          observedGliderNav.querySelectorAll('.np-tab-trigger').forEach((btn) => gliderRo.observe(btn));
        }
        if (typeof MutationObserver !== 'undefined') {
          gliderMo = new MutationObserver((records) => {
            const needsResync = records.some((rec) => {
              if (rec.target === observedGliderNav || (rec.target && rec.target.hasAttribute && (rec.target.hasAttribute('data-liquid-glider') || rec.target.hasAttribute('data-tp-pill-ghost')))) return false;
              if (rec.target && rec.target.closest && rec.target.closest('[data-tp-pill-ghost]')) return false;
              if (rec.type === 'attributes' && rec.attributeName === 'class') {
                const prevCls = String(rec.oldValue || '').split(/\\s+/).filter(Boolean);
                const nextCls = Array.from(rec.target.classList || []);
                return prevCls.includes('is-dirty') !== nextCls.includes('is-dirty');
              }
              return true;
            });
            if (needsResync) scheduleLiquidGliderSync();
          });
          gliderMo.observe(observedGliderNav, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
        }
${NAV_PILL_SCRUB_SCRIPT}      }
      if (typeof location !== 'undefined' && location.hash === '#comments' && document.querySelector('.header-space-tabs [data-np-tab-btn="comments"]')) {
        switchSpaceTab('comments');
      }
    };
    if (typeof tpDeferInitToMount === 'undefined') initNavGliderMount();

${NAV_SWIPE_SCRIPT}
`,
    clicks: {
      header: `      requestAnimationFrame(syncWebScrollbar);
      document.querySelectorAll('details[data-header-dropdown][open]').forEach((dd) => {
        if (!dd.contains(e.target)) dd.removeAttribute('open');
      });
`,
      theme: `      const themeBtn = e.target.closest('[data-theme-toggle]');
      if (themeBtn) {
        const nextTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyThemeMode(nextTheme);
        return;
      }
`,
      tabs: `      const tabBtn = e.target.closest('[data-np-tab-btn]');
      if (tabBtn) {
        const target = tabBtn.getAttribute('data-np-tab-btn');
        if (switchSpaceTab(target)) {
          e.preventDefault();
          return;
        }
        try { sessionStorage.setItem('tp-glider-x', String(tabBtn.offsetLeft)); } catch (error) { console.warn('[touched.page] Fallback:', error); }
      }
`,
    },
    after: `    document.addEventListener('change', (event) => {
      const t = event.target;
      if (!t || !t.matches) return;
      if (t.matches('[data-theme-select]')) {
        applyThemeMode(t.value);
        return;
      }
      if (t.matches('[data-hl-select]')) {
        const locale = t.value;
        if (!['zh-CN', 'zh-TW', 'ja', 'ko', 'en'].includes(locale)) return;
        try { localStorage.setItem('tp-hl', locale); } catch (error) { console.warn('[touched.page] Fallback:', error); }
        const url = new URL(location.href); url.searchParams.set('hl', locale); location.assign(url.href);
      }
    });
`,
  };
}
