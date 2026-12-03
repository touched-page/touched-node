export function renderCatalogEdgeClientScript(): string {
  return `    const requestEdgeCatalogProviders = async (base, query, media, locale, providers, signal, fallback) => {
      const request = async (route, selected) => {
        const params = new URLSearchParams({ q: query, media, locale });
        if (route === 'fallback') params.set('providers', selected.join(','));
        const data = await fetchProviderJsonDirect(base + '/v1/' + route + '/search?' + params.toString(), {
          headers: { accept: 'application/json' },
          mode: 'cors', credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
        }, 5000, signal);
        if (!data || !Array.isArray(data.candidates) || !Array.isArray(data.degradedProviders)) {
          throw new Error('Invalid edge catalog response');
        }
        return data;
      };
      if (fallback) return request('fallback', providers);
      const results = await Promise.all(providers.map(async (provider) => {
        try {
          return await request(provider, [provider]);
        } catch (error) {
          if (signal?.aborted || error?.name === 'AbortError') throw error;
          console.warn('[touched.page] Edge catalog provider failed (' + provider + ')');
          return { candidates: [], degradedProviders: [provider] };
        }
      }));
      return {
        candidates: results.flatMap((data) => data.candidates),
        degradedProviders: results.flatMap((data) => data.degradedProviders),
      };
    };

    const requestEdgeKeylessProviders = async (base, query, media, locale, providers, signal) => {
      if (!Array.isArray(providers) || !providers.length) {
        return { candidates: [], degradedProviders: [] };
      }
      const params = new URLSearchParams({ q: query, media, locale, providers: providers.join(',') });
      const data = await fetchProviderJsonDirect(base + '/v1/keyless/search?' + params.toString(), {
        headers: { accept: 'application/json' },
        mode: 'cors', credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
      }, 6500, signal);
      if (!data || !Array.isArray(data.candidates) || !Array.isArray(data.degradedProviders)) {
        throw new Error('Invalid edge keyless catalog response');
      }
      return data;
    };

    const requestEdgeExtractUrl = async (base, targetUrl, locale, outerSignal) => {
      if (outerSignal && outerSignal.aborted) {
        const abErr = new Error('Aborted'); abErr.name = 'AbortError'; throw abErr;
      }
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      let timedOut = false;
      const onOuterAbort = () => { if (ctrl) ctrl.abort(); };
      if (outerSignal && ctrl) outerSignal.addEventListener('abort', onOuterAbort, { once: true });
      const timer = setTimeout(() => { timedOut = true; if (ctrl) ctrl.abort(); }, 9500);
      try {
        const res = await fetch(base + '/v1/extract', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ url: targetUrl, locale }),
          mode: 'cors', credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
          signal: ctrl ? ctrl.signal : undefined,
        });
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
`;
}
