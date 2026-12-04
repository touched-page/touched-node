export function renderCatalogEdgeClientScript(): string {
  return `    const tpCatalogAuthState = {
      token: '',
      exp: 0,
      endpoint: '/works/catalog-token',
      refreshPromise: null,
      refreshForToken: null,
    };

    const clearCatalogEdgeAuth = () => {
      tpCatalogAuthState.token = '';
      tpCatalogAuthState.exp = 0;
    };

    const syncCatalogEdgeAuthFromEl = (el) => {
      if (!el || typeof el.getAttribute !== 'function') return;
      const ep = (el.getAttribute('data-catalog-token-endpoint') || '').trim();
      if (ep) tpCatalogAuthState.endpoint = ep;
      const domToken = (el.getAttribute('data-catalog-edge-token') || '').trim();
      const domExp = Number(el.getAttribute('data-catalog-edge-token-exp') || '0');
      if (domToken && Number.isFinite(domExp) && domExp > 0) {
        const nowSec = Math.floor(Date.now() / 1000);
        if (!tpCatalogAuthState.token || domExp > tpCatalogAuthState.exp || tpCatalogAuthState.exp <= nowSec) {
          tpCatalogAuthState.token = domToken;
          tpCatalogAuthState.exp = domExp;
        }
      }
    };

    const refreshCatalogEdgeToken = (el, failedToken) => {
      syncCatalogEdgeAuthFromEl(el);
      const targetFailed = failedToken !== undefined ? failedToken : tpCatalogAuthState.token;
      if (tpCatalogAuthState.refreshPromise && tpCatalogAuthState.refreshForToken === targetFailed) {
        return tpCatalogAuthState.refreshPromise;
      }
      const endpoint = tpCatalogAuthState.endpoint || '/works/catalog-token';
      const p = fetch(endpoint, {
        method: 'GET',
        headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
        credentials: 'same-origin',
        cache: 'no-store',
      })
        .then(async (res) => {
          if (!res.ok) return '';
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Catalog token JSON parse failed:', err);
            return null;
          });
          const tok = typeof data?.token === 'string' ? data.token.trim() : '';
          const exp = Number(data?.exp || 0);
          if (tok && Number.isFinite(exp) && exp > 0) {
            tpCatalogAuthState.token = tok;
            tpCatalogAuthState.exp = exp;
            if (el && typeof el.setAttribute === 'function') {
              el.setAttribute('data-catalog-edge-token', tok);
              el.setAttribute('data-catalog-edge-token-exp', String(exp));
            }
            return tok;
          }
          return '';
        })
        .catch((err) => {
          console.warn('[touched.page] Catalog token refresh failed:', err);
          return '';
        })
        .finally(() => {
          if (tpCatalogAuthState.refreshPromise === p) {
            tpCatalogAuthState.refreshPromise = null;
            tpCatalogAuthState.refreshForToken = null;
          }
        });
      tpCatalogAuthState.refreshPromise = p;
      tpCatalogAuthState.refreshForToken = targetFailed;
      return p;
    };

    const getCatalogEdgeToken = async (el, forceRefresh, staleToken) => {
      syncCatalogEdgeAuthFromEl(el);
      const nowSec = Math.floor(Date.now() / 1000);
      if (!forceRefresh && tpCatalogAuthState.token && tpCatalogAuthState.exp - nowSec > 60) {
        return tpCatalogAuthState.token;
      }
      if (
        forceRefresh &&
        staleToken &&
        tpCatalogAuthState.token &&
        tpCatalogAuthState.token !== staleToken &&
        tpCatalogAuthState.exp - nowSec > 60
      ) {
        return tpCatalogAuthState.token;
      }
      const hasTokenEndpoint = Boolean(
        (el && typeof el.getAttribute === 'function' && (el.getAttribute('data-catalog-token-endpoint') || '').trim()) ||
        tpCatalogAuthState.endpoint,
      );
      if (!hasTokenEndpoint) return tpCatalogAuthState.token || '';
      const refreshed = await refreshCatalogEdgeToken(el, forceRefresh ? (staleToken || '') : tpCatalogAuthState.token);
      if (refreshed) return refreshed;
      if (!forceRefresh && tpCatalogAuthState.token && tpCatalogAuthState.exp > nowSec) {
        return tpCatalogAuthState.token;
      }
      return '';
    };

    const fetchCatalogEdgeWithAuth = async (url, init, timeoutMs, outerSignal, authEl) => {
      const runAttempt = async (token) => {
        if (outerSignal && outerSignal.aborted) {
          const abErr = new Error('Aborted'); abErr.name = 'AbortError'; throw abErr;
        }
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        let timedOut = false;
        const onOuterAbort = () => { if (ctrl) ctrl.abort(); };
        if (outerSignal && ctrl) outerSignal.addEventListener('abort', onOuterAbort, { once: true });
        const timer = setTimeout(() => { timedOut = true; if (ctrl) ctrl.abort(); }, timeoutMs);
        try {
          const headers = { ...(init && init.headers ? init.headers : {}) };
          if (token) headers.Authorization = 'Bearer ' + token;
          return await fetch(url, {
            ...(init || {}),
            headers,
            mode: 'cors',
            credentials: 'omit',
            redirect: 'error',
            cache: 'no-store',
            referrerPolicy: 'no-referrer',
            signal: ctrl ? ctrl.signal : undefined,
          });
        } catch (error) {
          if (timedOut) {
            const tErr = new Error('Timeout'); tErr.name = 'TimeoutError'; throw tErr;
          }
          throw error;
        } finally {
          clearTimeout(timer);
          if (outerSignal && ctrl) outerSignal.removeEventListener('abort', onOuterAbort);
        }
      };

      const el = authEl || document.querySelector('[data-works-search-page], [data-pwa-share-form], [data-work-sources-section]');
      const initialToken = await getCatalogEdgeToken(el, false);
      let res = await runAttempt(initialToken);
      if (res.status === 401 && initialToken) {
        const refreshedToken = await getCatalogEdgeToken(el, true, initialToken);
        if (refreshedToken) {
          res = await runAttempt(refreshedToken);
        }
      }
      return res;
    };

    const fetchEdgeJsonWithAuth = async (url, init, timeoutMs, outerSignal, authEl) => {
      const res = await fetchCatalogEdgeWithAuth(url, init, timeoutMs, outerSignal, authEl);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    };

    const TP_EDGE_CLIENT_TIMEOUT_MS = 9500;

    const parseEdgeSearchPayload = (data, label) => {
      if (!data || !Array.isArray(data.candidates) || !Array.isArray(data.degradedProviders)) {
        throw new Error(label || 'Invalid edge catalog response');
      }
      return data;
    };

    const requestEdgeSingleFallbackProvider = async (base, query, media, locale, provider, signal, authEl) => {
      const params = new URLSearchParams({ q: query, media, locale, providers: provider });
      const data = await fetchEdgeJsonWithAuth(
        base + '/v1/fallback/search?' + params.toString(),
        { headers: { accept: 'application/json' } },
        TP_EDGE_CLIENT_TIMEOUT_MS,
        signal,
        authEl,
      );
      return parseEdgeSearchPayload(data, 'Invalid edge fallback catalog response');
    };

    const requestEdgeSingleProvider = async (base, query, media, locale, provider, signal, authEl) => {
      const params = new URLSearchParams({ q: query, media, locale });
      const data = await fetchEdgeJsonWithAuth(
        base + '/v1/' + provider + '/search?' + params.toString(),
        { headers: { accept: 'application/json' } },
        TP_EDGE_CLIENT_TIMEOUT_MS,
        signal,
        authEl,
      );
      return parseEdgeSearchPayload(data, 'Invalid edge catalog response');
    };

    const requestEdgeCatalogProviders = async (base, query, media, locale, providers, signal, fallback, authEl) => {
      const list = Array.isArray(providers) ? providers : [];
      const results = await Promise.all(list.map(async (provider) => {
        try {
          return fallback
            ? await requestEdgeSingleFallbackProvider(base, query, media, locale, provider, signal, authEl)
            : await requestEdgeSingleProvider(base, query, media, locale, provider, signal, authEl);
        } catch (error) {
          if (signal?.aborted || error?.name === 'AbortError') throw error;
          console.warn('[touched.page] Edge catalog ' + (fallback ? 'fallback ' : '') + 'provider failed (' + provider + '):', error);
          return { candidates: [], degradedProviders: [provider] };
        }
      }));
      return {
        candidates: results.flatMap((data) => data.candidates),
        degradedProviders: results.flatMap((data) => data.degradedProviders),
      };
    };

    const requestEdgeKeylessProviders = async (base, query, media, locale, providers, signal, authEl) => {
      if (!Array.isArray(providers) || !providers.length) {
        return { candidates: [], degradedProviders: [] };
      }
      const params = new URLSearchParams({ q: query, media, locale, providers: providers.join(',') });
      const data = await fetchEdgeJsonWithAuth(
        base + '/v1/keyless/search?' + params.toString(),
        { headers: { accept: 'application/json' } },
        TP_EDGE_CLIENT_TIMEOUT_MS,
        signal,
        authEl,
      );
      return parseEdgeSearchPayload(data, 'Invalid edge keyless catalog response');
    };

    const requestEdgeExtractUrl = async (base, targetUrl, locale, outerSignal, authEl) => {
      const res = await fetchCatalogEdgeWithAuth(
        base + '/v1/extract',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ url: targetUrl, locale }),
        },
        TP_EDGE_CLIENT_TIMEOUT_MS,
        outerSignal,
        authEl,
      );
      let data = null;
      try {
        data = await res.json();
      } catch (parseError) {
        console.warn('[touched.page] Edge extract JSON parse fallback:', parseError);
      }
      if (data && typeof data === 'object' && typeof data.status === 'string') {
        return data;
      }
      return { ok: false, status: 'error', reason: res.ok ? 'invalid_response' : ('HTTP ' + res.status) };
    };
`;
}
