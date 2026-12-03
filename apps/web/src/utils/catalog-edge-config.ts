/** An operator-configured Worker origin, never a request-supplied proxy target. */
export function resolveCatalogEdgeUrl(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  const invalid = () => new Error('CATALOG_EDGE_URL must be an HTTPS origin (HTTP is allowed for loopback development)');
  if (!/^https?:\/\/[^/?#\\]+\/?$/i.test(value) || /[\s\u0000-\u001f\u007f]/u.test(value)) throw invalid();
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw invalid();
  }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !loopback) || url.username || url.password) throw invalid();
  return url.origin;
}
