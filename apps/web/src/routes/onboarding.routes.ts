import type { MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie } from 'hono/cookie';
import { t } from '../i18n.js';
import type { WebAppContext } from '../context.js';
import { renderOnboarding } from '../views/onboarding.view.js';
import type { SettingsSectionId } from '../views/settings-nav.js';

const PENDING_COOKIE_NAME = 'tp_oauth_pending';

const ONBOARDING_ERROR_KEYS = {
  invalid_handle: 'onboarding.err.invalid_handle',
  reserved_handle: 'onboarding.err.reserved_handle',
  handle_taken: 'onboarding.err.handle_taken',
  display_name_too_long: 'onboarding.err.display_name_too_long',
  pending_expired: 'onboarding.err.pending_expired',
  account_already_linked: 'onboarding.err.account_already_linked',
  signup_closed: 'auth.err.signup_closed',
} as const;

function mapOnboardingError(code?: string): string {
  const key = (code ?? '').trim().toLowerCase();
  if (Object.hasOwn(ONBOARDING_ERROR_KEYS, key)) {
    return t(ONBOARDING_ERROR_KEYS[key as keyof typeof ONBOARDING_ERROR_KEYS]);
  }
  return t('auth.err.oauth_error');
}

function parsePublicFlag(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  const normalized = String(value ?? '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'on';
}

export interface OnboardingConsentDeps {
  authRateLimit: MiddlewareHandler;
  copyAuthCookies: (c: any, response: Response) => void;
  oauthProviderName: (provider?: string) => string;
  renderSettingsResponse: (
    c: any,
    handle: string,
    message?: string,
    rawKey?: string,
    status?: 200 | 400,
    isError?: boolean,
    initialSection?: SettingsSectionId | '',
  ) => Promise<Response>;
}

export function registerOnboardingAndConsentRoutes(ctx: WebAppContext, deps: OnboardingConsentDeps) {
  const { app, repo, currentHandle, buildDisplayContext, rejectUnauthenticated, publicOrigin, authRequest, readMutationBody } = ctx;
  const { authRateLimit, copyAuthCookies, oauthProviderName, renderSettingsResponse } = deps;

  const forwardOriginHeaders = (c: any): Record<string, string> => {
    const origin = publicOrigin(c);
    const cfIp = c.req.header('cf-connecting-ip');
    const xff = c.req.header('x-forwarded-for');
    return {
      cookie: c.req.header('cookie') || '',
      origin,
      'x-touched-public-origin': origin,
      'x-forwarded-host': c.req.header('x-forwarded-host') || c.req.header('host') || new URL(origin).host,
      'x-forwarded-proto': c.req.header('x-forwarded-proto') || (origin.startsWith('https:') ? 'https' : 'http'),
      ...(cfIp ? { 'cf-connecting-ip': cfIp } : {}),
      ...(xff ? { 'x-forwarded-for': xff } : {}),
    };
  };

  app.get('/onboarding', async c => {
    c.header('Cache-Control', 'no-store');
    const signedInHandle = currentHandle();
    const fallbackRedirect = signedInHandle ? `/@${signedInHandle}` : '/login';
    const pendingCookie = getCookie(c, PENDING_COOKIE_NAME);
    if (!pendingCookie) {
      return c.redirect(fallbackRedirect, 302);
    }

    let pendingProvider = '';
    let hasInvite = false;
    try {
      const response = await authRequest('/api/auth/onboarding/pending', {
        method: 'GET',
        headers: forwardOriginHeaders(c),
      });
      copyAuthCookies(c, response);
      if (response.ok) {
        const data = (await response.json()) as { valid?: boolean; provider?: string; hasInvite?: boolean };
        if (data.valid && typeof data.provider === 'string' && data.provider) {
          pendingProvider = data.provider;
          hasInvite = Boolean(data.hasInvite);
        }
      }
    } catch (error) {
      console.warn('[touched.page] Onboarding pending check failed:', error);
    }

    if (!pendingProvider) {
      deleteCookie(c, PENDING_COOKIE_NAME, { path: '/', secure: publicOrigin(c).startsWith('https:') });
      return c.redirect(fallbackRedirect, 302);
    }

    const display = await buildDisplayContext();
    return c.html(
      renderOnboarding({
        display,
        provider: pendingProvider,
        handleValue: '',
        displayNameValue: '',
        hasInvite,
      }),
    );
  });

  app.post('/auth/onboarding', authRateLimit, async c => {
    c.header('Cache-Control', 'no-store');
    const contentType = (c.req.header('content-type') || '').toLowerCase();
    const wantsJson =
      contentType.includes('application/json') ||
      Boolean(c.req.header('accept')?.includes('application/json')) ||
      c.req.header('x-requested-with') === 'fetch';

    const pendingCookie = getCookie(c, PENDING_COOKIE_NAME);
    if (!pendingCookie) {
      return wantsJson
        ? c.json({ ok: false, code: 'pending_expired', error: mapOnboardingError('pending_expired') }, 401)
        : c.redirect('/login?error=state_mismatch', 302);
    }

    const body = await readMutationBody(c);
    const rawHandle = typeof body.handle === 'string' ? body.handle.trim() : '';
    const rawDisplayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';

    let response: Response;
    try {
      response = await authRequest('/api/auth/onboarding', {
        method: 'POST',
        headers: {
          ...forwardOriginHeaders(c),
          'content-type': 'application/json',
        },
        body: JSON.stringify({ handle: rawHandle, displayName: rawDisplayName }),
      });
    } catch (error) {
      console.warn('[touched.page] Onboarding submit failed:', error);
      const display = await buildDisplayContext();
      return wantsJson
        ? c.json({ ok: false, error: t('authUnavailable') }, 503)
        : c.html(
            renderOnboarding({
              display,
              provider: 'OAuth',
              handleValue: rawHandle,
              displayNameValue: rawDisplayName,
              message: t('authUnavailable'),
              isError: true,
            }),
            503,
          );
    }

    copyAuthCookies(c, response);
    let result: { ok?: boolean; handle?: string; redirectTo?: string; code?: string; provider?: string } = {};
    try {
      result = (await response.json()) as typeof result;
    } catch (error) {
      console.warn('[touched.page] Failed to parse onboarding response:', error instanceof Error ? error.name : 'parse_error');
    }

    if (response.ok && result.ok && result.handle) {
      const target = result.redirectTo || `/@${result.handle}`;
      return wantsJson
        ? c.json({ ok: true, handle: result.handle, redirectTo: target })
        : c.redirect(target, 303);
    }

    const code = result.code || (response.status === 401 ? 'pending_expired' : 'oauth_error');
    const errMsg = mapOnboardingError(code);
    if (code === 'pending_expired' || response.status === 401) {
      deleteCookie(c, PENDING_COOKIE_NAME, { path: '/', secure: publicOrigin(c).startsWith('https:') });
      return wantsJson
        ? c.json({ ok: false, code: 'pending_expired', error: errMsg }, 401)
        : c.redirect('/login?error=state_mismatch', 302);
    }

    if (code === 'signup_closed' || response.status === 403) {
      deleteCookie(c, PENDING_COOKIE_NAME, { path: '/', secure: publicOrigin(c).startsWith('https:') });
      return wantsJson
        ? c.json({ ok: false, error: 'signup_closed', code: 'signup_closed', message: errMsg }, 403)
        : c.redirect('/login?error=signup_closed', 302);
    }
    const status = response.status === 409 ? 409 : 400;
    if (wantsJson) {
      return c.json({ ok: false, code, error: errMsg }, status);
    }
    const display = await buildDisplayContext();
    return c.html(
      renderOnboarding({
        display,
        provider: result.provider || 'OAuth',
        handleValue: rawHandle,
        displayNameValue: rawDisplayName,
        message: errMsg,
        isError: true,
      }),
      status,
    );
  });

  app.post('/settings/oauth-visibility', async c => {
    const handle = currentHandle();
    if (!handle) return rejectUnauthenticated(c);
    const contentType = (c.req.header('content-type') || '').toLowerCase();
    const wantsJson =
      contentType.includes('application/json') ||
      Boolean(c.req.header('accept')?.includes('application/json')) ||
      c.req.header('x-requested-with') === 'fetch';
    const body = await readMutationBody(c);
    const provider = typeof body.provider === 'string' ? body.provider.trim().toLowerCase() : '';
    const providerAccountId = typeof body.providerAccountId === 'string' && body.providerAccountId.trim()
      ? body.providerAccountId.trim()
      : undefined;
    const isPublic = parsePublicFlag(body.isPublic);

    const result = await repo.setOAuthAccountVisibility(handle, { provider, providerAccountId, isPublic });
    if (!result.ok) {
      return wantsJson
        ? c.json({ ok: false, error: result.error }, result.status)
        : renderSettingsResponse(c, handle, result.error, '', 400, true, 'settings-profile');
    }

    const providerLabel = oauthProviderName(provider);
    const message = result.isPublic
      ? t('settings.oauthVisibilitySavedPublic', { provider: providerLabel })
      : t('settings.oauthVisibilitySavedPrivate', { provider: providerLabel });
    if (wantsJson) {
      return c.json({
        ok: true,
        provider,
        isPublic: result.isPublic,
        statusLabel: result.isPublic ? t('settings.visibilityPublic') : t('settings.visibilityPrivate'),
        message,
      });
    }
    return renderSettingsResponse(c, handle, message, '', 200, false, 'settings-profile');
  });
}
