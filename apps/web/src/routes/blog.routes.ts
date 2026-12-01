import { readFileSync } from 'node:fs';
import type { DemoArticle } from '../data.js';
import { t, withDisplayContext } from '../i18n.js';
import { computeHeatmapActivity } from '../utils/heatmap.js';
import { codePointLength, POST_MARKDOWN_MAX } from '../utils/limits.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import {
  buildArticleSearchText,
  renderBlogStreamItemWrap,
  renderSidebarPostRow,
} from '../views/blog-index.view.js';
import { renderArticleMarkdownHtml } from '../views/cards.view.js';
import {
  renderArticleReaderPage,
  renderStudioPage,
  renderStudioResponse,
  renderWriterPage,
} from '../views/writer.view.js';
import type { WebAppContext } from '../context.js';

function resolveSiteOrigin(ctx: WebAppContext, c?: any): string {
  const reqOrigin = c ? ctx.publicOrigin(c) : '';
  return (
    reqOrigin && !/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(reqOrigin)
      ? reqOrigin
      : 'https://touched.page'
  ).replace(/\/+$/, '');
}

export async function handleGetWriterPage(ctx: WebAppContext, c: any, expectedHandle?: string) {
  const { repo, currentHandle, buildDisplayContext } = ctx;
  const viewer = currentHandle();
  if (!viewer) return c.redirect(ctx.loginPath, 302);
  if (expectedHandle && expectedHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
  const editId = (c.req.query('edit') ?? '').trim();
  const workId = c.req.query('work') ?? c.req.query('workId') ?? '';
  const data = await repo.getWriterPageData(viewer, { editId: editId || undefined, workId });
  if (data.kind === 'not_found') return c.notFound();
  if (data.kind === 'forbidden') return c.json({ error: t('ownStudyOnly') }, 403);
  const display = await buildDisplayContext({
    tierLabels: data.authorStudy.tierLabels,
    avatars: data.avatars,
  });
  return c.html(
    renderWriterPage({
      display,
      authorStudy: data.authorStudy,
      works: data.works,
      workId: data.workId,
      draft: data.draft,
      siteOrigin: resolveSiteOrigin(ctx, c),
      showPrivateBanner: data.showPrivateBanner,
      checkinDaysCount: data.checkinDaysCount,
    }),
  );
}

export async function handlePostPublishArticle(
  ctx: WebAppContext,
  c: any,
  opts: { expectedHandle?: string; articleIdOverride?: string } = {},
) {
  const { repo, currentHandle, buildDisplayContext, rejectUnauthenticated } = ctx;
  const handle = currentHandle();
  if (!handle) return rejectUnauthenticated(c);
  if (opts.expectedHandle && opts.expectedHandle !== handle) return c.json({ error: t('ownStudyOnly') }, 403);
  const contentType = c.req.header('content-type') || '';
  const isJson = contentType.includes('application/json');
  const body: Record<string, unknown> = isJson
    ? await c.req.json().catch((error: unknown) => {
        console.warn('[touched.page] Invalid JSON article payload:', error);
        return {};
      })
    : await c.req.parseBody({ all: true }).catch((error: unknown) => {
        console.warn('[touched.page] Invalid form article payload:', error);
        return {};
      });
  const wantsJson =
    c.req.header('x-requested-with') === 'fetch' ||
    body.responseMode === 'json' ||
    c.req.query('format') === 'json';
  const rawWorkIds = body.workIds;
  const parsedWorkIds = Array.from(
    new Set(
      (Array.isArray(rawWorkIds)
        ? rawWorkIds
        : typeof rawWorkIds === 'string' && rawWorkIds.trim()
          ? [rawWorkIds]
          : []
      )
        .map(item => String(item ?? '').trim())
        .filter(Boolean),
    ),
  );
  const primaryWorkId = String(body.workId ?? '').trim() || parsedWorkIds[0] || '';
  const normalizedWorkIds = Array.from(new Set([primaryWorkId, ...parsedWorkIds].filter(Boolean)));
  const articleId = (opts.articleIdOverride ?? String(body.articleId ?? '')).trim();
  const rawNsfw = Array.isArray(body.isNsfw) ? body.isNsfw[body.isNsfw.length - 1] : body.isNsfw;
  const input = {
    articleId: articleId || undefined,
    title: String(body.title ?? '').trim(),
    workId: primaryWorkId,
    workIds: normalizedWorkIds,
    contentMarkdown: String(body.contentMarkdown ?? ''),
    summary: typeof body.summary === 'string' ? body.summary : undefined,
    originalUrl: String(body.originalUrl ?? ''),
    visibility: body.visibility === 'private' ? ('private' as const) : ('public' as const),
    displayMode: ['full_text', 'summary', 'title_only'].includes(String(body.displayMode))
      ? (body.displayMode as DemoArticle['displayMode'])
      : undefined,
    allowComments: body.allowComments !== false && body.allowComments !== 'false',
    isNsfw: rawNsfw === true || rawNsfw === 'true' || rawNsfw === 'on' || rawNsfw === '1',
  };

  const result = await repo.saveOrPublishArticle(handle, input);
  if (result.kind === 'not_found') return c.notFound();
  if (result.kind === 'forbidden') return c.json({ error: t('ownStudyOnly') }, 403);
  if (result.kind === 'ok') {
    if (wantsJson) {
      const works = await repo.getWorksCatalog();
      const spaceData = await repo.getSpacePageData(handle, handle);
      const display = await buildDisplayContext({
        tierLabels: spaceData?.tierLabels,
        avatars: spaceData?.avatars,
      });
      const activeDays = spaceData
        ? computeHeatmapActivity(spaceData.checkinDays, {
            articles: spaceData.study.articles,
            states: spaceData.study.states,
          }).activeDays
        : undefined;
      const streamItemHtml = withDisplayContext(display, () =>
        renderBlogStreamItemWrap(result.article, works, {
          viewerHandle: handle,
          visible: true,
          showMonthDivider: false,
        }),
      );
      const sidebarRowHtml = withDisplayContext(display, () =>
        renderSidebarPostRow(result.article, works, buildArticleSearchText(result.article, works)),
      );
      return c.json({ ok: true, article: result.article, streamItemHtml, sidebarRowHtml, activeDays }, 201);
    }
    const rawReturnTo = String(body.returnTo ?? '').trim();
    if (rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//')) {
      return c.redirect(rawReturnTo, 303);
    }
    return c.redirect(`/articles/${encodeURIComponent(result.article.id)}`, 303);
  }

  if (wantsJson) return c.json({ ok: false, error: result.error }, 400);

  const writerData = await repo.getWriterPageData(handle, { workId: input.workId });
  if (writerData.kind !== 'ok') return c.json({ error: result.error }, 400);
  const display = await buildDisplayContext({
    tierLabels: writerData.authorStudy.tierLabels,
    avatars: writerData.avatars,
  });
  return c.html(
    renderWriterPage({
      display,
      authorStudy: writerData.authorStudy,
      works: writerData.works,
      workId: input.workId,
      draft: { ...input, articleId },
      error: result.error,
      siteOrigin: resolveSiteOrigin(ctx, c),
      showPrivateBanner: writerData.showPrivateBanner,
      checkinDaysCount: writerData.checkinDaysCount,
    }),
    400,
  );
}

export function registerBlogRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, buildDisplayContext, rejectUnauthenticated, readMutationBody } = ctx;
  const writeRateLimit = createRateLimitMiddleware({
    keyPrefix: 'web-article-like',
    limit: ctx.options.rateLimits?.write?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WRITE_MAX', 30),
    windowMs: ctx.options.rateLimits?.write?.windowMs ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WINDOW_MS', 60_000),
    trustProxy: ctx.options.rateLimits?.trustProxy,
  });

  if (!ctx.options.apiFetch) {
    app.post('/api/articles/:articleId/like', writeRateLimit, async c => {
      const viewer = currentHandle();
      if (!viewer) return c.json({ error: t('signInFirst') }, 401);
      const res = await repo.toggleArticleLike(viewer, c.req.param('articleId'));
      if (!res.ok) return c.json({ error: res.error }, res.status);
      return c.json(res);
    });
  }

  app.get('/tiptap-editor.js', c => {
    c.header('Content-Type', 'text/javascript; charset=utf-8');
    return c.body(readFileSync(new URL('../../public/tiptap-editor.js', import.meta.url), 'utf8'));
  });

  app.get('/articles/:id', async c => {
    const data = await repo.getArticleReaderData(c.req.param('id'), currentHandle());
    if (!data) return c.notFound();
    const display = await buildDisplayContext({ tierLabels: data.tierLabels, avatars: data.avatars });
    const reqTab = c.req.query('tab');
    const activeTab = reqTab === 'context' || reqTab === 'comments' ? reqTab : 'article';
    return c.html(
      renderArticleReaderPage({
        display,
        article: data.article,
        work: data.work,
        author: data.author,
        authorWorkStates: data.authorWorkStates,
        viewerFollowingAuthor: data.viewerFollowingAuthor,
        worksMap: data.worksMap,
        siteOrigin: resolveSiteOrigin(ctx, c),
        ogOrigin: ctx.publicOrigin(c),
        activeTab,
        showPrivateBanner: data.showPrivateBanner,
        authorCheckinDaysCount: data.authorCheckinDaysCount,
      }),
    );
  });

  app.get('/studio', async c => {
    const works = await repo.getWorksCatalog();
    let requestedWorkId = c.req.query('workId');
    if (requestedWorkId && !Object.hasOwn(works, requestedWorkId)) {
      const resolved = await repo.resolveWorkKey(requestedWorkId);
      if (resolved && Object.hasOwn(works, resolved.canonicalKey)) {
        requestedWorkId = resolved.canonicalKey;
      }
    }
    const display = await buildDisplayContext();
    return c.html(
      renderStudioPage({
        display,
        works,
        siteOrigin: resolveSiteOrigin(ctx, c),
        params: {
          workId: requestedWorkId,
          url: c.req.query('url'),
          status: c.req.query('status'),
          rating: c.req.query('rating'),
          note: c.req.query('note'),
          statusText: c.req.query('statusText'),
          partContext: c.req.query('partContext'),
          visibility: c.req.query('visibility'),
          allowComments: c.req.query('allowComments'),
        },
      }),
    );
  });

  app.get('/write', c => handleGetWriterPage(ctx, c));

  app.post('/articles/:id/edit', c => handlePostPublishArticle(ctx, c, { articleIdOverride: c.req.param('id') }));

  app.post('/articles/:id/delete', async c => {
    const handle = currentHandle();
    if (!handle) return rejectUnauthenticated(c);
    const id = c.req.param('id');
    const result = await repo.deleteArticle(handle, id);
    if (result === 'not_found') return c.notFound();
    if (result === 'forbidden') return c.json({ error: t('ownStudyOnly') }, 403);
    if (c.req.header('accept')?.includes('application/json')) return c.json({ ok: true, deletedArticleId: id });
    return c.redirect(`/@${encodeURIComponent(handle)}?tab=blog`, 303);
  });

  app.post('/write/preview', async c => {
    const body = await readMutationBody(c);
    const content = String(body.contentMarkdown ?? '');
    if (codePointLength(content) > POST_MARKDOWN_MAX) return c.json({ error: t('limits.postMarkdownTooLong') }, 400);
    const works = await repo.getWorksCatalog();
    c.header('Cache-Control', 'no-store');
    return c.json({ html: renderArticleMarkdownHtml(content, works) });
  });

  app.post('/write/publish', c => handlePostPublishArticle(ctx, c));

  app.post('/studio/preview', async c => {
    const body = await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid studio preview payload:', error);
      return {};
    });
    const works = await repo.getWorksCatalog();
    if (typeof body.workId === 'string' && body.workId && !Object.hasOwn(works, body.workId)) {
      const resolved = await repo.resolveWorkKey(body.workId);
      if (resolved && Object.hasOwn(works, resolved.canonicalKey)) {
        body.workId = resolved.canonicalKey;
      }
    }
    const display = await buildDisplayContext();
    const result = renderStudioResponse({
      works,
      params: body,
      siteOrigin: resolveSiteOrigin(ctx, c),
      display,
    });
    return c.json(result);
  });
}
