import { WORK_CARD_STYLES } from '@touched/widgets';
import { t } from '../i18n.js';
import { renderLogin, renderSettings, demoEnabled } from '../views/settings.view.js';
import type { SettingsSectionId } from '../views/settings-nav.js';
import type { OAuthProviderAvailability } from '../persistence.js';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { validateAndNormalizeEmail } from '../auth-utils.js';
import { httpUrl } from '../data/memory-repository.js';
import { createImageProxyHandler } from '../utils/image-cache.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { getDefaultOgPngBuffer } from '../utils/og-default-png.js';
import { registerBrandIconRoutes } from '../utils/brand-icons.js';
import { sanitizeSafeRelativePath } from '../utils/work-discovery.js';
import { isSignupAllowedForUserCount } from '../utils/self-host.js';
import { registerOnboardingAndConsentRoutes } from './onboarding.routes.js';
import { applyInviteCodeAfterEmailAuth, registerStandaloneInviteRoutes, resolveLoginInviteCode } from './invites.routes.js';
import type { WebAppContext } from '../context.js';

export const isDemoAuthEnabled = (override?: boolean): boolean => demoEnabled(override);

export function getConfiguredOAuthProviders(): OAuthProviderAvailability {
  const hasPair = (idKey: string, secretKey: string) =>
    Boolean(process.env[idKey]?.trim() && process.env[secretKey]?.trim());
  return {
    linuxdo: hasPair('LINUXDO_CLIENT_ID', 'LINUXDO_CLIENT_SECRET'),
    github: hasPair('GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'),
    google: hasPair('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'),
  };
}

const OAUTH_ERROR_KEYS = {
  access_denied: 'auth.err.access_denied',
  inactive: 'auth.err.inactive',
  state_mismatch: 'auth.err.state_mismatch',
  provider_unavailable: 'auth.err.provider_unavailable',
  token_exchange_failed: 'auth.err.token_exchange_failed',
  userinfo_failed: 'auth.err.userinfo_failed',
  account_already_linked: 'auth.err.account_already_linked',
  sign_in_required: 'auth.err.sign_in_required',
  signup_closed: 'auth.err.signup_closed',
  oauth_error: 'auth.err.oauth_error',
} as const;

function mapOAuthErrorMessage(code?: string): string {
  const normalized = (code ?? '').trim().toLowerCase();
  if (!normalized) return '';
  if (Object.hasOwn(OAUTH_ERROR_KEYS, normalized)) {
    return t(OAUTH_ERROR_KEYS[normalized as keyof typeof OAUTH_ERROR_KEYS]);
  }
  return t('auth.err.oauth_error');
}

function oauthProviderName(provider?: string): string {
  const normalized = (provider ?? '').trim().toLowerCase();
  if (normalized === 'linuxdo') return 'Linux.DO';
  if (normalized === 'github') return 'GitHub';
  if (normalized === 'google') return 'Google';
  return normalized || 'OAuth';
}

export function registerAuthSettingsRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, buildDisplayContext, rejectUnauthenticated, publicOrigin, authRequest, readMutationBody } = ctx;

  const sessionCookie = async (c: any, handle: string, demo = false) => {
    const previous = getCookie(c, 'tp_session_user');
    if (previous) await repo.revokeSession(previous);
    const token = await repo.createSession(handle, demo);
    setCookie(c, 'tp_session_user', token, {
      httpOnly: true,
      secure: publicOrigin(c).startsWith('https:'),
      sameSite: 'Lax',
      path: '/',
      maxAge: 604800,
    });
  };
  const copyAuthCookies = (c: any, response: Response) => {
    const cookies = typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : (response.headers.get('set-cookie') ? [response.headers.get('set-cookie')!] : []);
    for (const cookie of cookies) c.header('Set-Cookie', cookie, { append: true });
  };

  const renderLoginHtml = async (message = '', isError = false, activeAuthTab: 'signin' | 'signup' = 'signin', returnTo = '', inviteCode = '') => {
    const [display, userCount] = await Promise.all([buildDisplayContext(), repo.countUsers()]);
    const signupOpen = isSignupAllowedForUserCount(userCount);
    const isDemoEnabled = isDemoAuthEnabled(ctx.options.enableDemoAuth);
    const providers = getConfiguredOAuthProviders();
    let demoAccounts: Array<{ handle: string; label: string }> = [];
    if (isDemoEnabled) {
      const available = await repo.getDemoSwitchHandles();
      const labelMap: Record<string, () => string> = {
        lin: () => t('switchlin'),
        haruka: () => t('switchharuka'),
        seoyeon: () => t('switchseoyeon'),
        newbie: () => t('switchNewbie'),
      };
      demoAccounts = [
        ...available.map(handle => ({ handle, label: labelMap[handle]?.() ?? `@${handle}` })),
        { handle: 'guest', label: t('switchGuest') },
      ];
    }
    return renderLogin({ display, message, isError, providers, isDemoEnabled, demoAccounts, activeAuthTab: signupOpen ? activeAuthTab : 'signin', returnTo, inviteCode, signupOpen });
  };

  const renderSettingsResponse = async (
    c: any, handle: string, message = '', rawKey = '', status: 200 | 400 = 200,
    isError = status >= 400, initialSection: SettingsSectionId | '' = '', mobileSavedNotice = false, fromOverride = '',
  ) => {
    const data = await repo.getSettingsPageData(handle);
    if (!data) return c.redirect(ctx.loginPath, 302);
    const display = await buildDisplayContext({ tierLabels: data.study.tierLabels, avatars: data.avatars });
    const origin = publicOrigin(c);
    c.header('Cache-Control', 'no-store');
    return c.html(
      renderSettings({
        display, study: data.study, profile: data.profile, canPublishPublicly: data.canPublishPublicly,
        isAdmin: data.isAdmin, adminInvites: data.adminInvites,
        personalizationEnabled: data.personalizationEnabled, nsfwMode: data.nsfwMode, defaultWorkVisibility: data.defaultWorkVisibility, mutes: data.mutes,
        providers: getConfiguredOAuthProviders(), message, isError, rawKey,
        publicOrigin: origin, extraProtocolHtml: data.extraProtocolHtml,
        initialSection, mobileSavedNotice,
        from: fromOverride || String(c.req.query('from') || ''),
        referer: c.req.header('referer') || '',
        requestOrigin: origin,
      }),
      status,
    );
  };

  const rateLimits = ctx.options.rateLimits;
  const defaultWindowMs = parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WINDOW_MS', 60_000);
  const authRateLimit = createRateLimitMiddleware({
    keyPrefix: 'web-auth',
    limit: rateLimits?.auth?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_AUTH_MAX', 20),
    windowMs: rateLimits?.auth?.windowMs ?? defaultWindowMs,
    trustProxy: rateLimits?.trustProxy,
  });
  const apiKeyRateLimit = createRateLimitMiddleware({
    keyPrefix: 'web-api-key',
    limit: rateLimits?.apiKeys?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_API_KEY_MAX', 20),
    windowMs: rateLimits?.apiKeys?.windowMs ?? defaultWindowMs,
    trustProxy: rateLimits?.trustProxy,
  });

  if (!ctx.options.skipLoginRoute) {
  app.get('/login', async c => {
    const errorMessage = mapOAuthErrorMessage(c.req.query('error'));
    const inviteCode = resolveLoginInviteCode(c, publicOrigin(c).startsWith('https:'));
    const rawMode = c.req.query('mode');
    const mode = rawMode === 'signin' ? 'signin' : (rawMode === 'signup' || Boolean(inviteCode) ? 'signup' : 'signin');
    const returnTo = sanitizeSafeRelativePath(c.req.query('returnTo'));
    return c.html(await renderLoginHtml(errorMessage, Boolean(errorMessage), mode, returnTo, inviteCode));
  });

  app.post('/auth/switch', async c => {
    if (!isDemoAuthEnabled(ctx.options.enableDemoAuth)) return c.json({ error: t('demoDisabled') }, 403);
    const body = await readMutationBody(c);
    const handle = String(body.handle ?? body.user ?? 'guest').replace(/^@/, '');
    if (handle !== 'guest' && (!['lin', 'haruka', 'seoyeon', 'newbie'].includes(handle) || !(await repo.hasStudy(handle)))) {
      return c.json({ error: t('accountNotFound') }, 400);
    }
    await sessionCookie(c, handle, true);
    return c.redirect(handle === 'guest' ? '/login' : `/@${handle}`, 303);
  });

  const authenticateEmail = async (c: any, signup: boolean) => {
    if (signup && !isSignupAllowedForUserCount(await repo.countUsers())) {
      return c.json({ error: 'signup_closed', message: t('selfHost.signupClosed') }, 403);
    }
    const body = await readMutationBody(c);
    try {
      const email = validateAndNormalizeEmail(String(body.email ?? '')).normalizedEmail;
      const handle = String(body.handle ?? '').replace(/^@/, '').toLowerCase();
      if (signup && (!/^[a-z0-9_][a-z0-9_-]{1,29}$/.test(handle) || (await repo.hasStudy(handle)))) {
        throw new Error(t('invalidHandle'));
      }
      const response = await authRequest(`/api/auth/${signup ? 'sign-up' : 'sign-in'}/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', origin: publicOrigin(c) },
        body: JSON.stringify({
          email,
          password: String(body.password ?? ''),
          name: String(body.displayName || handle || t('reader')),
        }),
      });
      const result = (await response.json()) as any;
      if (signup && (response.status === 403 || result?.error === 'signup_closed')) {
        return c.json({ error: 'signup_closed', message: t('selfHost.signupClosed') }, 403);
      }
      if (!response.ok || !result.user?.id) throw new Error(signup ? t('signupIncomplete') : t('incorrectCredentials'));
      let owner = await repo.findHandleByAuthUserId(result.user.id);
      if (!owner || (signup && owner !== handle)) {
        owner = (
          await repo.registerStudy({
            handle: signup ? handle : `reader_${String(result.user.id).replace(/[^a-z0-9]/gi, '').slice(0, 20)}`,
            displayName: result.user.name,
            email: result.user.email,
            authUserId: result.user.id,
          })
        ).handle;
      }
      copyAuthCookies(c, response);
      await applyInviteCodeAfterEmailAuth(c, ctx, owner, body.invite, signup);
      await sessionCookie(c, owner);
      const safeReturnTo = sanitizeSafeRelativePath(String(body.returnTo ?? ''));
      return c.redirect(safeReturnTo || `/@${owner}`, 303);
    } catch (error) {
      const safeReturnTo = sanitizeSafeRelativePath(String(body.returnTo ?? ''));
      const fallbackInvite = typeof body.invite === 'string' ? body.invite.trim() : '';
      return c.html(
        await renderLoginHtml(error instanceof Error ? error.message : t('authUnavailable'), true, signup ? 'signup' : 'signin', safeReturnTo, fallbackInvite),
        400,
      );
    }
  };
  app.post('/auth/signup', authRateLimit, c => authenticateEmail(c, true));
  app.post('/auth/signin', authRateLimit, c => authenticateEmail(c, false));
  app.use('/api/auth/oauth/:provider/start', authRateLimit);
  app.use('/api/auth/sign-in/social', authRateLimit);
  registerOnboardingAndConsentRoutes(ctx, {
    authRateLimit,
    copyAuthCookies,
    oauthProviderName,
    renderSettingsResponse,
  });
  registerStandaloneInviteRoutes(ctx, authRateLimit);

  const handleLogout = (allowJson: boolean) => async (c: any) => {
    const token = getCookie(c, 'tp_session_user');
    if (token) await repo.revokeSession(token);
    try {
      copyAuthCookies(
        c,
        await authRequest('/api/auth/sign-out', {
          method: 'POST',
          headers: { cookie: c.req.header('cookie') || '', origin: publicOrigin(c), 'Content-Type': 'application/json' },
          body: '{}',
        }),
      );
    } catch (error) {
      /* Local logout still succeeds when auth is unavailable. */
      console.warn('[touched.page] Fallback:', error);
    }
    for (const name of [
      'better-auth.session_token',
      'better-auth.session_data',
      '__Secure-better-auth.session_token',
      '__Secure-better-auth.session_data',
    ]) {
      deleteCookie(c, name, { path: '/', secure: name.startsWith('__Secure-') });
    }
    await sessionCookie(c, 'guest');
    if (allowJson && (c.req.header('accept')?.includes('application/json') || c.req.header('x-requested-with') === 'fetch')) {
      return c.json({ ok: true });
    }
    return c.redirect('/login', 303);
  };
  app.post('/auth/logout', handleLogout(false));
  app.post('/api/auth/logout', handleLogout(true));

  app.all('/api/auth/*', async c => {
    try {
      if (c.req.method === 'GET' && c.req.path === '/api/auth/sign-in/social') {
        const provider = encodeURIComponent(c.req.query('provider') || '');
        const params = new URLSearchParams();
        for (const key of ['intent', 'returnTo', 'invite'] as const) {
          const val = c.req.query(key);
          if (val) params.set(key, val);
        }
        const qs = params.toString();
        return c.redirect(`/api/auth/oauth/${provider}/start${qs ? `?${qs}` : ''}`, 302);
      }
      const origin = publicOrigin(c);
      const forwardHeaders: Record<string, string> = {
        cookie: c.req.header('cookie') || '',
        origin,
        'x-touched-public-origin': origin,
        'x-forwarded-host': c.req.header('x-forwarded-host') || c.req.header('host') || new URL(origin).host,
        'x-forwarded-proto': c.req.header('x-forwarded-proto') || (origin.startsWith('https:') ? 'https' : 'http'),
      };
      for (const hKey of ['content-type', 'accept', 'authorization', 'x-user-id', 'cf-connecting-ip', 'x-forwarded-for']) {
        const val = c.req.header(hKey);
        if (val) forwardHeaders[hKey] = val;
      }

      const response = await authRequest(c.req.path + new URL(c.req.url).search, {
        method: c.req.method,
        headers: forwardHeaders,
        body: ['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) ? undefined : await c.req.text(),
      });

      const headers = new Headers();
      response.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (lower === 'content-encoding' || lower === 'content-length' || lower === 'set-cookie') return;
        headers.append(key, value);
      });
      const setCookies = typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : (response.headers.get('set-cookie') ? [response.headers.get('set-cookie')!] : []);
      for (const cookie of setCookies) {
        headers.append('set-cookie', cookie);
      }
      if (c.req.path.endsWith('/sign-out') || (response.ok && c.req.path === '/api/auth/sign-in/email')) {
        const token = getCookie(c, 'tp_session_user');
        if (token) await repo.revokeSession(token);
        headers.append('set-cookie', 'tp_session_user=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax');
      }
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      console.warn('[touched.page] Auth proxy failed:', error);
      return c.json({ error: t('authUnavailable') }, 503);
    }
  });
  }

  const handleImageProxy = createImageProxyHandler({
    fetchPublic: url => repo.fetchPublic(url),
    validateUrl: httpUrl,
    allowUrl: ctx.options.allowImageProxyUrl,
    cacheOptions: ctx.options.imageCache,
    rateLimit: {
      limit: rateLimits?.imageProxy?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_IMAGE_PROXY_MAX', 240),
      windowMs: rateLimits?.imageProxy?.windowMs ?? defaultWindowMs,
      trustProxy: rateLimits?.trustProxy,
    },
  });
  app.get('/api/proxy/image', handleImageProxy);
  app.get('/api/image-proxy', handleImageProxy);

  app.get('/og-default.png', () =>
    new Response(new Uint8Array(getDefaultOgPngBuffer()), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=604800, immutable',
        'Access-Control-Allow-Origin': '*',
        'X-Content-Type-Options': 'nosniff',
      },
    }),
  );

  registerBrandIconRoutes(app);

  app.get('/extension.zip', c => {
    const archive = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/extension.zip');
    return c.body(new Uint8Array(readFileSync(archive)), 200, {
      'content-type': 'application/zip',
      'content-disposition': 'attachment; filename="touched-page-extension.zip"',
    });
  });

  app.get('/settings', async c => {
    const handle = currentHandle();
    if (!handle) return c.redirect(ctx.loginPath, 302);
    const errCode = c.req.query('error');
    const linked = c.req.query('linked');
    if (errCode) {
      return renderSettingsResponse(c, handle, mapOAuthErrorMessage(errCode), '', 200, true, 'settings-profile');
    }
    if (linked) {
      return renderSettingsResponse(c, handle, t('settings.accountLinked', { provider: oauthProviderName(linked) }), '', 200, false, 'settings-profile');
    }
    const saved = c.req.query('saved') === '1';
    const keyCreated = c.req.query('keyCreated') === '1';
    const initialSection: SettingsSectionId | '' = keyCreated ? 'settings-keys' : saved ? 'settings-profile' : '';
    return renderSettingsResponse(c, handle, saved ? t('profileSaved') : '', '', 200, false, initialSection, saved);
  });

  app.get('/themes/:name', c => {
    const themes: Record<string, string> = {
      'parchment.css': `:root, :root[data-theme="dark"] {
      --tp-bg: #29231d; --tp-bg-solid: #352c23; --tp-bg-elevated: #352c23; --tp-bg-inset: #211c17;
      --tp-ink: #f0e3ca; --tp-ink-secondary: #c2b294; --tp-ink-muted: #ab987a;
      --tp-accent: #e0b675; --tp-accent-hover: #f5d299; --tp-accent-soft: #57422b;
      --tp-border: #514435; --tp-border-strong: #766146; --tp-surface-glass: #352c23;
      --tp-liquid-rim: inset 0 1px #766146; --tp-liquid-shadow: 0 12px 30px #17120e66;
    }
    :root[data-theme="light"] {
      --tp-bg: #f3ead6; --tp-bg-solid: #fff8e8; --tp-bg-elevated: #fff8e8; --tp-bg-inset: #eaddc3;
      --tp-ink: #382c20; --tp-ink-secondary: #66543e; --tp-ink-muted: #806c51;
      --tp-accent: #865223; --tp-accent-hover: #623711; --tp-accent-soft: #e8d6b7;
      --tp-border: #d8c6a6; --tp-border-strong: #b29a72; --tp-surface-glass: #fff8e8;
      --tp-liquid-rim: inset 0 1px #fffdf5; --tp-liquid-shadow: 0 12px 30px #63431b18;
    }`,
      'magazine.css': `:root, :root[data-theme="dark"] {
      --tp-bg: #141414; --tp-bg-solid: #1c1c1c; --tp-bg-elevated: #1c1c1c; --tp-bg-inset: #101010;
      --tp-ink: #fafafa; --tp-ink-secondary: #bcbcbc; --tp-ink-muted: #929292;
      --tp-accent: #ff7c70; --tp-accent-hover: #ffaaa2; --tp-accent-soft: #442321;
      --tp-border: #333; --tp-border-strong: #555; --tp-surface-glass: #1c1c1c;
      --tp-shadow: none; --tp-liquid-rim: none; --tp-liquid-shadow: none;
    }
    :root[data-theme="light"] {
      --tp-bg: #fafafa; --tp-bg-solid: #fff; --tp-bg-elevated: #fff; --tp-bg-inset: #f0f0f0;
      --tp-ink: #171717; --tp-ink-secondary: #525252; --tp-ink-muted: #737373;
      --tp-accent: #b52d25; --tp-accent-hover: #8c1f19; --tp-accent-soft: #fce9e7;
      --tp-border: #dedede; --tp-border-strong: #aaa; --tp-surface-glass: #fff;
    }`,
    };
    const name = c.req.param('name');
    if (!Object.hasOwn(themes, name)) return c.notFound();
    return c.body(themes[name], 200, { 'content-type': 'text/css; charset=utf-8' });
  });

  app.post('/settings/profile', async c => {
    const handle = currentHandle();
    if (!handle) return rejectUnauthenticated(c);
    const body = await readMutationBody(c);
    const input: { displayName?: string; avatarUrl?: string; bio?: string; blogUrl?: string; blogUrlPublic?: boolean; nodeUrl?: string; nodeUrlPublic?: boolean; email?: string } = {};
    for (const field of ['displayName', 'avatarUrl', 'bio', 'blogUrl', 'nodeUrl', 'email'] as const) {
      if (typeof body[field] === 'string') input[field] = body[field];
    }
    const readBool = (key: string, presentKey: string): boolean | undefined => {
      if (typeof body[key] === 'boolean') return body[key] as boolean;
      if (body[key] !== undefined) return ['1', 'true', 'on'].includes(String(body[key]).trim().toLowerCase());
      return body[presentKey] === '1' || body[presentKey] === 'true' ? false : undefined;
    };
    const blogPub = readBool('blogUrlPublic', 'blogUrlPublicPresent');
    if (blogPub !== undefined) input.blogUrlPublic = blogPub;
    const nodePub = readBool('nodeUrlPublic', 'nodeUrlPublicPresent');
    if (nodePub !== undefined) input.nodeUrlPublic = nodePub;
    const result = await repo.updateProfileSettings(handle, input);
    const fromVal = typeof body.from === 'string' ? body.from : '';
    return renderSettingsResponse(c, handle, result.ok ? t('profileSaved') : result.error, '', result.ok ? 200 : 400, !result.ok, 'settings-profile', false, fromVal);
  });

  app.post('/settings/verify-domain', async c => {
    const handle = currentHandle();
    if (!handle) return rejectUnauthenticated(c);
    return c.json({ error: 'domain_verification_disabled' }, 410);
  });

  app.post('/settings/rss-sync', async c => {
    const handle = currentHandle();
    if (!handle) return rejectUnauthenticated(c);
    return c.json({ error: 'inbound_rss_sync_disabled' }, 410);
  });

  app.post('/settings/api-keys', apiKeyRateLimit, async c => {
    const handle = currentHandle();
    if (!handle) return rejectUnauthenticated(c);
    const body = await readMutationBody(c);
    const fromVal = typeof body.from === 'string' ? body.from : '';
    try {
      const { rawKey } = await repo.generateApiKey(handle, String(body.name || t('browserExtension')), [
        'read:self',
        'read:shelf',
        'write:log',
        'mark:write',
        'topics:write',
        'articles:write',
      ]);
      return renderSettingsResponse(c, handle, t('keyGenerated'), rawKey, 200, false, 'settings-keys', false, fromVal);
    } catch (error) {
      const message = error instanceof Error ? error.message : t('limits.apiKeyLimitReached');
      if (c.req.header('accept')?.includes('application/json') || c.req.header('content-type')?.includes('application/json')) {
        return c.json({ error: message }, 400);
      }
      return renderSettingsResponse(c, handle, message, '', 400, true, 'settings-keys', false, fromVal);
    }
  });

  app.post('/settings/api-keys/revoke', async c => {
    const handle = currentHandle();
    if (!handle) return rejectUnauthenticated(c);
    const body = await readMutationBody(c);
    const fromVal = typeof body.from === 'string' ? body.from : '';
    await repo.revokeApiKey(handle, String(body.id ?? ''));
    return renderSettingsResponse(c, handle, t('keyRevoked'), '', 200, false, 'settings-keys', false, fromVal);
  });

  app.get('/widgets.js', c => {
    let script = `var TouchedWidgets = { WORK_CARD_STYLES: ${JSON.stringify(WORK_CARD_STYLES)} };\nif (typeof window !== 'undefined') { window.TouchedWidgets = TouchedWidgets; window.__TOUCHED_WIDGET_STYLES__ = TouchedWidgets.WORK_CARD_STYLES; }\n`;
    try {
      const bundlePath = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../packages/widgets/dist/widgets.browser.js');
      script =
        readFileSync(bundlePath, 'utf8') +
        `\nif (typeof window !== 'undefined') { window.TouchedWidgets = TouchedWidgets; window.__TOUCHED_WIDGET_STYLES__ = TouchedWidgets.WORK_CARD_STYLES; }\n`;
    } catch (error) {
      /* fallback to inline stub */
      console.warn('[touched.page] Fallback:', error);
    }
    return c.body(script, 200, {
      'content-type': 'application/javascript; charset=utf-8',
      'access-control-allow-origin': '*',
      'cross-origin-resource-policy': 'cross-origin',
    });
  });
}
