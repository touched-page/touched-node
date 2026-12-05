export function renderPwaInstallScript(): string {
  return `
    (() => {
      if (typeof window === 'undefined') return;

      const isNativeShell = () => Boolean(
        (window.TouchedNative && window.TouchedNative.isNativeShell === true)
        || (window.__TOUCHED_TAURI_BRIDGE__ && typeof window.__TOUCHED_TAURI_BRIDGE__ === 'object'),
      );
      const isStandaloneMode = () => Boolean(
        isNativeShell()
        || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
        || window.navigator?.standalone === true,
      );
      const isIosDevice = () => {
        const ua = navigator.userAgent || '';
        return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
      };

      if ('serviceWorker' in navigator && window.isSecureContext !== false) {
        const registerSw = () => {
          navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => {
            console.warn('[touched.page] ServiceWorker registration failed:', err);
          });
        };
        if (document.readyState === 'complete') registerSw();
        else window.addEventListener('load', registerSw, { once: true });
      }

      const clearRuntimeSwCache = () => {
        try {
          if (navigator.serviceWorker?.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'TP_CLEAR_RUNTIME_CACHE' });
          }
        } catch (err) {
          console.warn('[touched.page] ServiceWorker logout cleanup message failed:', err);
        }
      };

      document.addEventListener('submit', (ev) => {
        const form = ev.target && ev.target.closest ? ev.target.closest('form') : null;
        if (!form) return;
        const action = form.getAttribute('action') || '';
        if (action === '/api/auth/logout' || action === '/auth/logout') {
          clearRuntimeSwCache();
        }
      }, true);

      let deferredInstallPrompt = null;

      const syncPwaInstallUi = () => {
        const standalone = isStandaloneMode();
        const headerScope = document.querySelector('header.site-header') || document;
        const pwaSec = document.getElementById('pwa-install') || (location.pathname === '/settings' ? document.querySelector('[data-pwa-install-section]') : null);
        if (pwaSec && pwaSec.hasAttribute('data-pwa-install-section')) pwaSec.hidden = standalone;
        headerScope.querySelectorAll('[data-pwa-install-menu-item]').forEach((item) => {
          item.hidden = standalone || !deferredInstallPrompt;
        });
        const canSwitchServer = Boolean(
          isNativeShell() && typeof window.TouchedNative?.openServerSwitcher === 'function',
        );
        headerScope.querySelectorAll('[data-native-server-switcher]').forEach((item) => {
          item.hidden = !canSwitchServer;
        });
      };

      window.addEventListener('beforeinstallprompt', (ev) => {
        ev.preventDefault();
        deferredInstallPrompt = ev;
        syncPwaInstallUi();
      });

      window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        document.querySelectorAll('[data-pwa-install-done]').forEach((el) => { el.hidden = false; });
        document.querySelectorAll('[data-pwa-install-tip]').forEach((el) => { el.hidden = true; });
        document.querySelectorAll('[data-pwa-install-btn][aria-controls]').forEach((el) => { el.setAttribute('aria-expanded', 'false'); });
        syncPwaInstallUi();
      });

      if (window.matchMedia) {
        const mqStandalone = window.matchMedia('(display-mode: standalone)');
        if (typeof mqStandalone.addEventListener === 'function') {
          mqStandalone.addEventListener('change', syncPwaInstallUi);
        }
      }

      document.addEventListener('click', async (ev) => {
        const switchBtn = ev.target && ev.target.closest ? ev.target.closest('[data-native-server-switcher]') : null;
        if (switchBtn) {
          ev.preventDefault();
          try {
            window.TouchedNative?.openServerSwitcher?.();
          } catch (err) {
            console.warn('[touched.page] Native server switcher unavailable:', err);
          }
          return;
        }
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-pwa-install-btn]') : null;
        if (!btn) return;
        ev.preventDefault();
        if (deferredInstallPrompt) {
          const promptEvent = deferredInstallPrompt;
          deferredInstallPrompt = null;
          try {
            await promptEvent.prompt();
            await promptEvent.userChoice;
          } catch (err) {
            console.warn('[touched.page] Install prompt declined or unavailable:', err);
          }
          syncPwaInstallUi();
          return;
        }
        const section = btn.closest('[data-pwa-install-section]');
        const tip = section ? section.querySelector('[data-pwa-install-tip]') : null;
        if (tip) {
          const text = isIosDevice()
            ? (tip.getAttribute('data-ios-tip') || '')
            : (tip.getAttribute('data-browser-tip') || '');
          if (text) tip.textContent = text;
          tip.hidden = !tip.hidden;
          btn.setAttribute('aria-expanded', String(!tip.hidden));
        }
      });

      if (typeof window !== 'undefined') window.__tpSyncPwaInstallUi = syncPwaInstallUi;
      if (typeof tpDeferInitToMount === 'undefined') syncPwaInstallUi();
    })();
`;
}
