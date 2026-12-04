export type SoftNavRouteKind =
  | 'discover'
  | 'space-profile'
  | 'space-blog'
  | 'space-library'
  | 'work'
  | 'article'
  | 'topic'
  | 'settings';

export interface SoftNavClassifyOptions {
  isPersonalNode?: boolean;
}

const BYPASS_EXT_RE = /\.(?:xml|json|zip|rss|opml|png|jpe?g|webp|gif|svg|pdf|txt|css|js|webmanifest)$/i;
const BYPASS_PREFIX_RE = /^\/(?:login|logout|signup|onboarding|unlock|cloud|auth|api|docs|write|share)(?:\/|$)/i;
const BYPASS_SUFFIX_RE = /\/(?:blog\/new|edit|poster|new)$/i;

/**
 * Strict allowlist classifier for Wave C Soft-Nav App Shell.
 * Returns one of the 8 route kinds when eligible, or `null` to force standard browser navigation.
 */
export function classifySoftNavRoute(
  urlInput: string | URL,
  currentOrigin: string,
  options?: SoftNavClassifyOptions,
): SoftNavRouteKind | null {
  let url: URL;
  try {
    url = urlInput instanceof URL ? urlInput : new URL(urlInput, currentOrigin);
  } catch (error) {
    console.warn('[touched.page] Invalid soft-nav URL:', error);
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.origin !== currentOrigin) return null;

  if (url.searchParams.has('hl') || url.searchParams.has('theme')) return null;
  if (url.searchParams.get('view') === 'tiermaker') return null;

  const rawPath = url.pathname || '/';
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : '/';

  if (BYPASS_EXT_RE.test(pathname)) return null;
  if (BYPASS_PREFIX_RE.test(pathname)) return null;
  if (BYPASS_SUFFIX_RE.test(pathname)) return null;

  if (pathname === '/') {
    if (options?.isPersonalNode) {
      const tab = url.searchParams.get('tab');
      if (tab === 'library') return 'space-library';
      if (tab === 'blog') return 'space-blog';
      return 'space-profile';
    }
    return 'discover';
  }

  if (/^\/@[^/]+$/.test(pathname)) {
    const tab = url.searchParams.get('tab');
    if (tab === 'library') return 'space-library';
    if (tab === 'blog') return 'space-blog';
    return 'space-profile';
  }

  if (pathname === '/works/search') return 'discover';

  const workMatch = /^\/works\/([^/]+)$/.exec(pathname);
  if (workMatch) {
    const seg = workMatch[1].toLowerCase();
    if (seg === 'create' || seg === 'new' || seg === 'search') return null;
    return 'work';
  }

  const articleMatch = /^\/articles\/([^/]+)$/.exec(pathname);
  if (articleMatch) {
    if (articleMatch[1].toLowerCase() === 'new') return null;
    return 'article';
  }

  if (/^\/t\/[^/]+$/.test(pathname)) return 'topic';

  const userTopicMatch = /^\/@[^/]+\/topics\/([^/]+)$/.exec(pathname);
  if (userTopicMatch) {
    if (userTopicMatch[1].toLowerCase() === 'new') return null;
    return 'topic';
  }

  if (pathname === '/settings' || pathname === '/notifications') return 'settings';

  return null;
}

export function isSoftNavSameDocHashJump(targetUrl: URL, currentUrl: URL): boolean {
  return (
    targetUrl.origin === currentUrl.origin &&
    targetUrl.pathname === currentUrl.pathname &&
    targetUrl.search === currentUrl.search &&
    Boolean(targetUrl.hash)
  );
}

/** Browser-side inline script helper mirroring `classifySoftNavRoute` identically. */
export function renderSoftNavRouteMatcherScript(): string {
  return `      const BYPASS_EXT_RE = ${BYPASS_EXT_RE.toString()};
      const BYPASS_PREFIX_RE = ${BYPASS_PREFIX_RE.toString()};
      const BYPASS_SUFFIX_RE = ${BYPASS_SUFFIX_RE.toString()};
      const isPersonalNodeRuntime = () => Boolean(document.querySelector('[data-header-cloud-link], [data-header-lock-btn]'));
      const classifySoftNavRoute = (urlInput) => {
        let url;
        try {
          url = urlInput instanceof URL ? urlInput : new URL(String(urlInput || ''), location.href);
        } catch (error) {
          console.warn('[touched.page] Invalid soft-nav URL:', error);
          return null;
        }
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
        if (url.origin !== location.origin) return null;
        if (url.searchParams.has('hl') || url.searchParams.has('theme')) return null;
        if (url.searchParams.get('view') === 'tiermaker') return null;
        const rawPath = url.pathname || '/';
        const pathname = rawPath.length > 1 ? rawPath.replace(/\\/+$/, '') : '/';
        if (BYPASS_EXT_RE.test(pathname)) return null;
        if (BYPASS_PREFIX_RE.test(pathname)) return null;
        if (BYPASS_SUFFIX_RE.test(pathname)) return null;
        if (pathname === '/') {
          if (isPersonalNodeRuntime()) {
            const tab = url.searchParams.get('tab');
            if (tab === 'library') return 'space-library';
            if (tab === 'blog') return 'space-blog';
            return 'space-profile';
          }
          return 'discover';
        }
        if (/^\\/@[^/]+$/.test(pathname)) {
          const tab = url.searchParams.get('tab');
          if (tab === 'library') return 'space-library';
          if (tab === 'blog') return 'space-blog';
          return 'space-profile';
        }
        if (pathname === '/works/search') return 'discover';
        const workMatch = /^\\/works\\/([^/]+)$/.exec(pathname);
        if (workMatch) {
          const seg = workMatch[1].toLowerCase();
          if (seg === 'create' || seg === 'new' || seg === 'search') return null;
          return 'work';
        }
        const articleMatch = /^\\/articles\\/([^/]+)$/.exec(pathname);
        if (articleMatch) {
          if (articleMatch[1].toLowerCase() === 'new') return null;
          return 'article';
        }
        if (/^\\/t\\/[^/]+$/.test(pathname)) return 'topic';
        const userTopicMatch = /^\\/@[^/]+\\/topics\\/([^/]+)$/.exec(pathname);
        if (userTopicMatch) {
          if (userTopicMatch[1].toLowerCase() === 'new') return null;
          return 'topic';
        }
        if (pathname === '/settings' || pathname === '/notifications') return 'settings';
        return null;
      };
`;
}
