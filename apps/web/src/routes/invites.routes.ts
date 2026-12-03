import type { MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { WebAppContext } from '../context.js';
import {
  INVITE_CODE_COOKIE,
  INVITE_CODE_TTL_SECONDS,
  normalizeInviteCode,
} from '../utils/invite-codes.js';

export function resolveLoginInviteCode(c: any, secure: boolean): string {
  const fromQuery = normalizeInviteCode(c.req.query('invite'));
  if (fromQuery) {
    setCookie(c, INVITE_CODE_COOKIE, fromQuery, {
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: INVITE_CODE_TTL_SECONDS,
      secure,
    });
    return fromQuery;
  }
  return normalizeInviteCode(getCookie(c, INVITE_CODE_COOKIE)) || '';
}

export async function applyInviteCodeAfterEmailAuth(
  c: any,
  ctx: WebAppContext,
  ownerHandle: string,
  bodyInvite: unknown,
  signup: boolean,
): Promise<void> {
  const inviteCode =
    normalizeInviteCode(bodyInvite) ||
    normalizeInviteCode(getCookie(c, INVITE_CODE_COOKIE));
  if (!inviteCode) return;
  try {
    if (ctx.repo.redeemInviteCode) {
      await ctx.repo.redeemInviteCode(ownerHandle, inviteCode, {
        skipIfAlreadyPublishable: !signup,
      });
    }
  } catch (error) {
    console.warn('[touched.page] Invite redemption after email auth skipped:', error);
  } finally {
    deleteCookie(c, INVITE_CODE_COOKIE, {
      path: '/',
      secure: ctx.publicOrigin(c).startsWith('https:'),
    });
  }
}

export function registerStandaloneInviteRoutes(ctx: WebAppContext, authRateLimit: MiddlewareHandler): void {
  if (ctx.options.apiFetch) return;
  const { app, repo, currentHandle } = ctx;

  app.post('/api/me/redeem-invite', authRateLimit, async c => {
    c.header('Cache-Control', 'no-store');
    const handle = currentHandle();
    if (!handle) return c.json({ ok: false, error: 'unauthorized' }, 401);
    const body = (await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid redeem-invite JSON body:', error);
      return null;
    })) as Record<string, unknown> | null;
    if (!repo.redeemInviteCode) return c.json({ ok: false, error: 'not_supported' }, 501);
    const result = await repo.redeemInviteCode(handle, typeof body?.code === 'string' ? body.code : '');
    if (!result.ok) return c.json({ ok: false, code: result.code, error: result.error }, result.status);
    return c.json(result, 200);
  });

  app.get('/api/admin/invites', async c => {
    c.header('Cache-Control', 'no-store');
    const handle = currentHandle();
    if (!handle) return c.json({ ok: false, error: 'unauthorized' }, 401);
    if (!repo.listAdminInvites) return c.json({ ok: false, error: 'not_supported' }, 501);
    const result = await repo.listAdminInvites(handle);
    if (!result.ok) return c.json({ ok: false, error: result.error }, result.status);
    return c.json(result, 200);
  });

  app.post('/api/admin/invites', async c => {
    c.header('Cache-Control', 'no-store');
    const handle = currentHandle();
    if (!handle) return c.json({ ok: false, error: 'unauthorized' }, 401);
    if (!repo.createAdminInvite) return c.json({ ok: false, error: 'not_supported' }, 501);
    const body = (await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid create-invite JSON body:', error);
      return null;
    })) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') return c.json({ ok: false, error: 'invalid_json' }, 400);
    const result = await repo.createAdminInvite(handle, {
      maxUses: body.maxUses === undefined ? 1 : Number(body.maxUses),
      expiresInDays:
        body.expiresInDays === undefined || body.expiresInDays === null || body.expiresInDays === ''
          ? null
          : Number(body.expiresInDays),
      note: typeof body.note === 'string' ? body.note : '',
    });
    if (!result.ok) return c.json({ ok: false, error: result.error }, result.status);
    return c.json(result, 201);
  });

  app.post('/api/admin/invites/:id/revoke', async c => {
    c.header('Cache-Control', 'no-store');
    const handle = currentHandle();
    if (!handle) return c.json({ ok: false, error: 'unauthorized' }, 401);
    if (!repo.revokeAdminInvite) return c.json({ ok: false, error: 'not_supported' }, 501);
    const result = await repo.revokeAdminInvite(handle, c.req.param('id') ?? '');
    if (!result.ok) return c.json({ ok: false, error: result.error }, result.status);
    return c.json(result, 200);
  });
}
