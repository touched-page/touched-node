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
`;
}
