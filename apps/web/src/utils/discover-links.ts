import { currentPersonalNodeState } from './auth-path.js';

export function discoverTabHref(tab: 'latest' | 'following'): string {
  const pathname = currentPersonalNodeState() ? '/discover' : '/';
  return `${pathname}?tab=${tab === 'latest' ? 'recommended' : 'following'}`;
}

export function discoverContentHref(route: '/@' | '/works/' | '/articles/', id: string, cloudContentBase?: string): string {
  if (!cloudContentBase || !URL.canParse(cloudContentBase)) return `${route}${id}`;
  const base = new URL(cloudContentBase);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
    return `${route}${id}`;
  }
  // A literal dot segment is still navigational even after percent encoding.
  if (route !== '/@' && (id === '.' || id === '..')) return '#';
  return `${base.origin}${base.pathname.replace(/\/+$/, '')}${route}${encodeURIComponent(id)}`;
}

export function discoverWorkHref(id: string, cloudContentBase?: string, localWorkId?: string): string {
  return localWorkId ? `/works/${encodeURIComponent(localWorkId)}` : discoverContentHref('/works/', id, cloudContentBase);
}
