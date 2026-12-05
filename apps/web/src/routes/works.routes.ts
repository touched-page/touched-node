import { type ConsumptionStatus, normalizeRating, normalizeStatus } from '@touched/widgets';
import { localizedWorkTitle, t } from '../i18n.js';
import { renderWorkPageHtml, renderPovTagPage } from '../views/work.view.js';
import { renderWorksSearchPage } from '../views/works-search.view.js';
import type { WebAppContext } from '../context.js';
import { httpUrl } from '../data/memory-repository.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { isWorkNsfw, shouldHideNsfwOnDiscover } from '../utils/nsfw.js';
import { resolveWorkSortParam } from '../utils/taste-affinity.js';
import { filterPublicSourceRefs, groupSourceRefsByNamespace } from '../utils/verified-sources.js';
import { parseWorkTabParam, parseWorkTierParam, type WorkDetailTab, type WorkTierFilter } from '../utils/work-discovery.js';
import { parseCreateWorkPayload } from './works-create-parse.js';
import {
  catalogMediaToCategory,
  normalizeCatalogMedia,
  registerWorksCatalogRoutes,
} from './works-catalog.routes.js';

export function registerWorksRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, buildDisplayContext, rejectUnauthenticated, readMutationBody } = ctx;
  const writeRateLimit = createRateLimitMiddleware({
    keyPrefix: 'web-work-mark',
    limit: ctx.options.rateLimits?.write?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WRITE_MAX', 30),
    windowMs: ctx.options.rateLimits?.write?.windowMs ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WINDOW_MS', 60_000),
    trustProxy: ctx.options.rateLimits?.trustProxy,
  });

  const renderWorkResponse = async (
    c: any,
    id: string,
    langParam: string,
    sort?: string,
    tierParam: WorkTierFilter = 'all',
    tabParam: WorkDetailTab = 'reviews',
  ) => {
    const viewer = currentHandle();
    const resolvedSort = resolveWorkSortParam(sort, Boolean(viewer));
    const data = await repo.getWorkPageData(id, viewer, { lang: langParam, sort: resolvedSort });
    if (!data) return c.notFound();
    const display = await buildDisplayContext({ avatars: data.avatars });
    return c.html(
      renderWorkPageHtml({
        display,
        siteOrigin: ctx.publicOrigin(c),
        work: data.work,
        relatedWorks: data.relatedWorks,
        impressions: data.impressions,
        articles: data.articles,
        alsoLikedStates: data.alsoLikedStates,
        communityTags: data.communityTags,
        worksMap: data.worksMap,
        viewerWorkState: data.viewerWorkState,
        viewerRatedCount: data.viewerRatedCount,
        viewerMutedWorkId: data.viewerMutedWorkId,
        reviewerContextByHandle: data.reviewerContextByHandle,
        langParam,
        sort: resolvedSort,
        tierParam,
        tabParam,
      }),
    );
  };

  const querySearch = (c: any) => new URL(c.req.url).search;

  app.get('/works/:id/edit', async c => {
    const id = c.req.param('id');
    const handle = currentHandle();
    if (!handle) return c.redirect(ctx.loginPath, 302);
    const resolved = await repo.resolveWorkKey(id);
    const targetId =
      resolved && (resolved.matchedVia === 'merged' || resolved.matchedVia === 'alias')
        ? resolved.canonicalKey
        : id;
    return c.redirect(`/@${encodeURIComponent(handle)}/works/${encodeURIComponent(targetId)}/edit?from=work`, 302);
  });

  app.get('/works/search', async c => {
    const q = String(c.req.query('q') || '').trim();
    const media = normalizeCatalogMedia(c.req.query('media'));
    const category = catalogMediaToCategory(media);
    const format = String(c.req.query('format') || '').trim().toLowerCase();
    const accept = String(c.req.header('accept') || '').toLowerCase();
    const wantsJson = format === 'json' || accept.includes('application/json') || !accept.includes('text/html');
    const limit = Math.min(24, Math.max(1, Number(c.req.query('limit')) || (wantsJson ? 12 : 16)));
    const viewer = currentHandle();
    const viewerSummary = viewer ? await repo.getViewerSummary(viewer) : null;
    const matches = await repo.searchWorks(q, {
      limit,
      hideNsfw: shouldHideNsfwOnDiscover(viewerSummary),
      category,
      viewerHandle: viewer,
    });
    let inLibIds = new Set<string>();
    let viewerStudy: Awaited<ReturnType<typeof repo.getSpacePageData>> extends infer S
      ? S extends { study: infer St } ? St | null : null
      : null = null;
    if (viewer && !wantsJson) {
      const space = await repo.getSpacePageData(viewer, viewer);
      viewerStudy = space?.study ?? null;
      inLibIds = new Set((viewerStudy?.states ?? []).map(st => st.workId));
    } else if (viewer && matches.length > 0) {
      if (repo.getViewerLibraryWorkKeys) {
        inLibIds = await repo.getViewerLibraryWorkKeys(viewer, matches.map(m => m.id));
      } else {
        const space = await repo.getSpacePageData(viewer, viewer);
        inLibIds = new Set((space?.study.states ?? []).map(st => st.workId));
      }
    }
    if (!wantsJson) {
      c.header('Cache-Control', 'private, no-store');
      const tab = (c.req.query('tab') === 'create' || c.req.query('mode') === 'create') && viewer ? 'create' : 'search';
      const from = String(c.req.query('from') || '').trim();
      const initialSourceUrl = String(c.req.query('sourceUrl') || '').trim();
      const display = await buildDisplayContext({ tierLabels: viewerSummary?.tierLabels });
      const mintedEdgeToken = viewer && ctx.catalogEdgeUrl ? ctx.mintCatalogEdgeToken(viewer) : null;
      return c.html(
        renderWorksSearchPage({
          display,
          query: q,
          media,
          works: matches,
          inLibraryIds: inLibIds,
          loginPath: ctx.loginPath,
          tab,
          from,
          referer: c.req.header('referer') || '',
          requestOrigin: ctx.publicOrigin(c),
          viewerHandle: viewer,
          study: viewerStudy,
          initialSourceUrl: initialSourceUrl || undefined,
          catalogEdgeUrl: viewer ? ctx.catalogEdgeUrl : undefined,
          catalogEdgeToken: mintedEdgeToken?.token,
          catalogEdgeTokenExp: mintedEdgeToken?.exp,
          tierLabels: viewerSummary?.tierLabels ?? display.tierLabels,
        }),
      );
    }
    return c.json({
      works: matches.map(w => {
        const inLib = inLibIds.has(w.id);
        const publicSources = filterPublicSourceRefs(w.sourceRefs, { includePending: inLib });
        const displayTitle = w.personalTitle?.trim() || localizedWorkTitle(w) || w.primaryTitle;
        return {
          id: w.id,
          title: displayTitle,
          primaryTitle: w.personalTitle?.trim() || w.primaryTitle,
          titlesI18n: w.titlesI18n,
          category: w.category,
          subtype: w.subtype,
          releaseYear: w.releaseYear,
          creatorText: w.creatorText,
          coverUrl: w.coverUrl || '',
          isNsfw: isWorkNsfw(w),
          inLibrary: inLib,
          sources: groupSourceRefsByNamespace(publicSources).map(group => {
            const first = group.items[0];
            return {
              namespace: group.namespace,
              externalId: first.externalId,
              canonicalUrl: first.canonicalUrl,
              displayName: group.displayName,
              badge: group.badge,
              ...(first.isPendingConsensus ? { pending: true } : {}),
            };
          }),
        };
      }),
    });
  });

  registerWorksCatalogRoutes(ctx);

  app.post('/works/create', writeRateLimit, async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const contentType = c.req.header('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body: Record<string, unknown> = isJson
      ? await c.req.json().catch((error: unknown) => {
          console.warn('[touched.page] Invalid JSON create-work payload:', error);
          return {};
        })
      : await c.req.parseBody({ all: true }).catch((error: unknown) => {
          console.warn('[touched.page] Invalid form create-work payload:', error);
          return {};
        });
    const parsed = parseCreateWorkPayload(body, ctx.options.allowLiveFetch !== false);
    if (!parsed.ok) return c.json({ error: parsed.error }, parsed.status);
    const result = await repo.createOrResolveWorkAndMark(viewer, parsed.input);
    if (result.kind === 'error') return c.json({ error: result.error }, result.status);
    const redirectUrl = `/@${encodeURIComponent(viewer)}?tab=library&work=${encodeURIComponent(result.work.id)}`;
    if (isJson || c.req.header('accept')?.includes('application/json') || c.req.header('x-requested-with') === 'fetch') {
      return c.json({ ok: true, work: result.work, state: result.state, footprint: result.footprint, created: result.created, redirectUrl });
    }
    return c.redirect(redirectUrl, 303);
  });

  app.get('/works/by-url', async c => {
    const url = httpUrl(c.req.query('url'));
    if (!url) return c.json({ error: 'Invalid URL' }, 400);
    const { work } = await repo.resolveOrCreateWorkFromUrl(url, {
      allowLiveFetch: ctx.options.allowLiveFetch !== false,
    });
    return c.redirect('/works/' + encodeURIComponent(work.id), 302);
  });

  app.get('/works/:id', async c => {
    const id = c.req.param('id');
    const resolved = await repo.resolveWorkKey(id);
    const qs = querySearch(c);
    if (resolved?.matchedVia === 'merged') {
      c.header('Cache-Control', 'no-store');
      return c.redirect(`/works/${encodeURIComponent(resolved.canonicalKey)}${qs}`, 301);
    }
    if (resolved?.matchedVia === 'alias') {
      return c.redirect(`/works/${encodeURIComponent(resolved.canonicalKey)}${qs}`, 302);
    }
    const langParam = c.req.query('lang') || 'all';
    const tierParam = parseWorkTierParam(c.req.query('tier'));
    const tabParam = parseWorkTabParam(c.req.query('tab'));
    const sort = resolveWorkSortParam(c.req.query('sort'), Boolean(currentHandle()));
    return renderWorkResponse(c, id, langParam, sort, tierParam, tabParam);
  });

  if (!ctx.options.apiFetch) {
    app.post('/api/reviews/:stateId/like', writeRateLimit, async c => {
      const viewer = currentHandle();
      if (!viewer) return c.json({ error: t('signInFirst') }, 401);
      const res = await repo.toggleReviewLike(viewer, c.req.param('stateId'));
      if (!res.ok) return c.json({ error: res.error }, res.status);
      return c.json(res);
    });
  }

  app.post('/works/:id/mark', writeRateLimit, async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const id = c.req.param('id');
    const contentType = c.req.header('content-type') || '';
    const body: Record<string, any> = contentType.includes('application/json')
      ? await c.req.json().catch(() => ({}))
      : await c.req.parseBody().catch(() => ({}));

    const rawStatus = normalizeStatus(String(body.status ?? ''));
    const status: ConsumptionStatus = String(
      body.statusText ??
        body.partContext ??
        (rawStatus && !['wish', 'doing', 'done', 'on_hold', 'dropped'].includes(rawStatus) ? rawStatus : ''),
    ).trim();
    const systemList =
      body.systemList === 'archive' || body.rating === 'archive' ? 'archive' : (body.systemList ?? body.rating);
    const rating =
      systemList === 'archive' || systemList === 'ready' ? undefined : (normalizeRating(systemList) ?? undefined);
    const submittedTopicScore =
      body.topicScore === undefined || body.topicScore === '' ? undefined : Number(body.topicScore);
    if (
      submittedTopicScore !== undefined &&
      (!Number.isInteger(submittedTopicScore) || submittedTopicScore < 1 || submittedTopicScore > 5)
    ) {
      return c.json({ error: 'topicScore must be 1–5' }, 400);
    }
    const tags = [
      ...new Set(
        (Array.isArray(body.tags) ? body.tags : String(body.tags ?? '').split(/[,，]/))
          .map((tag: unknown) => String(tag).trim())
          .filter(Boolean),
      ),
    ] as string[];

    const result = await repo.markWorkFromWeb(viewer, id, {
      status,
      systemList: systemList !== undefined ? String(systemList) : undefined,
      rating,
      note: String(body.note ?? '').trim(),
      tags,
      topicTitle: String(body.topicTitle ?? '').trim(),
      topicScore: body.topicScore,
      topicNote: String(body.topicNote ?? ''),
      visibility: body.visibility === 'private' ? 'private' : body.visibility === 'public' ? 'public' : undefined,
      allowComments: contentType.includes('application/json') ? body.allowComments !== false : body.allowComments === 'on',
      justNowLabel: t('justNow'),
    });
    if (result.kind === 'not_found') return c.notFound();
    if (result.kind === 'error') return c.json({ error: result.error }, result.status);

    if (c.req.header('accept')?.includes('application/json') || c.req.header('x-requested-with') === 'fetch') {
      return c.json({ ok: true, state: result.state, footprint: result.footprint });
    }
    if ((result.footprint?.visibility ?? result.state.visibility) === 'private') return c.redirect(`/@${viewer}?tab=library&work=${encodeURIComponent(id)}`, 303);
    return renderWorkResponse(c, id, 'all', 'latest');
  });

  app.post('/works/:id/quick-action', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const id = c.req.param('id');
    const { action } = await readMutationBody(c);
    if (action !== 'done' && action !== 'reconsume' && action !== 'favorite') {
      return c.json({ error: t('invalidAction') }, 400);
    }
    const result = await repo.performQuickWorkAction(viewer, id, action);
    if (!result.ok) return c.notFound();
    if (!result.canPublishPublicly) return c.redirect(`/@${viewer}?tab=library&work=${encodeURIComponent(id)}`, 303);
    return renderWorkResponse(c, id, 'all', 'latest');
  });

  app.get('/pov/:tag', async c => {
    const data = await repo.getPovPageData(c.req.param('tag'));
    const display = await buildDisplayContext({ avatars: data.avatars });
    return c.html(
      renderPovTagPage({
        display,
        tag: data.tag,
        description: data.description,
        rankedItems: data.rankedItems,
        posterStates: data.posterStates,
        worksMap: data.worksMap,
      }),
    );
  });
}
