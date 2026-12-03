import { t } from '../i18n.js';
import { renderTopicEditPage } from '../views/topic-edit.view.js';
import { renderTopicPage } from '../views/topic-page.view.js';
import { renderPosterStudioPage } from '../views/poster.view.js';
import type { WebAppContext } from '../context.js';

export function registerSpaceTopicPageRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, buildDisplayContext } = ctx;

  const handleGetPoster = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    if (!rawHandle) return c.notFound();
    const data = await repo.getPosterStudioData(rawHandle, currentHandle());
    if (!data) return c.notFound();
    const display = await buildDisplayContext({ tierLabels: data.tierLabels, avatars: data.avatars });
    return c.html(
      renderPosterStudioPage({
        display,
        siteOrigin: ctx.publicOrigin(c),
        study: data.study,
        works: data.works,
        options: {
          topicId: c.req.query('topic'),
          category: c.req.query('cat'),
          tiersParam: c.req.query('tiers'),
        },
      }),
    );
  };
  app.get('/@:handle/poster', handleGetPoster);
  app.get('/:handle{@[^/]+}/poster', handleGetPoster);
  app.get('/poster', (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return c.redirect(ctx.loginPath, 302);
    return c.redirect(`/@${encodeURIComponent(viewer)}/poster`, 302);
  });

  const handleGetTopicNew = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const viewer = currentHandle();
    if (!viewer) return c.redirect(ctx.loginPath, 302);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const data = await repo.getTopicEditPageData(rawHandle, undefined, t('library.globalRankings'));
    if (!data) return c.notFound();
    const display = await buildDisplayContext({ tierLabels: data.tierLabels, avatars: data.avatars });
    return c.html(
      renderTopicEditPage({
        display,
        handle: data.handle,
        study: data.study,
        works: data.works,
        preselectWorkId: c.req.query('workId') || '',
        from: c.req.query('from') || '',
        referer: c.req.header('referer') || '',
        requestOrigin: ctx.publicOrigin(c),
      }),
    );
  };
  app.get('/@:handle/topics/new', handleGetTopicNew);
  app.get('/:handle{@[^/]+}/topics/new', handleGetTopicNew);

  const handleGetTopicEdit = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const topicId = c.req.param('topicId') ?? '';
    const viewer = currentHandle();
    if (!viewer) return c.redirect(ctx.loginPath, 302);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const data = await repo.getTopicEditPageData(rawHandle, topicId, t('library.globalRankings'));
    if (!data) return c.notFound();
    const display = await buildDisplayContext({ tierLabels: data.tierLabels, avatars: data.avatars });
    return c.html(
      renderTopicEditPage({
        display,
        handle: data.handle,
        study: data.study,
        works: data.works,
        topic: data.topic,
        preselectWorkId: '',
        from: c.req.query('from') || '',
        referer: c.req.header('referer') || '',
        requestOrigin: ctx.publicOrigin(c),
      }),
    );
  };
  app.get('/@:handle/topics/:topicId/edit', handleGetTopicEdit);
  app.get('/:handle{@[^/]+}/topics/:topicId/edit', handleGetTopicEdit);

  const handleGetTopicPage = async (c: any) => {
    const topicId = (c.req.param('topicId') ?? '').trim();
    if (!topicId || topicId === 'new' || topicId === 'global') return c.notFound();
    const data = await repo.getTopicPageData(topicId, currentHandle());
    if (!data) return c.notFound();
    if (data.topic.id !== topicId) {
      const qs = new URL(c.req.url).search;
      return c.redirect(`/t/${encodeURIComponent(data.topic.id)}${qs}`, 301);
    }
    if (data.topic.visibility !== 'public') {
      c.header('Cache-Control', 'private, no-store');
    }
    const display = await buildDisplayContext({ tierLabels: data.owner.tierLabels, avatars: data.avatars });
    const initialView = c.req.query('view') === 'tier' ? 'tier' : 'list';
    return c.html(
      renderTopicPage({
        display,
        siteOrigin: ctx.publicOrigin(c),
        data,
        initialView,
      }),
    );
  };
  app.get('/t/:topicId', handleGetTopicPage);

  const handleGetHandleTopicAlias = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '').trim();
    const topicId = (c.req.param('topicId') ?? '').trim();
    if (!rawHandle || !topicId || topicId === 'new' || topicId === 'global') return c.notFound();
    const data = await repo.getTopicPageData(topicId, currentHandle(), { expectedHandle: rawHandle });
    if (!data) return c.notFound();
    const qs = new URL(c.req.url).search;
    return c.redirect(`/t/${encodeURIComponent(data.topic.id)}${qs}`, 302);
  };
  app.get('/@:handle/topics/:topicId', handleGetHandleTopicAlias);
  app.get('/:handle{@[^/]+}/topics/:topicId', handleGetHandleTopicAlias);
}

export function registerSpaceTopicMutationRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, rejectUnauthenticated, readMutationBody } = ctx;

  app.post('/:handle{@[^/]+}/tier-reset', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const handle = c.req.param('handle').replace(/^@/, '');
    if (handle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const body = await readMutationBody(c);
    const result = await repo.resetTiers(handle, {
      topicId: String(body.topicId ?? body.topic ?? '').trim() || undefined,
      category: body.category ? String(body.category) : undefined,
      tag: body.tag ? String(body.tag) : undefined,
    });
    const wantsJson =
      c.req.header('content-type')?.includes('application/json') || c.req.header('accept')?.includes('application/json');
    if (result.topic) {
      return wantsJson
        ? c.json({ ok: true, count: result.count, topic: result.topic })
        : c.redirect(`/@${handle}?tab=library&view=tiermaker&topic=${encodeURIComponent(result.topic.id)}`, 303);
    }
    return c.req.header('content-type')?.includes('application/json')
      ? c.json({ ok: true, count: result.count })
      : c.redirect(`/@${handle}?tab=library&view=tiermaker`, 303);
  });

  const handleCreateTopic = async (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const handle = c.req.param('handle').replace(/^@/, '');
    if (handle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const topicIdParam = c.req.param('topicId');
    const contentType = c.req.header('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body: Record<string, any> = isJson
      ? await c.req.json().catch(() => ({}))
      : await c.req.parseBody({ all: true }).catch(() => ({}));

    const result = await repo.saveTopic(handle, topicIdParam, { body, isJson });
    if (result.kind === 'not_found') return c.notFound();
    if (result.kind === 'error') return c.json({ error: result.error }, result.status);

    const wantsJson = c.req.header('accept')?.includes('application/json') || isJson;
    if (result.kind === 'saved_global') {
      if (wantsJson) return c.json({ ok: true, tierLabels: result.tierLabels });
      if (body.afterSave === 'tiermaker') {
        return c.redirect(`/@${encodeURIComponent(handle)}?tab=library&view=tiermaker`, 303);
      }
      const rawReturnTo = String(body.returnTo ?? '').trim();
      const safeReturnTo =
        rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : `/@${encodeURIComponent(handle)}?tab=library`;
      return c.redirect(safeReturnTo, 303);
    }

    if (wantsJson) return c.json({ ok: true, topic: result.topic });
    if (body.afterSave === 'tiermaker') {
      return c.redirect(
        `/@${encodeURIComponent(handle)}?tab=library&view=tiermaker&topic=${encodeURIComponent(result.topic.id)}`,
        303,
      );
    }
    const rawReturnTo = String(body.returnTo ?? '').trim();
    const safeReturnTo =
      rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : `/@${handle}?tab=library`;
    return c.redirect(safeReturnTo, 303);
  };
  app.post('/@:handle/topics', handleCreateTopic);
  app.post('/:handle{@[^/]+}/topics', handleCreateTopic);
  app.post('/@:handle/topics/:topicId/edit', handleCreateTopic);
  app.post('/:handle{@[^/]+}/topics/:topicId/edit', handleCreateTopic);

  const handleDeleteTopic = async (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const handle = c.req.param('handle').replace(/^@/, '');
    const topicId = c.req.param('topicId') ?? '';
    if (handle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const deleted = await repo.deleteTopic(handle, topicId);
    if (!deleted) return c.notFound();
    if (c.req.header('accept')?.includes('application/json') || c.req.header('content-type')?.includes('application/json')) {
      return c.json({ ok: true });
    }
    return c.redirect(`/@${handle}?tab=library`, 303);
  };
  app.post('/@:handle/topics/:topicId/delete', handleDeleteTopic);
  app.post('/:handle{@[^/]+}/topics/:topicId/delete', handleDeleteTopic);

  const handleTierSave = async (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const handle = c.req.param('handle').replace(/^@/, '');
    if (handle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const body = await readMutationBody(c);
    const result = await repo.saveTierBatch(handle, {
      topicId: String(body.topicId ?? '').trim() || undefined,
      tiers: body.tiers,
    });
    if (!result.ok) return c.json({ error: result.error }, result.status);
    return result.topic ? c.json({ ok: true, topic: result.topic }) : c.json({ ok: true });
  };
  app.post('/:handle{@[^/]+}/tier-batch', handleTierSave);
  app.post('/:handle{@[^/]+}/tier-save', handleTierSave);

  const handleTierMove = async (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    if (!rawHandle || rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const body = await c.req.json().catch(() => ({}));
    const result = await repo.moveTierItem(rawHandle, {
      workId: String(body.workId ?? '').trim(),
      targetTier: String(body.targetTier ?? '').trim(),
      topicId: String(body.topicId ?? body.topic ?? '').trim() || undefined,
      targetIndex: body.targetIndex,
    });
    if (!result.ok) return c.json({ error: result.error }, result.status);
    return c.json(
      result.topicId
        ? { ok: true, workId: result.workId, targetTier: result.targetTier, topicId: result.topicId }
        : { ok: true, workId: result.workId, targetTier: result.targetTier },
    );
  };
  app.post('/@:handle/tier-move', handleTierMove);
  app.post('/:handle{@.+}/tier-move', handleTierMove);
}
