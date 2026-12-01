function parseUrlSafe(raw: unknown): URL | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  if (typeof URL.canParse === 'function' && !URL.canParse(trimmed)) return null;
  try {
    return new URL(trimmed);
  } catch (error) {
    console.warn('[touched.page] Rejected invalid external URL:', error);
    return null;
  }
}

/** Validates any untrusted URL from a remote touched.json payload (http(s) only). */
export function sanitizeExternalHttpUrl(raw: unknown): string | null {
  const parsed = parseUrlSafe(raw);
  if (!parsed || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) return null;
  if (parsed.username || parsed.password) return null;
  return parsed.toString();
}

/** Normalizes a user-entered external node URL (https:, or http: for localhost / 127.0.0.1). */
export function normalizeExternalNodeUrl(raw: string): string | null {
  const parsed = parseUrlSafe(raw);
  if (!parsed || parsed.username || parsed.password) return null;
  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) return null;
  parsed.hash = '';
  const pathname = parsed.pathname || '/';
  if (pathname === '/') {
    parsed.pathname = '/touched.json';
  } else if (!pathname.toLowerCase().endsWith('.json') && /\/@[^/]+\/?$/.test(pathname)) {
    parsed.pathname = `${pathname.replace(/\/+$/, '')}/touched.json`;
  }
  return parsed.toString();
}

/** Derives a public human-facing space URL from a normalized touched.json node URL. */
export function deriveNodeSpaceUrl(nodeUrl: string): string | null {
  const safe = normalizeExternalNodeUrl(nodeUrl);
  if (!safe) return null;
  const parsed = new URL(safe);
  const basePath = parsed.pathname.replace(/\/touched\.json$/i, '').replace(/\/+$/, '');
  parsed.pathname = basePath || '/';
  parsed.search = '';
  parsed.hash = '';
  return parsed.toString();
}
