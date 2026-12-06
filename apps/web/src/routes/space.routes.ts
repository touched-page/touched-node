import { t } from '../i18n.js';
import { parseRssScope, renderRssFeedXml } from '../utils/rss-feed.js';
import { applyTouchedJsonCorsHeaders, getHomeOwnerRedirectHandle, getSelfHostOwnerHandle } from '../utils/self-host.js';
import { buildTouchedProtocolPayload } from '../utils/touched-protocol.js';
import { sanitizeSafeRelativePath } from '../utils/work-discovery.js';
import { normalizeTitleLocaleKey, WORK_SEARCH_ALIASES_KEY } from '../utils/work-titles.js';
import { renderDiscoverPage } from '../views/discover.view.js';
import { renderStudyPage } from '../views/space.view.js';
import { registerSpaceTopicPageRoutes, registerSpaceTopicMutationRoutes } from './space-topics.routes.js';
import { handleGetWriterPage, handlePostPublishArticle } from './blog.routes.js';
import { renderWorkEditPage } from '../views/work-edit.view.js';
import { registerWorkEditMergeRoutes } from './work-edit-merge.routes.js';
import type { WebAppContext } from '../context.js';

export function registerSpaceRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, buildDisplayContext, rejectUnauthenticated, publicOrigin } = ctx;

  const renderSpaceResponse = async (c: any, rawHandle: string, profileTab?: string) => {
    const handle = rawHandle.replace(/^@/, '');
    if (!handle) return c.notFound();
    const data = await repo.getSpacePageData(handle, currentHandle());
    if (!data) return c.notFound();
    const display = await buildDisplayContext({ tierLabels: data.tierLabels, avatars: data.avatars });
    return c.html(
      renderStudyPage({
        display,
        siteOrigin: publicOrigin(c),
        study: data.study,
        archiveStates: data.archiveStates,
        blogArticles: data.blogArticles,
        works: data.works,
        followingUsers: data.followingUsers,
        followerUsers: data.followerUsers,
        viewerStudy: data.viewerStudy,
        viewerFollowingHandles: data.viewerFollowingHandles,
        activeDays: data.activeDays,
        checkinDays: data.checkinDays,
        query: {
          tab: profileTab || c.req.query('tab') || undefined,
          view: c.req.query('view') || undefined,
          category: c.req.query('category') || undefined,
          status: c.req.query('status') || undefined,
          tag: c.req.query('tag') || undefined,
          topic: c.req.query('topic') || undefined,
          work: c.req.query('work') || undefined,
          resonance: c.req.query('resonance') || undefined,
          q: c.req.query('q') || undefined,
          time: c.req.query('time') || c.req.query('ym') || undefined,
          sort: c.req.query('sort') === 'asc' ? 'asc' : 'desc',
          page: Number(c.req.query('page')) || 1,
          perPage: Number(c.req.query('perPage')) || 5,
        },
      }),
    );
  };

  const renderDiscoverResponse = async (c: any) => {
    const viewer = currentHandle();
    const activeLang = c.req.query('lang') || 'all';
    const data = await repo.getDiscoverPageData(viewer, { lang: activeLang });
    const rawTab = c.req.query('tab') || c.req.query('feed');
    const activeTab: 'latest' | 'following' =
      rawTab === 'latest' || rawTab === 'recommended'
        ? 'latest'
        : rawTab === 'following'
          ? (viewer ? 'following' : 'latest')
          : viewer && data.followingCount >= 1
            ? 'following'
            : 'latest';
    const display = await buildDisplayContext({ avatars: data.avatars });
    return c.html(
      renderDiscoverPage({
        display,
        siteOrigin: publicOrigin(c),
        activeLang,
        activeTab,
        impressions: data.impressions,
        articles: data.articles,
        hasFollowingStream: data.hasFollowingStream,
        followingCount: data.followingCount,
        followingImpressions: data.followingImpressions,
        followingArticles: data.followingArticles,
        followingPeople: data.followingPeople,
        followedDirectNodes: data.followedDirectNodes,
        viewerStatesByWorkId: data.viewerStatesByWorkId,
        recommendedFeed: data.recommendedFeed,
        followingFeed: data.followingFeed,
        personalizationEnabled: data.personalizationEnabled,
        viewerRatedCount: data.viewerRatedCount,
        viewerMuted: data.viewerMuted,
        wallPosters: data.wallPosters,
        tier5Featured: data.tier5Featured,
        tier4Featured: data.tier4Featured,
        works: data.works,
      }),
    );
  };

  app.get('/', async c => {
    if (ctx.options.personalNode) return renderSpaceResponse(c, await ctx.options.personalNode.getOwnerHandle());
    if (ctx.singleTenantHandle) return renderSpaceResponse(c, ctx.singleTenantHandle);
    const ownerRedirect = getHomeOwnerRedirectHandle();
    if (ownerRedirect) return c.redirect(`/@${encodeURIComponent(ownerRedirect)}`, 302);
    return renderDiscoverResponse(c);
  });
  if (!ctx.options.skipDiscoverRoute) {
    app.get('/discover', c => renderDiscoverResponse(c));
  }

  const handleRssFeed = async (c: any) => {
    const rawHandle =
      c.req.param('handle') ??
      (ctx.options.personalNode ? await ctx.options.personalNode.getOwnerHandle() : undefined) ??
      ctx.singleTenantHandle ??
      getSelfHostOwnerHandle() ??
      currentHandle();
    const handle = rawHandle ? rawHandle.replace(/^@/, '') : '';
    if (!handle) return c.notFound();
    const data = await repo.getRssFeedData(handle);
    if (!data) return c.notFound();
    const scope = parseRssScope(c.req.query('scope'));
    const xml = renderRssFeedXml(data, { origin: publicOrigin(c), scope });
    return c.body(xml, 200, { 'content-type': 'application/rss+xml; charset=utf-8' });
  };
  // Register feeds and work edit routes before the legacy @handle regexp, which also matches slashes.
  app.get('/@:handle/rss.xml', handleRssFeed);
  app.get('/:handle{@.+}/rss.xml', handleRssFeed);
  app.get('/rss.xml', handleRssFeed);

  const handleTouchedJson = async (c: any) => {
    applyTouchedJsonCorsHeaders(c);
    const rawHandle =
      c.req.param('handle') ??
      (ctx.options.personalNode ? await ctx.options.personalNode.getOwnerHandle() : undefined) ??
      ctx.singleTenantHandle ??
      getSelfHostOwnerHandle() ??
      currentHandle();
    const handle = rawHandle ? rawHandle.replace(/^@/, '') : '';
    if (!handle) {
      c.header('Cache-Control', 'no-store');
      return c.body('Not Found', 404, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    const data = await repo.getTouchedProtocolData(handle);
    if (!data) {
      c.header('Cache-Control', 'no-store');
      return c.body('Not Found', 404, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    const payload = buildTouchedProtocolPayload(data, { origin: publicOrigin(c) });
    c.header('Content-Type', 'application/json; charset=utf-8');
    return c.body(JSON.stringify(payload, null, 2), 200);
  };
  const handleTouchedJsonOptions = (c: any) => {
    applyTouchedJsonCorsHeaders(c);
    return c.body(null, 204);
  };
  app.get('/@:handle/touched.json', handleTouchedJson);
  app.get('/:handle{@.+}/touched.json', handleTouchedJson);
  app.get('/touched.json', handleTouchedJson);
  app.options('/@:handle/touched.json', handleTouchedJsonOptions);
  app.options('/:handle{@.+}/touched.json', handleTouchedJsonOptions);
  app.options('/touched.json', handleTouchedJsonOptions);

  const handleGetWorkEdit = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const workId = c.req.param('workId') ?? '';
    const viewer = currentHandle();
    if (!viewer) return c.redirect(ctx.loginPath, 302);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const resolved = await repo.resolveWorkKey(workId);
    const qs = new URL(c.req.url).search;
    if (resolved?.matchedVia === 'merged') {
      c.header('Cache-Control', 'no-store');
      return c.redirect(
        `/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(resolved.canonicalKey)}/edit${qs}`,
        301,
      );
    }
    if (resolved?.matchedVia === 'alias') {
      return c.redirect(
        `/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(resolved.canonicalKey)}/edit${qs}`,
        302,
      );
    }
    const activeTab = c.req.query('tab') || 'general';
    const data = await repo.getWorkEditPageData(rawHandle, workId, { media: activeTab === 'media' });
    if (!data) return c.notFound();
    const merge = data.mergeLibraryWorks && await repo.getWorkMergeContext?.(
      rawHandle, data.work.id, data.mergeLibraryWorks.map(work => work.id),
    );
    const sourceStatus = (c.req.query('sourceStatus') ?? '').trim();
    const sourceMsg = (c.req.query('sourceMsg') ?? '').trim();
    const sourceFeedback = sourceStatus && sourceMsg ? { status: sourceStatus, message: sourceMsg } : undefined;
    const display = await buildDisplayContext({ tierLabels: data.tierLabels, avatars: data.avatars });
    c.header('Cache-Control', 'private, no-store');
    const mintedEdgeToken = ctx.catalogEdgeUrl ? ctx.mintCatalogEdgeToken(viewer) : null;
    return c.html(
      renderWorkEditPage({
        display, handle: data.handle, study: data.study, work: data.work, activeTab,
        fromPage: c.req.query('from') || '', referer: c.req.header('referer') || '', requestOrigin: publicOrigin(c),
        saved: c.req.query('saved') === '1', sourceFeedback, workEditGuard: data.workEditGuard,
        communityCandidates: data.communityCandidates, ownerSearchAliasKeys: data.ownerSearchAliasKeys,
        catalogEdgeUrl: ctx.catalogEdgeUrl, catalogEdgeToken: mintedEdgeToken?.token, catalogEdgeTokenExp: mintedEdgeToken?.exp,
        workMergeEnabled: Boolean(repo.mutateWorkMerge), mergeLibraryWorks: merge ? data.mergeLibraryWorks : undefined,
        duplicateDismissedWorkIds: merge?.duplicateDismissedWorkIds, mergeBlockedWorkIds: merge?.lockedWorkIds,
        hasMergeSnapshot: merge?.hasMergeSnapshot, pendingConsensusProposals: merge?.pendingProposals,
      }),
    );
  };
  app.get('/@:handle/works/:workId/edit', handleGetWorkEdit);
  app.get('/:handle{@[^/]+}/works/:workId/edit', handleGetWorkEdit);
  registerWorkEditMergeRoutes(ctx);

  registerSpaceTopicPageRoutes(ctx);

  const handleGetSpaceBlogNew = (c: any) =>
    handleGetWriterPage(ctx, c, (c.req.param('handle') ?? '').replace(/^@/, ''));
  app.get('/@:handle/blog/new', handleGetSpaceBlogNew);
  app.get('/:handle{@[^/]+}/blog/new', handleGetSpaceBlogNew);

  const handlePostSpaceBlog = (c: any) =>
    handlePostPublishArticle(ctx, c, { expectedHandle: (c.req.param('handle') ?? '').replace(/^@/, '') });
  app.post('/@:handle/blog', handlePostSpaceBlog);
  app.post('/:handle{@[^/]+}/blog', handlePostSpaceBlog);

  const handlePostWorkEdit = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const workId = c.req.param('workId') ?? '';
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const contentType = c.req.header('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body: Record<string, any> = isJson
      ? await c.req.json().catch((error: unknown) => {
          console.warn('[touched.page] Invalid JSON work edit payload:', error);
          return {};
        })
      : await c.req.parseBody({ all: true }).catch((error: unknown) => {
          console.warn('[touched.page] Invalid form work edit payload:', error);
          return {};
        });
    const fromPage = String(body.from ?? c.req.query('from') ?? 'library').trim() || 'library';
    const activeTab = String(body.activeTab ?? '').trim();
    const switchToTab = String(body.switchToTab ?? '').trim();
    const isScopedTab = ['general', 'curation', 'media'].includes(activeTab);
    const wantsJson = c.req.header('accept')?.includes('application/json') || isJson;

    const result = await repo.saveWorkEdit(rawHandle, workId, { body, isJson });
    if (result.kind === 'not_found') return c.notFound();
    if (result.kind === 'error') return c.json({ error: result.error }, result.status);
    if (wantsJson) return c.json({ ok: true, state: result.kind === 'saved_state' ? result.state : undefined });
    if (isScopedTab) {
      const destTab = ['general', 'curation', 'media'].includes(switchToTab) ? switchToTab : activeTab;
      return c.redirect(
        `/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(workId)}/edit?tab=${encodeURIComponent(destTab)}&from=${encodeURIComponent(fromPage)}&saved=1`,
        303,
      );
    }
    const rawReturnTo = String(body.returnTo ?? '').trim();
    const safeReturnTo =
      rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//')
        ? rawReturnTo
        : `/@${encodeURIComponent(rawHandle)}?tab=library&work=${encodeURIComponent(workId)}`;
    return c.redirect(safeReturnTo, 303);
  };
  app.post('/@:handle/works/:workId/edit', handlePostWorkEdit);
  app.post('/:handle{@[^/]+}/works/:workId/edit', handlePostWorkEdit);

  const handlePostWorkDelete = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const workId = c.req.param('workId') ?? '';
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    await repo.deleteWorkFromLibrary(rawHandle, workId);
    if (c.req.header('accept')?.includes('application/json')) return c.json({ ok: true, deletedWorkId: workId });
    return c.redirect(`/@${encodeURIComponent(rawHandle)}?tab=library`, 303);
  };
  app.post('/@:handle/works/:workId/delete', handlePostWorkDelete);
  app.post('/:handle{@[^/]+}/works/:workId/delete', handlePostWorkDelete);

  const optStr = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

  const handlePostWorkSourceLink = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const workId = c.req.param('workId') ?? '';
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const contentType = c.req.header('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body: Record<string, any> = isJson
      ? await c.req.json().catch((error: unknown) => {
          console.warn('[touched.page] Invalid JSON source payload:', error);
          return {};
        })
      : await c.req.parseBody().catch((error: unknown) => {
          console.warn('[touched.page] Invalid form source payload:', error);
          return {};
        });
    const wantsJson =
      Boolean(c.req.header('accept')?.includes('application/json')) ||
      isJson ||
      c.req.header('x-requested-with') === 'fetch';
    const fromPage = String(body.from ?? c.req.query('from') ?? 'library').trim() || 'library';

    const result = await repo.linkWorkSource(rawHandle, workId, {
      sourceInput: optStr(body.sourceInput),
      url: optStr(body.url),
      namespace: optStr(body.namespace),
      externalId: optStr(body.externalId),
      canonicalUrl: optStr(body.canonicalUrl),
      title: optStr(body.title),
      originalTitle: optStr(body.originalTitle),
      localizedTitles:
        body.localizedTitles && typeof body.localizedTitles === 'object' && !Array.isArray(body.localizedTitles)
          ? (body.localizedTitles as Record<string, string[]>)
          : undefined,
      coverUrl: optStr(body.coverUrl),
    });
    if (wantsJson) {
      return c.json(result, result.ok ? 200 : result.status);
    }
    const canonicalKey = result.ok ? result.canonicalKey : workId;
    const statusParam = result.ok ? result.status : 'error';
    const msgParam = result.ok ? result.message : (result.message || result.error);
    return c.redirect(
      `/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(canonicalKey)}/edit?tab=media&from=${encodeURIComponent(fromPage)}&sourceStatus=${encodeURIComponent(statusParam)}&sourceMsg=${encodeURIComponent(msgParam)}`,
      303,
    );
  };
  app.post('/@:handle/works/:workId/sources', handlePostWorkSourceLink);
  app.post('/:handle{@[^/]+}/works/:workId/sources', handlePostWorkSourceLink);

  const handlePostWorkSourceUnlink = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const workId = c.req.param('workId') ?? '';
    const sourceRefId = c.req.param('sourceRefId') ?? '';
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const contentType = c.req.header('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body: Record<string, any> = isJson
      ? await c.req.json().catch((error: unknown) => {
          console.warn('[touched.page] Invalid JSON unlink payload:', error);
          return {};
        })
      : contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')
        ? await c.req.parseBody().catch((error: unknown) => {
            console.warn('[touched.page] Invalid form unlink payload:', error);
            return {};
          })
        : {};
    const wantsJson =
      Boolean(c.req.header('accept')?.includes('application/json')) ||
      isJson ||
      c.req.header('x-requested-with') === 'fetch';
    const fromPage = String(body.from ?? c.req.query('from') ?? 'library').trim() || 'library';

    const result = await repo.unlinkWorkSource(rawHandle, workId, sourceRefId);
    if (wantsJson) {
      return c.json(result, result.ok ? 200 : result.status);
    }
    const canonicalKey = result.ok ? (result.redirectWorkPublicId || result.canonicalKey) : workId;
    const statusParam = result.ok ? result.status : 'error';
    const msgParam = result.ok ? result.message : (result.message || result.error);
    return c.redirect(
      `/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(canonicalKey)}/edit?tab=media&from=${encodeURIComponent(fromPage)}&sourceStatus=${encodeURIComponent(statusParam)}&sourceMsg=${encodeURIComponent(msgParam)}`,
      303,
    );
  };
  app.post('/@:handle/works/:workId/sources/:sourceRefId/delete', handlePostWorkSourceUnlink);
  app.post('/:handle{@[^/]+}/works/:workId/sources/:sourceRefId/delete', handlePostWorkSourceUnlink);

  const handlePostWorkAliasAdd = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const workId = c.req.param('workId') ?? '';
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const contentType = c.req.header('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body: Record<string, any> = isJson
      ? await c.req.json().catch((error: unknown) => {
          console.warn('[touched.page] Invalid JSON alias add payload:', error);
          return {};
        })
      : await c.req.parseBody().catch((error: unknown) => {
          console.warn('[touched.page] Invalid form alias add payload:', error);
          return {};
        });
    const rawTitle = Array.isArray(body.title) ? body.title[0] : body.title;
    const title = typeof rawTitle === 'string' ? rawTitle : rawTitle != null ? String(rawTitle) : '';
    const rawLocale = String((Array.isArray(body.locale) ? body.locale[0] : body.locale) ?? '').trim();
    const wantsJson =
      Boolean(c.req.header('accept')?.includes('application/json')) ||
      isJson ||
      c.req.header('x-requested-with') === 'fetch';
    const editUrl = `/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(workId)}/edit?tab=media`;
    if (
      rawLocale &&
      rawLocale.toLowerCase() !== 'auto' &&
      rawLocale.toLowerCase() !== WORK_SEARCH_ALIASES_KEY &&
      !normalizeTitleLocaleKey(rawLocale)
    ) {
      return c.json({ ok: false, status: 400, error: t('workEdit.aliasAddFailed') }, 400);
    }
    if (!repo.addWorkAlias) {
      return wantsJson ? c.json({ ok: false, status: 404, error: t('workEdit.aliasAddFailed') }, 404) : c.redirect(editUrl, 303);
    }
    const result = await repo.addWorkAlias(rawHandle, workId, { title, ...(rawLocale ? { locale: rawLocale } : {}) });
    if (wantsJson) return c.json(result, result.ok ? 200 : result.status);
    const fromPage = String(body.from ?? c.req.query('from') ?? 'library').trim() || 'library';
    return c.redirect(
      `/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(workId)}/edit?tab=media&from=${encodeURIComponent(fromPage)}${result.ok ? '&saved=1' : ''}`,
      303,
    );
  };
  app.post('/@:handle/works/:workId/aliases', handlePostWorkAliasAdd);
  app.post('/:handle{@[^/]+}/works/:workId/aliases', handlePostWorkAliasAdd);

  const handlePostWorkAliasDelete = async (c: any) => {
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    const workId = c.req.param('workId') ?? '';
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (rawHandle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const contentType = c.req.header('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body: Record<string, any> = isJson
      ? await c.req.json().catch((error: unknown) => {
          console.warn('[touched.page] Invalid JSON alias delete payload:', error);
          return {};
        })
      : await c.req.parseBody().catch((error: unknown) => {
          console.warn('[touched.page] Invalid form alias delete payload:', error);
          return {};
        });
    const locale = String(body.locale ?? '').trim() || WORK_SEARCH_ALIASES_KEY;
    const title = String(body.title ?? '').trim();
    const wantsJson = Boolean(c.req.header('accept')?.includes('application/json')) || isJson || c.req.header('x-requested-with') === 'fetch';
    if (!title) {
      return wantsJson ? c.json({ ok: false, error: t('workEdit.aliasRemoveFailed') }, 400) : c.redirect(`/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(workId)}/edit?tab=media`, 303);
    }
    if (!repo.deleteWorkAlias) {
      return wantsJson ? c.json({ ok: false, error: t('workEdit.aliasRemoveFailed') }, 404) : c.redirect(`/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(workId)}/edit?tab=media`, 303);
    }
    const result = await repo.deleteWorkAlias(rawHandle, workId, { locale, title });
    if (wantsJson) return c.json(result, result.ok ? 200 : result.status);
    const fromPage = String(body.from ?? c.req.query('from') ?? 'library').trim() || 'library';
    return c.redirect(
      `/@${encodeURIComponent(rawHandle)}/works/${encodeURIComponent(workId)}/edit?tab=media&from=${encodeURIComponent(fromPage)}${result.ok ? '&saved=1' : ''}`,
      303,
    );
  };
  app.post('/@:handle/works/:workId/aliases/delete', handlePostWorkAliasDelete);
  app.post('/:handle{@[^/]+}/works/:workId/aliases/delete', handlePostWorkAliasDelete);

  app.get('/@:handle', c => renderSpaceResponse(c, c.req.param('handle') ?? ''));
  app.get('/:handle{@.+}', c => renderSpaceResponse(c, c.req.param('handle') ?? ''));

  const handleCheckin = async (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const rawHandle = (c.req.param('handle') ?? '').replace(/^@/, '');
    if (!rawHandle || rawHandle !== viewer) return c.json({ error: t('ownCheckinOnly') }, 403);
    // Compatibility endpoint: viewing activity must never manufacture a contribution.
    const count = await repo.getCheckinCount(rawHandle);
    return c.text(t('checkedInToday', { count }));
  };
  app.post('/@:handle/checkin', handleCheckin);
  app.post('/:handle{@.+}/checkin', handleCheckin);

  const handleFollow = async (c: any) => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const handle = c.req.param('handle').replace(/^@/, '');
    const result = await repo.toggleFollow(viewer, handle);
    if (!result.ok) return result.status === 404 ? c.notFound() : c.json({ error: result.error }, result.status);
    if (
      c.req.path.startsWith('/api/') ||
      c.req.header('accept')?.includes('application/json') ||
      c.req.header('x-requested-with') === 'fetch'
    ) {
      return c.json({ ok: true, handle, following: result.following });
    }
    const body = await ctx.readMutationBody(c);
    const safeReturnTo = sanitizeSafeRelativePath(String(body.returnTo ?? ''));
    if (safeReturnTo) return c.redirect(safeReturnTo, 303);
    return renderSpaceResponse(c, handle, 'me');
  };
  app.post('/@:handle/follow', handleFollow);
  app.post('/:handle{@[^/]+}/follow', handleFollow);
  app.post('/api/users/:handle/follow', handleFollow);

  registerSpaceTopicMutationRoutes(ctx);
}
