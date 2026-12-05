import type { WebAppContext } from '../context.js';
import { withDisplayContext } from '../i18n.js';
import {
  clampDiscoverFeedLimit,
  parseDiscoverFeedKind,
  parseDiscoverFeedTab,
  parseExcludeIdsParam,
} from '../utils/discover-feed-helpers.js';
import { parseNsfwModeStrict } from '../utils/nsfw.js';
import { parseDefaultWorkVisibilityStrict } from '../utils/work-visibility.js';
import { validateCatalogByokInput } from '../utils/catalog-byok-crypto.js';
import { renderDiscoverFeedItemsHtml } from '../views/discover-infinite-cards.js';

export function registerStandaloneDiscoverMutesRoutes(ctx: WebAppContext) {
  if (ctx.options.apiFetch) return;
  const { app, repo, currentHandle, buildDisplayContext, rejectUnauthenticated } = ctx;

  app.get('/api/discover/feed', async c => {
    const viewer = currentHandle();
    const tab = parseDiscoverFeedTab(c.req.query('tab') || c.req.query('feed'));
    const kind = parseDiscoverFeedKind(c.req.query('kind'));
    const lang = c.req.query('lang') || 'all';
    const cursor = c.req.query('cursor') || null;
    const exclude = parseExcludeIdsParam(c.req.query('exclude'));
    const limit = clampDiscoverFeedLimit(c.req.query('limit'));
    const rawPersonalized = c.req.query('personalized');
    const personalized =
      rawPersonalized === '0' || rawPersonalized === 'false'
        ? false
        : rawPersonalized === '1' || rawPersonalized === 'true'
          ? true
          : undefined;
    const lastDayKey = (c.req.query('lastDay') || '').trim();

    const page = await repo.getDiscoverFeedPage(viewer, {
      tab,
      kind,
      lang,
      cursor,
      exclude,
      limit,
      personalized,
    });
    const display = await buildDisplayContext({ avatars: page.avatars });
    const rendered = withDisplayContext(display, () =>
      renderDiscoverFeedItemsHtml({
        items: page.items,
        works: page.works,
        cloudContentBase: page.cloudContentBase,
        localWorkByCloudId: page.localWorkByCloudId,
        viewerHandle: viewer,
        viewerStatesByWorkId: page.viewerStatesByWorkId,
        tabName: tab === 'following' ? 'following' : 'latest',
        initialLastDayKey: lastDayKey,
        showDaySeparators: !(tab === 'recommended' && page.personalized),
      }),
    );

    c.header('Cache-Control', 'no-store');
    return c.json({
      items: page.items,
      html: rendered.html,
      lastDayKey: rendered.lastDayKey,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
      feedMode: page.feedMode,
      personalized: page.personalized,
    });
  });

  app.get('/api/me/mutes', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const data = await repo.getUserMutes(viewer);
    c.header('Cache-Control', 'no-store');
    return c.json(data, 200);
  });

  app.post('/api/me/mutes', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const body = (await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid mute payload:', error);
      return {};
    })) as Record<string, unknown>;
    const targetType = String(body.targetType || '').trim();
    if (targetType === 'work' && typeof body.workId === 'string' && body.workId.trim()) {
      const result = await repo.addUserMute(viewer, { targetType: 'work', workId: body.workId.trim() });
      return result.ok ? c.json(result, 200) : c.json({ error: result.error }, result.status);
    }
    if (targetType === 'user' && typeof body.handle === 'string' && body.handle.trim()) {
      const result = await repo.addUserMute(viewer, { targetType: 'user', handle: body.handle.trim() });
      return result.ok ? c.json(result, 200) : c.json({ error: result.error }, result.status);
    }
    return c.json({ error: 'invalid_mute_target' }, 400);
  });

  app.delete('/api/me/mutes/:id', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const result = await repo.deleteUserMute(viewer, c.req.param('id') ?? '');
    return result.ok ? c.json(result, 200) : c.json({ error: result.error }, result.status);
  });

  app.patch('/api/me/preferences', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const body = (await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid preferences payload:', error);
      return {};
    })) as Record<string, unknown> | null;
    const { personalizationEnabled, nsfwMode: rawMode, defaultWorkVisibility: rawDefaultVis } = body ?? {};
    if (personalizationEnabled !== undefined && typeof personalizationEnabled !== 'boolean') {
      return c.json({ error: 'invalid_personalization_flag' }, 400);
    }
    const nsfwMode = parseNsfwModeStrict(rawMode);
    if (rawMode !== undefined && !nsfwMode) return c.json({ error: 'invalid_nsfw_mode' }, 400);
    const defaultWorkVisibility = parseDefaultWorkVisibilityStrict(rawDefaultVis);
    if (rawDefaultVis !== undefined && !defaultWorkVisibility) {
      return c.json({ error: 'invalid_default_work_visibility' }, 400);
    }
    if (personalizationEnabled === undefined && !nsfwMode && !defaultWorkVisibility) {
      return c.json({ error: 'invalid_preferences' }, 400);
    }
    const result = await repo.updateUserPreferences(viewer, {
      personalizationEnabled,
      nsfwMode: nsfwMode ?? undefined,
      defaultWorkVisibility: defaultWorkVisibility ?? undefined,
    });
    if (!result.ok) return c.json({ error: result.error }, result.status);
    return c.json(
      {
        ok: true,
        ...(personalizationEnabled !== undefined ? { personalizationEnabled: result.personalizationEnabled } : {}),
        ...(nsfwMode ? { nsfwMode: result.nsfwMode } : {}),
        ...(defaultWorkVisibility ? { defaultWorkVisibility: result.defaultWorkVisibility } : {}),
      },
      200,
    );
  });

  const handleUnbindOAuth = async (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const provider = (c.req.param('provider') ?? '').trim().toLowerCase();
    const rawBody =
      c.req.method === 'DELETE'
        ? null
        : ((await c.req.json().catch((error: unknown) => {
            console.warn('[touched.page] Invalid unbind OAuth payload:', error);
            return null;
          })) as Record<string, unknown> | null);
    const providerAccountId =
      (typeof rawBody?.providerAccountId === 'string' && rawBody.providerAccountId.trim()) ||
      (c.req.query('providerAccountId') || '').trim() ||
      undefined;
    const result = await repo.unbindOAuthAccount(viewer, { provider, providerAccountId });
    c.header('Cache-Control', 'no-store');
    if (!result.ok) {
      return c.json({ ok: false, code: result.code, error: result.error }, result.status);
    }
    return c.json(result, 200);
  };
  app.delete('/api/me/oauth/:provider', handleUnbindOAuth);
  app.post('/api/me/oauth/:provider/unbind', handleUnbindOAuth);

  const handleChangeHandle = async (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const rawBody = (await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid handle change payload:', error);
      return {};
    })) as Record<string, unknown> | null;
    const result = await repo.changeHandle(viewer, rawBody?.handle);
    c.header('Cache-Control', 'no-store');
    if (!result.ok) {
      return c.json(
        {
          ok: false,
          code: result.code,
          error: result.error,
          ...(result.nextChangeAt ? { nextChangeAt: result.nextChangeAt } : {}),
          ...(result.remainingMs !== undefined ? { remainingMs: result.remainingMs } : {}),
          ...(result.remainingDays !== undefined ? { remainingDays: result.remainingDays } : {}),
        },
        result.status,
      );
    }
    return c.json(result, 200);
  };
  app.post('/api/me/handle', handleChangeHandle);
  app.patch('/api/me/handle', handleChangeHandle);

  app.delete('/api/me', async c => {
    c.header('Cache-Control', 'private, no-store');
    if (c.req.header('Authorization')) {
      return c.json({ ok: false, error: 'api_key_not_allowed' }, 403);
    }
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const rawBody = (await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid account delete payload:', error);
      return null;
    })) as Record<string, unknown> | null;
    if (!repo.deleteAccount) return c.json({ ok: false, error: 'not_supported' }, 501);
    const result = await repo.deleteAccount(viewer, rawBody?.confirmHandle);
    if (!result.ok) {
      return c.json({ ok: false, code: result.code, error: result.error }, result.status);
    }
    for (const name of [
      'tp_session_user',
      'better-auth.session_token',
      'better-auth.session_data',
      '__Secure-better-auth.session_token',
      '__Secure-better-auth.session_data',
    ]) {
      const securePart = name.startsWith('__Secure-') ? '; Secure' : '';
      c.header('Set-Cookie', `${name}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${securePart}`, { append: true });
    }
    return c.json({ ok: true }, 200);
  });

  const rejectApiKeyOnCatalogKeys = (c: any) => {
    c.header('Cache-Control', 'private, no-store');
    if (c.req.header('Authorization') || c.req.header('X-API-Key')) {
      return c.json({ ok: false, error: 'api_key_not_allowed' }, 403);
    }
    return null;
  };

  app.get('/api/me/catalog-keys', async c => {
    const blocked = rejectApiKeyOnCatalogKeys(c);
    if (blocked) return blocked;
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (!repo.getCatalogKeys) return c.json({ ok: false, error: 'not_supported' }, 501);
    const data = await repo.getCatalogKeys(viewer);
    return c.json({ ok: true, ...data }, 200);
  });

  app.put('/api/me/catalog-keys', async c => {
    const blocked = rejectApiKeyOnCatalogKeys(c);
    if (blocked) return blocked;
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (!repo.saveCatalogKeys) return c.json({ ok: false, error: 'not_supported' }, 501);
    const rawBody = await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid catalog keys JSON payload:', error instanceof Error ? error.name : 'parse_error');
      return null;
    });
    const parsed = validateCatalogByokInput(rawBody);
    if (!parsed.ok) return c.json({ ok: false, error: parsed.error }, 400);
    const result = await repo.saveCatalogKeys(viewer, parsed.keys);
    return c.json(result, 200);
  });

  app.delete('/api/me/catalog-keys', async c => {
    const blocked = rejectApiKeyOnCatalogKeys(c);
    if (blocked) return blocked;
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (!repo.deleteCatalogKeys) return c.json({ ok: false, error: 'not_supported' }, 501);
    const result = await repo.deleteCatalogKeys(viewer);
    return c.json(result, 200);
  });
}
