import { t } from '../i18n.js';
import { renderLogin, renderSettings, demoEnabled } from '../views/settings.view.js';
import type { SettingsSectionId } from '../views/settings-nav.js';
import type { OAuthProviderAvailability } from '../persistence.js';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { validateAndNormalizeEmail, validateHandle } from '../auth-utils.js';
import { DISPLAY_NAME_MAX_WEIGHT, weightedTextLength } from '../utils/limits.js';
import { httpUrl } from '../data/memory-repository.js';
import { createImageProxyHandler } from '../utils/image-cache.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { normalizeInviteCode } from '../utils/invite-codes.js';
import { sanitizeSafeRelativePath } from '../utils/work-discovery.js';
import { isEmailAuthAllowed, isSignupAllowedForUserCount } from '../utils/self-host.js';
import { registerOnboardingAndConsentRoutes } from './onboarding.routes.js';
import { applyInviteCodeAfterEmailAuth, registerStandaloneInviteRoutes, resolveLoginInviteCode } from './invites.routes.js';
import { registerAuthSettingsStaticRoutes } from './auth-settings-static.js';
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
  email_auth_disabled: 'auth.err.email_auth_disabled',
  ticket_expired: 'auth.err.ticket_expired',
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
    return renderLogin({
      display,
      message,
      isError,
      providers,
      isDemoEnabled,
      demoAccounts,
      activeAuthTab: signupOpen ? activeAuthTab : 'signin',
      returnTo,
      inviteCode,
      signupOpen,
      emailAuthAllowed: isEmailAuthAllowed(),
      googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || '',
    });
  };

  const renderSettingsResponse = async (
    c: any, handle: string, message = '', rawKey = '', status: 200 | 400 = 200,
    isError = status >= 400, initialSection: SettingsSectionId | '' = '', mobileSavedNotice = false, fromOverride = '', inviteCode = '',
  ) => {
    const data = await repo.getSettingsPageData(handle);
    if (!data) return c.redirect(ctx.loginPath, 302);
    const display = await buildDisplayContext({ tierLabels: data.study.tierLabels, avatars: data.avatars });
    const origin = publicOrigin(c);
    c.header('Cache-Control', 'no-store');
    return c.html(
      renderSettings({
        display, study: data.study, profile: data.profile, canPublishPublicly: data.canPublishPublicly,
        isAdmin: data.isAdmin, adminInvites: data.adminInvites, inviteCode,
        personalizationEnabled: data.personalizationEnabled, nsfwMode: data.nsfwMode, defaultWorkVisibility: data.defaultWorkVisibility, catalogByokSyncEnabled: data.catalogByokSyncEnabled, mutes: data.mutes,
        providers: getConfiguredOAuthProviders(), emailAuthAllowed: isEmailAuthAllowed(), message, isError, rawKey,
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
    const viewer = currentHandle();
    const rawQueryInvite = normalizeInviteCode(c.req.query('invite'));
    if (viewer && rawQueryInvite) {
      return c.redirect(`/settings?invite=${encodeURIComponent(rawQueryInvite)}#settings-account`, 302);
    }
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
    if (!isEmailAuthAllowed()) {
      const isJsonReq =
        c.req.header('accept')?.includes('application/json') ||
        c.req.header('content-type')?.includes('application/json') ||
        c.req.header('x-requested-with') === 'fetch';
      if (isJsonReq) return c.json({ error: 'email_auth_disabled' }, 403);
      return c.redirect('/login?error=email_auth_disabled', 303);
    }
    if (signup && !isSignupAllowedForUserCount(await repo.countUsers())) {
      return c.json({ error: 'signup_closed', message: t('selfHost.signupClosed') }, 403);
    }
    const body = await readMutationBody(c);
    try {
      const email = validateAndNormalizeEmail(String(body.email ?? '')).normalizedEmail;
      let handle = '';
      if (signup) {
        const handleCheck = validateHandle(String(body.handle ?? ''));
        if (!handleCheck.ok) {
          throw new Error(handleCheck.code === 'reserved_handle' ? t('onboarding.err.reserved_handle') : t('invalidHandle'));
        }
        handle = handleCheck.handle;
        if (await repo.hasStudy(handle)) throw new Error(t('invalidHandle'));
        const rawDisplayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
        if (rawDisplayName && weightedTextLength(rawDisplayName) > DISPLAY_NAME_MAX_WEIGHT) {
          throw new Error(t('limits.displayNameTooLong'));
        }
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
            handle: signup ? handle : `reader_${String(result.user.id).replace(/[^a-z0-9]/gi, '').slice(0, 9)}`,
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

  const proxyAuthToServer = async (c: any) => {
    try {
      if (!isEmailAuthAllowed() && (c.req.path === '/api/auth/sign-up/email' || c.req.path === '/api/auth/sign-in/email')) {
        return c.json({ error: 'email_auth_disabled' }, 403);
      }
      if (c.req.method === 'GET' && c.req.path === '/api/auth/sign-in/social') {
        const provider = encodeURIComponent(c.req.query('provider') || '');
        const params = new URLSearchParams();
        for (const key of ['intent', 'returnTo', 'invite', 'app', 'app_login', 'app_port'] as const) {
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
      for (const hKey of ['content-type', 'accept', 'accept-language', 'authorization', 'x-user-id', 'cf-connecting-ip', 'x-forwarded-for']) {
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
  };
  app.get('/auth/google', authRateLimit, proxyAuthToServer);
  app.get('/auth/github', authRateLimit, proxyAuthToServer);
  app.get('/auth/linuxdo', authRateLimit, proxyAuthToServer);
  app.get('/auth/app-exchange', authRateLimit, proxyAuthToServer);
  app.all('/api/auth/*', proxyAuthToServer);
  }

  const handleImageProxy = createImageProxyHandler({
    fetchPublic: (url, opts) => repo.fetchPublic(url, opts),
    validateUrl: httpUrl,
    allowUrl: ctx.allowImageProxyUrl,
    cacheOptions: ctx.options.imageCache,
    rateLimit: {
      limit: rateLimits?.imageProxy?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_IMAGE_PROXY_MAX', 240),
      windowMs: rateLimits?.imageProxy?.windowMs ?? defaultWindowMs,
      trustProxy: rateLimits?.trustProxy,
    },
  });
  app.get('/api/proxy/image', handleImageProxy);
  app.get('/api/image-proxy', handleImageProxy);

  registerAuthSettingsStaticRoutes(ctx);

  app.get('/settings', async c => {
    const handle = currentHandle();
    if (!handle) return c.redirect(ctx.loginPath, 302);
    const errCode = c.req.query('error');
    const linked = c.req.query('linked');
    const inviteCode = normalizeInviteCode(c.req.query('invite')) || '';
    if (errCode) {
      return renderSettingsResponse(c, handle, mapOAuthErrorMessage(errCode), '', 200, true, 'settings-profile', false, '', inviteCode);
    }
    if (linked) {
      return renderSettingsResponse(c, handle, t('settings.accountLinked', { provider: oauthProviderName(linked) }), '', 200, false, 'settings-profile', false, '', inviteCode);
    }
    const saved = c.req.query('saved') === '1';
    const keyCreated = c.req.query('keyCreated') === '1';
    const initialSection: SettingsSectionId | '' = keyCreated ? 'settings-keys' : saved ? 'settings-profile' : inviteCode ? 'settings-account' : '';
    return renderSettingsResponse(c, handle, saved ? t('profileSaved') : '', '', 200, false, initialSection, saved, '', inviteCode);
  });

  app.post('/settings/profile', async c => {
    const handle = currentHandle();
    if (!handle) return rejectUnauthenticated(c);
    const body = await readMutationBody(c);
    const input: { displayName?: string; avatarUrl?: string; bio?: string; blogUrl?: string; blogUrlPublic?: boolean; nodeUrl?: string; nodeUrlPublic?: boolean; email?: string } = {};
    const fields = isEmailAuthAllowed()
      ? (['displayName', 'avatarUrl', 'bio', 'blogUrl', 'nodeUrl', 'email'] as const)
      : (['displayName', 'avatarUrl', 'bio', 'blogUrl', 'nodeUrl'] as const);
    for (const field of fields) {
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
}
