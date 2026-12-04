import { t } from '../i18n.js';

export type PillReturnKind = 'library' | 'space' | 'discover' | 'work' | 'topic' | 'settings';

export interface ResolvedReturnContext {
  kind: PillReturnKind;
  label: string;
  href: string;
}

export interface ResolvedTopicEditReturnContext extends ResolvedReturnContext {
  activeLabel: string;
}

interface ParsedRefererTarget {
  kind: PillReturnKind;
  href: string;
  workId?: string;
  topicId?: string;
}

function ownSpaceHref(handle: string, isPersonalNode: boolean, subtab?: 'me' | 'blog' | 'library'): string {
  const base = isPersonalNode ? '/' : `/@${encodeURIComponent(handle)}`;
  if (!subtab || subtab === 'me') return base;
  return `${base}?tab=${subtab}`;
}

function discoverHref(isPersonalNode: boolean): string {
  return isPersonalNode ? '/discover' : '/';
}

export function parseSameOriginReferer(referer?: string | null, requestOrigin?: string | null): URL | null {
  const raw = (referer || '').trim();
  if (!raw) return null;
  if (raw.startsWith('/')) {
    if (raw.startsWith('//') || raw.includes('\\')) return null;
    try {
      const base = new URL(requestOrigin || 'http://localhost');
      const refUrl = new URL(raw, base);
      return refUrl.origin === base.origin ? refUrl : null;
    } catch (error) {
      console.warn('[touched.page] Invalid relative referer skipped:', error);
      return null;
    }
  }
  if (!requestOrigin) return null;
  try {
    const refUrl = new URL(raw);
    const originUrl = new URL(requestOrigin);
    if (refUrl.protocol !== 'http:' && refUrl.protocol !== 'https:') return null;
    if (refUrl.origin !== originUrl.origin) return null;
    return refUrl;
  } catch (error) {
    console.warn('[touched.page] Invalid referer skipped:', error);
    return null;
  }
}

function classifyReferer(
  refUrl: URL | null,
  viewerHandle: string,
  isPersonalNode: boolean,
): ParsedRefererTarget | null {
  if (!refUrl) return null;
  const rawPath = refUrl.pathname || '/';
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : '/';

  if (pathname === '/settings' || pathname.startsWith('/settings/')) {
    return { kind: 'settings', href: '/settings#settings-profile' };
  }
  if (pathname === '/works/search' || pathname === '/login' || pathname === '/onboarding') {
    return null;
  }

  if (isPersonalNode) {
    if (pathname === '/') {
      const tab = (refUrl.searchParams.get('tab') || '').trim().toLowerCase();
      if (tab === 'library') return { kind: 'library', href: '/?tab=library' };
      if (tab === 'blog') return { kind: 'space', href: '/?tab=blog' };
      return { kind: 'space', href: '/' };
    }
    if (pathname === '/discover') {
      return { kind: 'discover', href: '/discover' };
    }
  } else {
    if (pathname === '/' || pathname === '/discover') {
      const tab = (refUrl.searchParams.get('tab') || '').trim().toLowerCase();
      const href =
        pathname === '/discover'
          ? '/discover'
          : tab === 'following'
            ? '/?tab=following'
            : tab === 'latest'
              ? '/?tab=latest'
              : '/';
      return { kind: 'discover', href };
    }
  }

  const spaceMatch = /^\/@([^/]+)$/.exec(pathname);
  if (spaceMatch && viewerHandle) {
    let refHandle = spaceMatch[1];
    try {
      refHandle = decodeURIComponent(refHandle);
    } catch (error) {
      console.warn('[touched.page] Referer handle decode fallback:', error);
    }
    if (refHandle.toLowerCase() === viewerHandle.toLowerCase()) {
      const tab = (refUrl.searchParams.get('tab') || '').trim().toLowerCase();
      if (tab === 'library') return { kind: 'library', href: ownSpaceHref(viewerHandle, isPersonalNode, 'library') };
      if (tab === 'blog') return { kind: 'space', href: ownSpaceHref(viewerHandle, isPersonalNode, 'blog') };
      return { kind: 'space', href: ownSpaceHref(viewerHandle, isPersonalNode) };
    }
  }

  const workMatch = /^\/works\/([^/]+)$/.exec(pathname);
  if (workMatch) {
    let workId = workMatch[1];
    try {
      workId = decodeURIComponent(workId);
    } catch (error) {
      console.warn('[touched.page] Referer workId decode fallback:', error);
    }
    if (workId && !['search', 'create', 'new'].includes(workId.toLowerCase())) {
      return { kind: 'work', workId, href: `/works/${encodeURIComponent(workId)}` };
    }
  }

  const topicMatch = /^\/t\/([^/]+)$/.exec(pathname);
  if (topicMatch) {
    let topicId = topicMatch[1];
    try {
      topicId = decodeURIComponent(topicId);
    } catch (error) {
      console.warn('[touched.page] Referer topicId decode fallback:', error);
    }
    if (topicId) {
      return { kind: 'topic', topicId, href: `/t/${encodeURIComponent(topicId)}` };
    }
  }

  return null;
}

export function resolveWorksSearchReturnContext(opts: {
  from?: string | null;
  referer?: string | null;
  requestOrigin?: string | null;
  viewerHandle: string;
  isPersonalNode?: boolean;
}): ResolvedReturnContext {
  const isPn = Boolean(opts.isPersonalNode);
  const from = (opts.from || '').trim().toLowerCase();
  if (from === 'discover' || from === 'home') {
    return { kind: 'discover', label: t('discover'), href: discoverHref(isPn) };
  }
  if (from === 'space' || from === 'me' || from === 'blog') {
    return {
      kind: 'space',
      label: t('nav.pillSpace'),
      href: ownSpaceHref(opts.viewerHandle, isPn, from === 'blog' ? 'blog' : 'me'),
    };
  }
  if (from === 'library') {
    return { kind: 'library', label: t('library'), href: ownSpaceHref(opts.viewerHandle, isPn, 'library') };
  }
  const refTarget = classifyReferer(parseSameOriginReferer(opts.referer, opts.requestOrigin), opts.viewerHandle, isPn);
  if (refTarget?.kind === 'discover') return { kind: 'discover', label: t('discover'), href: refTarget.href };
  if (refTarget?.kind === 'space') return { kind: 'space', label: t('nav.pillSpace'), href: refTarget.href };
  if (refTarget?.kind === 'library') return { kind: 'library', label: t('library'), href: refTarget.href };
  if (!isPn) return { kind: 'discover', label: t('discover'), href: discoverHref(isPn) };
  return { kind: 'library', label: t('library'), href: ownSpaceHref(opts.viewerHandle, isPn, 'library') };
}

export function resolveSettingsReturnContext(opts: {
  from?: string | null;
  referer?: string | null;
  requestOrigin?: string | null;
  viewerHandle: string;
  isPersonalNode?: boolean;
}): ResolvedReturnContext {
  const isPn = Boolean(opts.isPersonalNode);
  const from = (opts.from || '').trim().toLowerCase();
  if (from === 'library') {
    return { kind: 'library', label: t('library'), href: ownSpaceHref(opts.viewerHandle, isPn, 'library') };
  }
  if (from === 'discover' || from === 'home') {
    return { kind: 'discover', label: t('discover'), href: discoverHref(isPn) };
  }
  if (from === 'space' || from === 'me' || from === 'blog') {
    return {
      kind: 'space',
      label: t('nav.pillSpace'),
      href: ownSpaceHref(opts.viewerHandle, isPn, from === 'blog' ? 'blog' : 'me'),
    };
  }
  const refTarget = classifyReferer(parseSameOriginReferer(opts.referer, opts.requestOrigin), opts.viewerHandle, isPn);
  if (refTarget?.kind === 'library') return { kind: 'library', label: t('library'), href: refTarget.href };
  if (refTarget?.kind === 'discover') return { kind: 'discover', label: t('discover'), href: refTarget.href };
  if (refTarget?.kind === 'space') return { kind: 'space', label: t('nav.pillSpace'), href: refTarget.href };
  return { kind: 'space', label: t('nav.pillSpace'), href: ownSpaceHref(opts.viewerHandle, isPn) };
}

export function resolveWorkEditLibraryTarget(opts: {
  handle: string;
  workId: string;
  isPersonalNode?: boolean;
}): ResolvedReturnContext {
  const libraryHref = opts.isPersonalNode
    ? `/?tab=library&work=${encodeURIComponent(opts.workId)}`
    : `/@${encodeURIComponent(opts.handle)}?tab=library&work=${encodeURIComponent(opts.workId)}`;
  return { kind: 'library', label: t('library'), href: libraryHref };
}

export function resolveTopicEditReturnContext(opts: {
  from?: string | null;
  referer?: string | null;
  requestOrigin?: string | null;
  handle: string;
  topicId?: string;
  isGlobalTopic?: boolean;
  isPersonalNode?: boolean;
}): ResolvedTopicEditReturnContext {
  const isPn = Boolean(opts.isPersonalNode);
  const from = (opts.from || '').trim().toLowerCase();
  const libraryHref = ownSpaceHref(opts.handle, isPn, 'library');
  const topicHref = !opts.isGlobalTopic && opts.topicId ? `/t/${encodeURIComponent(opts.topicId)}` : '';

  if (from === 'topic' && topicHref) {
    return { kind: 'topic', label: t('nav.pillTopic'), activeLabel: t('nav.pillEdit'), href: topicHref };
  }
  if (from === 'settings') {
    return { kind: 'settings', label: t('settings'), activeLabel: t('nav.pillTopic'), href: '/settings#settings-profile' };
  }
  if (from === 'library') {
    return { kind: 'library', label: t('library'), activeLabel: t('nav.pillTopic'), href: libraryHref };
  }
  const refTarget = classifyReferer(parseSameOriginReferer(opts.referer, opts.requestOrigin), opts.handle, isPn);
  if (refTarget?.kind === 'topic' && topicHref && refTarget.topicId === opts.topicId) {
    return { kind: 'topic', label: t('nav.pillTopic'), activeLabel: t('nav.pillEdit'), href: topicHref };
  }
  if (refTarget?.kind === 'settings') {
    return { kind: 'settings', label: t('settings'), activeLabel: t('nav.pillTopic'), href: '/settings#settings-profile' };
  }
  return { kind: 'library', label: t('library'), activeLabel: t('nav.pillTopic'), href: libraryHref };
}
