import { AsyncLocalStorage } from 'node:async_hooks';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { isVerifiedImageHostUrl } from '@touched/shared';
import type { DemoUserStudy, DemoWork } from './data.js';
import { createMemoryWebRepository, isAllowedMemoryImageProxyUrl } from './data/memory-repository.js';
import type { WebRepository } from './data/repository.js';
import { personalNodeContext, type RenderDisplayContext } from './layout.js';
import { createWebStore } from './persistence.js';
import { localeContext, themeContext, currentLocale, t, type CustomTierLabels, type ThemePreference } from './i18n.js';
import { resolvePublicOrigin } from './utils/opengraph.js';
import { isAllowedBaseProxyUrl, type ImageCacheOptions } from './utils/image-cache.js';
import { isSignupAllowedForUserCount, type StorageEngine } from './utils/self-host.js';
import { resolveCatalogEdgeUrl } from './utils/catalog-edge-config.js';
import { mintCatalogEdgeAuthToken, type MintedCatalogEdgeAuthToken } from './utils/catalog-edge-auth.js';

export const EXTENSION_STARTER_RULES_PATH = '/api/extension/rules/starter.json';

export interface WebRateLimitOptions {
  imageProxy?: { limit: number; windowMs: number };
  auth?: { limit: number; windowMs: number };
  apiKeys?: { limit: number; windowMs: number };
  read?: { limit: number; windowMs: number };
  write?: { limit: number; windowMs: number };
  trustProxy?: boolean;
}

export interface PersonalNodeWebConfig {
  getOwnerHandle: () => Promise<string> | string;
  getSiteTitle?: () => Promise<string | null> | string | null;
  isOwnerAuthenticated: (c: Context) => Promise<boolean> | boolean;
  isOwnerMutationAllowed?: (c: Context, origin: string) => Promise<boolean> | boolean;
  hasOwnerKey: boolean;
  isCloudLinked?: () => Promise<boolean> | boolean;
}

export interface CreateWebAppOptions {
  studies?: Record<string, DemoUserStudy>;
  works?: Record<string, DemoWork>;
  persistFilePath?: string;
  allowLiveFetch?: boolean;
  defaultUserHandle?: string | null;
  singleTenantHandle?: string;
  personalNode?: PersonalNodeWebConfig;
  skipHealthz?: boolean;
  skipDiscoverRoute?: boolean;
  skipLoginRoute?: boolean;
  registerExtraRoutes?: (ctx: WebAppContext) => void;
  authFetch?: typeof fetch;
  apiFetch?: (req: Request) => Response | Promise<Response>;
  catalogEdgeUrl?: string;
  catalogEdgeHmacSecret?: string;
  mintCatalogEdgeToken?: (viewerHandle: string) => MintedCatalogEdgeAuthToken | null;
  catalogOverlay?: (input: {
    viewerHandle: string;
    keys: string[];
  }) => Promise<Record<string, unknown>> | Record<string, unknown>;
  catalogMaterialize?: (input: {
    viewerHandle: string;
    payload: Record<string, unknown>;
  }) => Promise<{ status?: number; body: Record<string, unknown> }> | { status?: number; body: Record<string, unknown> };
  seedDemo?: boolean;
  enableDemoAuth?: boolean;
  repo?: WebRepository;
  repository?: WebRepository;
  imageCache?: ImageCacheOptions;
  allowImageProxyUrl?: (url: string) => Promise<boolean> | boolean;
  rateLimits?: WebRateLimitOptions;
  storageEngine?: StorageEngine;
}

function parseAcceptLanguage(header?: string): string | undefined {
  if (!header) return undefined;
  const preferences = header.split(',').map((entry, index) => {
    const [rawTag, ...parameters] = entry.trim().split(';');
    const weight = parameters.find(parameter => /^\s*q\s*=/i.test(parameter))?.split('=')[1]?.trim();
    const q = weight === undefined ? 1 : /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(weight) ? Number(weight) : 0;
    return { tag: rawTag.trim().toLowerCase().replace(/_/g, '-'), q, index };
  }).filter(preference => preference.q > 0).sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { tag } of preferences) {
    if (/^zh-(tw|hk|mo|hant)(-|$)/.test(tag)) return 'zh-TW';
    if (/^zh(-|$)/.test(tag)) return 'zh-CN';
    if (/^ja(-|$)/.test(tag)) return 'ja';
    if (/^ko(-|$)/.test(tag)) return 'ko';
    if (/^en(-|$)/.test(tag)) return 'en';
  }
  return undefined;
}

const MUTATING_ROUTE_PATTERN =
  /^(?:\/share|\/api\/users\/[^/]+\/follow|\/works\/catalog-materialize|\/works\/[^/]+\/(?:mark|quick-action)|\/@[^/]+\/(?:blog|checkin|tier-move|tier-reset|tier-batch|tier-save|follow|topics(?:\/[^/]+\/(?:edit|delete))?|works\/[^/]+\/(?:edit|delete|refresh-source|sources(?:\/[^/]+\/delete)?))|\/write\/publish|\/articles\/[^/]+\/(?:delete|edit)|\/settings\/)/;

export function createWebAppContext(options: CreateWebAppOptions = {}) {
  const catalogEdgeUrl = resolveCatalogEdgeUrl(options.catalogEdgeUrl ?? process.env.CATALOG_EDGE_URL);
  const explicitCatalogEdgeSecret = options.catalogEdgeHmacSecret;
  const mintCatalogEdgeToken = (viewerHandle: string | null): MintedCatalogEdgeAuthToken | null => {
    const handle = (viewerHandle || '').trim();
    if (!handle) return null;
    if (options.mintCatalogEdgeToken) return options.mintCatalogEdgeToken(handle);
    const secret = (
      explicitCatalogEdgeSecret !== undefined
        ? explicitCatalogEdgeSecret
        : (process.env.CATALOG_EDGE_HMAC_SECRET ?? '')
    ).trim();
    if (!secret) return null;
    return mintCatalogEdgeAuthToken({
      secret,
      sub: options.personalNode ? `node:${handle}` : `web:${handle}`,
    });
  };
  const singleTenantHandle = options.singleTenantHandle || process.env.TOUCHED_SINGLE_HANDLE;
  const app = new Hono();
  const injectedRepo = options.repo ?? options.repository;
  const store = createWebStore(
    injectedRepo ? undefined : options.persistFilePath,
    { seedDemo: injectedRepo ? false : options.seedDemo, enableDemoAuth: options.enableDemoAuth },
  );
  if (!injectedRepo) {
    if (options.studies?.lin) store.state.study = structuredClone(options.studies.lin);
    if (options.works) Object.assign(store.state.works, structuredClone(options.works));
    if (options.studies) {
      Object.assign(store.state.studiesByHandle, structuredClone(options.studies));
      if (options.studies.lin) store.state.studiesByHandle.lin = store.state.study;
    }
    for (const handle of Object.keys(store.state.studiesByHandle)) {
      store.state.profilesByHandle[handle] ??= {
        email: '',
        rssUrl: store.state.studiesByHandle[handle].feedUrl,
        rssSyncMode: 'all',
        checkinDays: [],
        hasHighWeightOAuth: false,
        apiKeys: [],
        rssSyncLogs: [],
      };
    }
  }
  const repo: WebRepository =
    injectedRepo ?? createMemoryWebRepository(store, { allowLiveFetch: options.allowLiveFetch !== false });
  const allowImageProxyUrl: (url: string) => Promise<boolean> | boolean =
    options.allowImageProxyUrl ??
    (injectedRepo
      ? url => isAllowedBaseProxyUrl(url) && isVerifiedImageHostUrl(url)
      : url => isAllowedMemoryImageProxyUrl(store, url));
  const requests = new AsyncLocalStorage<{ handle: string | null }>();
  const currentHandle = () => requests.getStore()?.handle ?? null;

  const buildDisplayContext = async (extra?: {
    tierLabels?: CustomTierLabels;
    avatars?: Record<string, string>;
  }): Promise<RenderDisplayContext> => {
    const viewerSummary = await repo.getViewerSummary(currentHandle());
    const avatars: Record<string, string> = { ...(extra?.avatars ?? {}) };
    if (viewerSummary?.avatarUrl?.trim()) {
      avatars[viewerSummary.handle.toLowerCase()] = viewerSummary.avatarUrl.trim();
    }
    return {
      locale: currentLocale(),
      viewer: viewerSummary
        ? {
            handle: viewerSummary.handle,
            displayName: viewerSummary.displayName,
            avatarUrl: viewerSummary.avatarUrl,
            canPublishPublicly: viewerSummary.canPublishPublicly,
            hasUnreadNotifications: viewerSummary.hasUnreadNotifications,
            nsfwMode: viewerSummary.nsfwMode ?? 'blur',
            defaultWorkVisibility: viewerSummary.defaultWorkVisibility ?? 'public',
          }
        : null,
      tierLabels: extra?.tierLabels ?? viewerSummary?.tierLabels,
      avatars,
      nsfwMode: viewerSummary?.nsfwMode ?? 'blur',
    };
  };

  const loginPath = options.personalNode ? '/unlock' : '/login';

  const rejectUnauthenticated = (c: any) => {
    const path = String(c.req.path || '');
    const ct = (c.req.header('content-type') || '').toLowerCase();
    const accept = (c.req.header('accept') || '').toLowerCase();
    const isJsonOrAjax =
      path.startsWith('/api/') ||
      ct.includes('application/json') ||
      accept.includes('application/json') ||
      c.req.header('x-requested-with') === 'fetch';
    const isHtmlForm =
      !isJsonOrAjax &&
      accept.includes('text/html') &&
      (ct.includes('application/x-www-form-urlencoded') || ct.includes('multipart/form-data'));
    return isHtmlForm ? c.redirect(loginPath, 302) : c.json({ error: t('signInFirst') }, 401);
  };

  const publicOrigin = (c: any) => resolvePublicOrigin(c);
  const isTrustedOrigin = (origin: string, c: any) =>
    origin === publicOrigin(c) ||
    /^https?:\/\/(?:localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?|(?:[a-z0-9-]+\.)?touched\.page)$/i.test(origin);
  const authRequest = (path: string, init: RequestInit = {}) =>
    (options.authFetch ?? fetch)(`${process.env.AUTH_SERVER_URL || 'http://127.0.0.1:4100'}${path}`, {
      ...init,
      signal: AbortSignal.timeout(6000),
      redirect: 'manual',
    });
  const readMutationBody = async (c: any): Promise<Record<string, unknown>> =>
    c.req.header('content-type')?.includes('application/json')
      ? c.req.json().catch(() => ({}))
      : c.req.parseBody().catch(() => ({}));

  const middleware: MiddlewareHandler = async (c, next) => {
    if (c.req.path === '/mcp') {
      return next();
    }
    if (
      (c.req.method === 'GET' || c.req.method === 'HEAD' || c.req.method === 'OPTIONS') &&
      (c.req.path === '/healthz' ||
        c.req.path === EXTENSION_STARTER_RULES_PATH ||
        c.req.path === '/api/stickers' ||
        c.req.path === '/touched.json' ||
        /^\/@[^/]+\/touched\.json$/.test(c.req.path))
    ) {
      return next();
    }
    if (singleTenantHandle) {
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method)) {
        return c.json({ error: 'Read-only single-tenant mode' }, 403);
      }
      if (c.req.method === 'GET' && (['/login', '/onboarding', '/settings', '/write', '/share', '/notifications'].includes(c.req.path) || /^\/@[^/]+\/blog\/new$/.test(c.req.path))) return c.notFound();
    }
    if (
      c.req.path.startsWith('/api/') &&
      !c.req.path.startsWith('/api/auth/') &&
      !c.req.path.startsWith('/api/users/') &&
      (Boolean(options.apiFetch) ||
        (!c.req.path.startsWith('/api/reviews/') &&
          !c.req.path.startsWith('/api/articles/') &&
          !c.req.path.startsWith('/api/discover/') &&
          !c.req.path.startsWith('/api/notifications') &&
          !c.req.path.startsWith('/api/me/mutes') &&
          !c.req.path.startsWith('/api/me/preferences') &&
          !c.req.path.startsWith('/api/me/catalog-keys') &&
          !c.req.path.startsWith('/api/me/oauth/') &&
          c.req.path !== '/api/me' &&
          c.req.path !== '/api/me/handle' &&
          c.req.path !== '/api/me/redeem-invite' &&
          !c.req.path.startsWith('/api/admin/invites')))
    ) {
      return next();
    }
    if (
      (c.req.method === 'GET' || c.req.method === 'HEAD') &&
      (c.req.path.startsWith('/assets/') ||
        [
          '/favicon.svg',
          '/apple-touch-icon.png',
          '/favicon-32.png',
          '/favicon.ico',
          '/pwa-icon-192.png',
          '/pwa-icon-512.png',
          '/pwa-icon-192-maskable.png',
          '/pwa-icon-512-maskable.png',
          '/manifest.webmanifest',
          '/robots.txt',
          '/sw.js',
          '/offline',
        ].includes(c.req.path))
    ) {
      return next();
    }
    const supportedLocales = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'];
    const requestedLocale = c.req.query('hl');
    const savedLocale = getCookie(c, 'tp_hl');
    const locale = requestedLocale && supportedLocales.includes(requestedLocale)
      ? requestedLocale
      : savedLocale && supportedLocales.includes(savedLocale)
        ? savedLocale
        : parseAcceptLanguage(c.req.header('accept-language')) || 'zh-CN';
    if (requestedLocale && supportedLocales.includes(requestedLocale)) {
      setCookie(c, 'tp_hl', locale, { path: '/', sameSite: 'Lax', maxAge: 31536000 });
    }
    const supportedThemes: readonly ThemePreference[] = ['system', 'dark', 'light'];
    const requestedTheme = c.req.query('theme');
    const savedTheme = getCookie(c, 'tp_theme');
    const themeMode: ThemePreference = requestedTheme && (supportedThemes as readonly string[]).includes(requestedTheme)
      ? (requestedTheme as ThemePreference)
      : savedTheme && (supportedThemes as readonly string[]).includes(savedTheme)
        ? (savedTheme as ThemePreference)
        : 'dark';
    if (requestedTheme && (supportedThemes as readonly string[]).includes(requestedTheme)) {
      setCookie(c, 'tp_theme', themeMode, { path: '/', sameSite: 'Lax', maxAge: 31536000 });
    }
    let handle: string | null = null;
    let pnLayoutState: {
      hasOwnerKey: boolean; ownerHandle: string; cloudLinked?: boolean; siteTitle?: string | null;
    } | null = null;
    if (options.personalNode) {
      const ownerHandle = await options.personalNode.getOwnerHandle();
      const isOwner = await options.personalNode.isOwnerAuthenticated(c);
      if (
        isOwner && !['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) &&
        options.personalNode.isOwnerMutationAllowed &&
        !(await options.personalNode.isOwnerMutationAllowed(c, publicOrigin(c)))
      ) {
        return c.json({ error: 'invalid_origin' }, 403);
      }
      handle = isOwner ? ownerHandle : null;
      pnLayoutState = {
        hasOwnerKey: options.personalNode.hasOwnerKey,
        ownerHandle,
        cloudLinked: options.personalNode.isCloudLinked ? await options.personalNode.isCloudLinked() : false,
        siteTitle: await options.personalNode.getSiteTitle?.(),
      };
    } else {
      const cookie = getCookie(c, 'tp_session_user');
      const resolved = cookie ? await repo.resolveSession(cookie) : null;
      handle = singleTenantHandle
        ? null
        : cookie
          ? resolved
          : options.defaultUserHandle !== undefined
            ? options.defaultUserHandle
            : process.env.NODE_ENV === 'test'
              ? 'lin'
              : null;
      if (handle === 'guest') handle = null;
      if (
        !singleTenantHandle &&
        (!handle || !cookie) &&
        resolved !== 'guest' &&
        /(?:^|;\s*)(?:__Secure-)?better-auth\./.test(c.req.header('cookie') || '')
      ) {
        handle = null;
        try {
          const response = await authRequest('/api/auth/get-session', {
            headers: { cookie: c.req.header('cookie') || '' },
          });
          const session = response.ok ? ((await response.json()) as any) : null;
          if (session?.user?.id && session.user.email) {
            handle = await repo.findHandleByAuthUserId(session.user.id);
            if (!handle && isSignupAllowedForUserCount(await repo.countUsers())) {
              handle = (
                await repo.registerStudy({
                  handle: `reader_${String(session.user.id).replace(/[^a-z0-9]/gi, '').slice(0, 20)}`,
                  displayName: session.user.name,
                  email: session.user.email,
                  authUserId: session.user.id,
                })
              ).handle;
            }
          }
        } catch (error) {
          /* Auth outages never silently grant a session. */
          console.warn('[touched.page] Fallback:', error);
        }
      }
      if (handle && !(await repo.hasStudy(handle))) handle = null;
    }
    if (!handle && c.req.method === 'POST' && MUTATING_ROUTE_PATTERN.test(c.req.path)) {
      return localeContext.run(locale, () => rejectUnauthenticated(c));
    }
    if (!handle && c.req.method === 'GET' && ['/settings', '/write'].includes(c.req.path)) {
      return c.redirect(options.personalNode ? `${loginPath}?returnTo=${encodeURIComponent(c.req.path)}` : loginPath);
    }
    c.header('Cache-Control', 'private, no-store');
    await personalNodeContext.run(pnLayoutState, () =>
      themeContext.run(themeMode, () => localeContext.run(locale, () => requests.run({ handle }, next))),
    );
    if (['POST', 'PATCH', 'DELETE'].includes(c.req.method)) await repo.flush();
  };

  return {
    app,
    store,
    repo,
    options,
    allowImageProxyUrl,
    catalogEdgeUrl,
    mintCatalogEdgeToken,
    singleTenantHandle,
    loginPath,
    currentHandle,
    buildDisplayContext,
    rejectUnauthenticated,
    publicOrigin,
    isTrustedOrigin,
    authRequest,
    readMutationBody,
    middleware,
  };
}

export type WebAppContext = ReturnType<typeof createWebAppContext>;
