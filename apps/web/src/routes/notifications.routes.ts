import type { WebAppContext } from '../context.js';
import { renderNotificationsPage } from '../views/notifications.view.js';

export function registerNotificationWebRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, buildDisplayContext, rejectUnauthenticated } = ctx;

  app.get('/notifications', async c => {
    if (ctx.options.personalNode || ctx.singleTenantHandle) return c.notFound();
    const viewer = currentHandle();
    if (!viewer) {
      return c.redirect(`${ctx.loginPath}?returnTo=${encodeURIComponent('/notifications')}`, 302);
    }
    const [display, initialPage] = await Promise.all([
      buildDisplayContext(),
      repo.getNotificationsPage
        ? repo.getNotificationsPage(viewer, { limit: 20 })
        : Promise.resolve({ hasUnread: false, unreadCount: 0, items: [], nextCursor: null }),
    ]);
    c.header('Cache-Control', 'private, no-store');
    return c.html(
      renderNotificationsPage({
        display,
        viewerHandle: viewer,
        initialPage,
      }),
    );
  });

  if (ctx.options.apiFetch) return;

  app.get('/api/notifications', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const rawLimit = Number(c.req.query('limit') ?? 20);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(50, Math.max(1, Math.floor(rawLimit))) : 20;
    const cursor = c.req.query('cursor') ?? null;
    const page = repo.getNotificationsPage
      ? await repo.getNotificationsPage(viewer, { limit, cursor })
      : { hasUnread: false, unreadCount: 0, items: [], nextCursor: null };
    c.header('Cache-Control', 'private, no-store');
    return c.json(page, 200);
  });

  app.post('/api/notifications/mark-read', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const rawBody = (await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid mark-read JSON body:', error);
      return {};
    })) as Record<string, unknown> | null;
    const ids = Array.isArray(rawBody?.ids)
      ? rawBody.ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : undefined;
    const all = rawBody?.all === true;
    const result = repo.markNotificationsRead
      ? await repo.markNotificationsRead(viewer, { ids, all })
      : { ok: true as const, markedRead: 0, hasUnread: false };
    c.header('Cache-Control', 'private, no-store');
    return c.json(result, 200);
  });
}
