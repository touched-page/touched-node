export function buildAndroidOAuthUrl(
  href: string,
  origin: string,
  returnTo = '',
  inviteCode = '',
): string {
  const url = new URL(href || '/api/auth/oauth/google/start', origin);
  url.searchParams.set('app', 'android');
  if (returnTo && !url.searchParams.get('returnTo')) {
    url.searchParams.set('returnTo', returnTo);
  }
  if (inviteCode && !url.searchParams.get('invite')) {
    url.searchParams.set('invite', inviteCode);
  }
  return url.toString();
}

export function renderAuthNativeScript(): string {
  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const buildAndroidOAuthUrl = (href, returnTo, inviteCode) => {
        const origin = (window.location && window.location.origin) ? window.location.origin : 'https://touched.page';
        const url = new URL(href || '/api/auth/oauth/google/start', origin);
        url.searchParams.set('app', 'android');
        if (returnTo && !url.searchParams.get('returnTo')) url.searchParams.set('returnTo', returnTo);
        if (inviteCode && !url.searchParams.get('invite')) url.searchParams.set('invite', inviteCode);
        return url.toString();
      };

      let pendingGoogleBtn = null;
      let pendingGoogleHref = '/api/auth/oauth/google/start';
      let pendingReturnTo = '';
      let pendingInviteCode = '';

      const clearPendingGoogleBtn = () => {
        if (pendingGoogleBtn) {
          if (pendingGoogleBtn.dataset) delete pendingGoogleBtn.dataset.busy;
          pendingGoogleBtn.removeAttribute('aria-disabled');
          pendingGoogleBtn = null;
        }
      };

      const launchCustomTabOrFallback = (href, returnTo, inviteCode) => {
        const native = window.TouchedNative;
        if (native && typeof native.openOAuthCustomTab === 'function') {
          native.openOAuthCustomTab(buildAndroidOAuthUrl(href, returnTo, inviteCode));
          return;
        }
        if (window.location && typeof window.location.assign === 'function') {
          window.location.assign(href || '/api/auth/oauth/google/start');
        }
      };

      const emitAuthError = (errorCode) => {
        const code = String(errorCode || 'oauth_error').trim() || 'oauth_error';
        if ((code === 'signup_closed' || code === 'provider_unavailable') && window.location && typeof window.location.assign === 'function') {
          window.location.assign('/login?error=' + encodeURIComponent(code));
          return;
        }
        const stack = document.querySelector('[data-oauth-stack]');
        const msg = (stack && stack.getAttribute('data-oauth-error-msg')) || '';
        const toastFn = typeof showToast === 'function'
          ? showToast
          : (typeof window.tpShowToast === 'function' ? window.tpShowToast : null);
        if (toastFn && msg) {
          toastFn({ message: msg, tone: 'error' });
          return;
        }
        if (window.location && typeof window.location.assign === 'function') {
          window.location.assign('/login?error=' + encodeURIComponent(code));
        }
      };

      const handleAndroidGoogleResult = async (raw) => {
        const href = pendingGoogleHref || '/api/auth/oauth/google/start';
        const returnTo = pendingReturnTo;
        const inviteCode = pendingInviteCode;

        let res = raw;
        if (typeof raw === 'string') {
          try {
            res = JSON.parse(raw);
          } catch (error) {
            console.warn('[touched.page] Invalid Android Google auth result JSON:', error);
            res = { fallback: true };
          }
        }
        if (!res || typeof res !== 'object') res = { fallback: true };

        if (typeof res.idToken === 'string' && res.idToken.trim()) {
          const idToken = res.idToken.trim();
          const fetchFn = typeof fetch === 'function' ? fetch : window.fetch.bind(window);
          try {
            const payload = { idToken };
            if (inviteCode) payload.inviteCode = inviteCode;
            if (returnTo) payload.returnTo = returnTo;
            const resp = await fetchFn('/api/auth/oauth/google/native', {
              method: 'POST',
              credentials: 'same-origin',
              headers: {
                'content-type': 'application/json',
                accept: 'application/json',
              },
              body: JSON.stringify(payload),
            });
            const data = await resp.json().catch((error) => {
              console.warn('[touched.page] Non-JSON Google native auth response:', error);
              return null;
            });
            if (resp.ok && data && data.ok && typeof data.redirectTo === 'string' && data.redirectTo) {
              clearPendingGoogleBtn();
              if (window.location && typeof window.location.assign === 'function') {
                window.location.assign(data.redirectTo);
              }
              return;
            }
            clearPendingGoogleBtn();
            emitAuthError(data && typeof data.error === 'string' ? data.error : 'oauth_error');
            return;
          } catch (error) {
            console.warn('[touched.page] Google native auth request failed:', error);
            clearPendingGoogleBtn();
            emitAuthError('oauth_error');
            return;
          }
        }

        clearPendingGoogleBtn();
        if (res.cancelled) return;
        launchCustomTabOrFallback('/api/auth/oauth/google/start', returnTo, inviteCode);
      };

      window.__touchedAndroidGoogleResult = handleAndroidGoogleResult;

      document.addEventListener('click', (e) => {
        if (e.defaultPrevented) return;
        if (typeof e.button === 'number' && e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

        const link = e.target && e.target.closest ? e.target.closest('a[data-oauth-provider]') : null;
        if (!link) return;

        const provider = (link.getAttribute('data-oauth-provider') || '').trim().toLowerCase();
        if (!provider) return;

        const stack = link.closest('[data-oauth-stack]');
        const href = link.getAttribute('href') || ('/api/auth/oauth/' + encodeURIComponent(provider) + '/start');
        let returnTo = link.getAttribute('data-oauth-return-to') || (stack && stack.getAttribute('data-oauth-return-to')) || '';
        let inviteCode = link.getAttribute('data-oauth-invite') || (stack && stack.getAttribute('data-oauth-invite')) || '';
        try {
          const origin = (window.location && window.location.origin) ? window.location.origin : 'https://touched.page';
          const parsedHref = new URL(href, origin);
          if (!returnTo) returnTo = parsedHref.searchParams.get('returnTo') || '';
          if (!inviteCode) inviteCode = parsedHref.searchParams.get('invite') || '';
          if ((!returnTo || !inviteCode) && window.location && window.location.pathname === '/login' && window.location.search) {
            const pageParams = new URLSearchParams(window.location.search);
            if (!returnTo) returnTo = pageParams.get('returnTo') || '';
            if (!inviteCode) inviteCode = pageParams.get('invite') || '';
          }
        } catch (error) {
          console.warn('[touched.page] OAuth link URL parse fallback:', error);
        }

        const tauriBridge = window.__TOUCHED_TAURI_BRIDGE__;
        if (
          tauriBridge &&
          typeof tauriBridge.startAppOAuth === 'function' &&
          (provider === 'google' || provider === 'github' || provider === 'linuxdo')
        ) {
          e.preventDefault();
          if (link.dataset && link.dataset.tauriOauthBusy === '1') return;
          if (link.dataset) link.dataset.tauriOauthBusy = '1';
          link.setAttribute('aria-disabled', 'true');
          const clearTauriBusy = () => {
            if (link.dataset) delete link.dataset.tauriOauthBusy;
            link.removeAttribute('aria-disabled');
          };
          const busyTimer = setTimeout(clearTauriBusy, 1500);

          const openingMsg =
            (stack && stack.getAttribute('data-oauth-opening-browser-msg')) ||
            'Opened sign-in in your system browser';
          const toastFn = typeof showToast === 'function'
            ? showToast
            : (typeof window.tpShowToast === 'function' ? window.tpShowToast : null);

          try {
            const launchPromise = Promise.resolve(
              tauriBridge.startAppOAuth(provider, returnTo || null, inviteCode || null),
            );
            if (toastFn && openingMsg) {
              toastFn({ message: openingMsg });
            }
            launchPromise.catch((error) => {
              clearTimeout(busyTimer);
              clearTauriBusy();
              console.warn('[touched.page] Touched Tauri startAppOAuth failed:', error);
              emitAuthError('oauth_error');
            });
          } catch (error) {
            clearTimeout(busyTimer);
            clearTauriBusy();
            console.warn('[touched.page] Touched Tauri startAppOAuth failed:', error);
            emitAuthError('oauth_error');
          }
          return;
        }

        const native = window.TouchedNative;
        if (!native) return;

        const webClientId = (
          link.getAttribute('data-google-web-client-id') ||
          (stack && stack.getAttribute('data-google-web-client-id')) ||
          ''
        ).trim();

        if (provider === 'google' && typeof native.signInWithGoogle === 'function' && webClientId) {
          e.preventDefault();
          if (pendingGoogleBtn || (link.dataset && link.dataset.busy === '1')) return;
          if (link.dataset) link.dataset.busy = '1';
          link.setAttribute('aria-disabled', 'true');
          pendingGoogleBtn = link;
          pendingGoogleHref = href;
          pendingReturnTo = returnTo;
          pendingInviteCode = inviteCode;
          window.__touchedAndroidGoogleResult = handleAndroidGoogleResult;
          try {
            native.signInWithGoogle(webClientId);
          } catch (error) {
            console.warn('[touched.page] TouchedNative.signInWithGoogle failed:', error);
            clearPendingGoogleBtn();
            launchCustomTabOrFallback('/api/auth/oauth/google/start', returnTo, inviteCode);
          }
          return;
        }

        if (typeof native.openOAuthCustomTab === 'function') {
          e.preventDefault();
          native.openOAuthCustomTab(buildAndroidOAuthUrl(href, returnTo, inviteCode));
        }
      });
    })();
`;
}
