import { type ConsumptionStatus, normalizeRating, normalizeStatus } from '@touched/widgets';
import { currentLocale, localizedWorkTitle, t } from '../i18n.js';
import { renderWorkPageHtml, renderPovTagPage } from '../views/work.view.js';
import { renderWorksSearchPage } from '../views/works-search.view.js';
import type { CatalogMediaFilter } from '../views/library-add-work.js';
import type { WebAppContext } from '../context.js';
import { httpUrl } from '../data/memory-repository.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { URL_MAX } from '../utils/limits.js';
import { isWorkNsfw, shouldHideNsfwOnDiscover } from '../utils/nsfw.js';
import { resolveWorkSortParam } from '../utils/taste-affinity.js';
import { filterPublicSourceRefs, isVerifiedSourceUrl, matchVerifiedSourceByUrl, resolveSourceBadge } from '../utils/verified-sources.js';
import { parseWorkTabParam, parseWorkTierParam, type WorkDetailTab, type WorkTierFilter } from '../utils/work-discovery.js';

const CATALOG_MATERIALIZE_NAMESPACES = new Set([
  'bangumi',
  'steam',
  'vndb',
  'applemusic',
  'googlebooks',
  'tmdb',
  'igdb',
]);

function normalizeCatalogMedia(raw?: string | null): CatalogMediaFilter {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'game' || v === 'film' || v === 'book' || v === 'audio') return v;
  if (v === 'screen' || v === 'movie' || v === 'anime') return 'film';
  if (v === 'music') return 'audio';
  return 'all';
}

function catalogMediaToCategory(media: CatalogMediaFilter): string | undefined {
  if (media === 'all') return undefined;
  return media === 'film' ? 'screen' : media;
}

function buildForwardedApiHeaders(c: any, extra: Record<string, string> = {}): Headers {
  const headers = new Headers(extra);
  for (const key of ['cookie', 'authorization', 'x-user-id', 'x-forwarded-for', 'cf-connecting-ip']) {
    const val = c.req.header(key);
    if (val) headers.set(key, val);
  }
  return headers;
}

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
    if (viewer && matches.length > 0) {
      if (repo.getViewerLibraryWorkKeys) {
        inLibIds = await repo.getViewerLibraryWorkKeys(viewer, matches.map(m => m.id));
      } else {
        const space = await repo.getSpacePageData(viewer, viewer);
        inLibIds = new Set((space?.study.states ?? []).map(st => st.workId));
      }
    }
    if (!wantsJson) {
      const display = await buildDisplayContext();
      return c.html(
        renderWorksSearchPage({
          display,
          query: q,
          media,
          works: matches,
          inLibraryIds: inLibIds,
          loginPath: ctx.loginPath,
        }),
      );
    }
    return c.json({
      works: matches.map(w => {
        const publicSources = filterPublicSourceRefs(w.sourceRefs);
        return {
          id: w.id,
          title: localizedWorkTitle(w) || w.primaryTitle,
          primaryTitle: w.primaryTitle,
          titlesI18n: w.titlesI18n,
          category: w.category,
          subtype: w.subtype,
          releaseYear: w.releaseYear,
          creatorText: w.creatorText,
          coverUrl: w.coverUrl || '',
          isNsfw: isWorkNsfw(w),
          inLibrary: inLibIds.has(w.id),
          sources: publicSources.map(sr => {
            const resolved = resolveSourceBadge(sr);
            return {
              namespace: resolved.namespace,
              externalId: sr.externalId,
              canonicalUrl: sr.canonicalUrl,
              displayName: resolved.displayName,
              badge: resolved.badge,
            };
          }),
        };
      }),
    });
  });

  app.get('/works/catalog-search', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const q = String(c.req.query('q') || '').trim();
    if (!q || q.length > 120) {
      return c.json({ error: !q ? t('catalog.externalQueryRequired') : 'Query too long' }, 400);
    }
    const media = normalizeCatalogMedia(c.req.query('media'));
    const limit = Math.min(24, Math.max(1, Number(c.req.query('limit')) || 16));
    const locale = String(c.req.query('locale') || currentLocale()).trim() || currentLocale();
    if (ctx.options.apiFetch) {
      const qs = new URLSearchParams({ q, media, limit: String(limit), locale }).toString();
      const upstreamReq = new Request(`http://127.0.0.1/api/catalog/search?${qs}`, {
        method: 'GET',
        headers: buildForwardedApiHeaders(c, { accept: 'application/json' }),
      });
      const upstreamRes = await ctx.options.apiFetch(upstreamReq);
      const text = await upstreamRes.text();
      return new Response(text, {
        status: upstreamRes.status,
        headers: {
          'content-type': upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8',
          'cache-control': 'private, no-store',
        },
      });
    }
    if (ctx.options.catalogSearch) {
      const viewerSummary = await repo.getViewerSummary(viewer);
      const nsfwMode = viewerSummary?.nsfwMode ?? 'blur';
      const payload = await ctx.options.catalogSearch({
        q,
        media,
        locale,
        limit,
        viewerHandle: viewer,
        nsfwMode,
      });
      c.header('Cache-Control', 'private, no-store');
      return c.json(payload, 200);
    }
    c.header('Cache-Control', 'private, no-store');
    return c.json({
      query: q,
      media,
      candidates: [],
      providersUsed: [],
      degradedProviders: [],
      cached: false,
      unavailable: true,
    });
  });

  app.post('/works/catalog-materialize', writeRateLimit, async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (ctx.options.apiFetch) {
      const rawBody = await c.req.text();
      const upstreamReq = new Request('http://127.0.0.1/api/catalog/materialize', {
        method: 'POST',
        headers: buildForwardedApiHeaders(c, {
          'content-type': 'application/json',
          accept: 'application/json',
        }),
        body: rawBody,
      });
      const upstreamRes = await ctx.options.apiFetch(upstreamReq);
      const text = await upstreamRes.text();
      return new Response(text, {
        status: upstreamRes.status,
        headers: {
          'content-type': upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8',
          'cache-control': 'private, no-store',
        },
      });
    }
    const body: Record<string, unknown> = await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid JSON catalog-materialize payload:', error);
      return {};
    });
    if (ctx.options.catalogMaterialize) {
      const res = await ctx.options.catalogMaterialize({ viewerHandle: viewer, payload: body });
      c.header('Cache-Control', 'private, no-store');
      return c.json(res.body, (res.status ?? 200) as 200);
    }
    const namespace = String(body.namespace ?? '').trim().toLowerCase();
    if (!CATALOG_MATERIALIZE_NAMESPACES.has(namespace)) {
      return c.json({ error: 'Unsupported catalog namespace' }, 400);
    }
    const canonicalUrl = httpUrl(body.canonicalUrl);
    if (
      !canonicalUrl ||
      !/^https:\/\//i.test(canonicalUrl) ||
      !isVerifiedSourceUrl(canonicalUrl) ||
      matchVerifiedSourceByUrl(canonicalUrl)?.namespace !== namespace
    ) {
      return c.json({ error: 'Invalid or unverified catalog URL' }, 400);
    }
    const title = String(body.title ?? '').trim();
    if (!title) {
      return c.json({ error: t('wave2.titleRequired') }, 400);
    }
    const rawMedia = String(body.mediaType ?? body.category ?? 'game').trim().toLowerCase();
    const category = rawMedia === 'film' ? 'screen' : rawMedia === 'music' ? 'audio' : rawMedia;
    const coverUrl = httpUrl(body.coverUrl);
    const parsedYear = Number(body.releaseYear);
    const releaseYear = Number.isFinite(parsedYear) && parsedYear > 0 ? Math.trunc(parsedYear) : undefined;
    const creatorText =
      typeof body.creator === 'string'
        ? body.creator.trim()
        : typeof body.creatorText === 'string'
          ? body.creatorText.trim()
          : undefined;
    const originalTitle = typeof body.originalTitle === 'string' ? body.originalTitle.trim() : undefined;
    const res = await repo.createOrResolveWorkAndMark(viewer, {
      title,
      originalTitle,
      mediaType: category,
      sourceUrl: canonicalUrl,
      coverUrl,
      releaseYear,
      creatorText,
      isNsfw: Boolean(body.isNsfw),
      allowLiveFetch: false,
      justNowLabel: t('justNow'),
    });
    if (res.kind === 'error') return c.json({ error: res.error }, res.status);
    c.header('Cache-Control', 'private, no-store');
    return c.json({
      ok: true,
      workId: res.work.id,
      publicId: res.work.id,
      canonicalPath: '/works/' + encodeURIComponent(res.work.id),
      created: res.created,
      inLibrary: true,
      isNsfw: isWorkNsfw(res.work),
    });
  });

  app.post('/works/create', writeRateLimit, async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const contentType = c.req.header('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body: Record<string, any> = isJson
      ? await c.req.json().catch((error: unknown) => {
          console.warn('[touched.page] Invalid JSON create-work payload:', error);
          return {};
        })
      : await c.req.parseBody().catch((error: unknown) => {
          console.warn('[touched.page] Invalid form create-work payload:', error);
          return {};
        });
    const rawSourceUrl = typeof body.sourceUrl === 'string' ? body.sourceUrl.trim() : '';
    if (rawSourceUrl.length > URL_MAX) {
      return c.json({ error: t('limits.urlTooLong') }, 400);
    }
    const rawTier = String(body.rating ?? body.systemList ?? 'ready').trim();
    const rating = rawTier === 'ready' || rawTier === 'archive' ? undefined : (normalizeRating(rawTier) ?? undefined);
    const result = await repo.createOrResolveWorkAndMark(viewer, {
      title: String(body.title ?? '').trim(),
      mediaType: String(body.mediaType ?? body.category ?? 'game').trim(),
      sourceUrl: rawSourceUrl ? httpUrl(rawSourceUrl) : undefined,
      systemList: rating ? String(rating) : 'ready',
      rating,
      note: String(body.note ?? '').trim(),
      isNsfw: body.isNsfw === true || body.isNsfw === 'true' || body.isNsfw === 'on' || body.isNsfw === '1',
      ...(body.visibility === 'private' || body.visibility === 'public' ? { visibility: body.visibility } : {}),
      justNowLabel: t('justNow'),
      allowLiveFetch: ctx.options.allowLiveFetch !== false,
    });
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
