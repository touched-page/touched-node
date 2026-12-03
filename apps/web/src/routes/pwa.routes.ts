import { readFileSync } from 'node:fs';
import { getCookie } from 'hono/cookie';
import type { Context } from 'hono';
import { detectNsfwSignal } from '../site-rules/index.js';
import { normalizeRating } from '@touched/widgets';
import type { WebAppContext } from '../context.js';
import { httpUrl } from '../data/memory-repository.js';
import { t } from '../i18n.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { codePointLength, REVIEW_NOTE_MAX_WEIGHT, STATUS_TEXT_MAX, URL_MAX, weightedTextLength } from '../utils/limits.js';
import { inferMediaTypeFromUrlOnly, parseShareTargetQuery } from '../utils/pwa-share-parse.js';
import { buildServiceWorkerScript, buildWebAppManifest } from '../utils/pwa-sw.js';
import { renderOfflinePage } from '../views/pwa-offline.view.js';
import { renderShareCapturePage, type ShareCaptureCandidate } from '../views/pwa-share.view.js';

const SUPPORTED_LOCALES = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const;

function resolveOfflineLocale(c: Context): string {
  const queryHl = c.req.query('hl');
  if (queryHl && (SUPPORTED_LOCALES as readonly string[]).includes(queryHl)) return queryHl;
  const cookieHl = getCookie(c, 'tp_hl');
  if (cookieHl && (SUPPORTED_LOCALES as readonly string[]).includes(cookieHl)) return cookieHl;
  const header = c.req.header('accept-language') || '';
  const lower = header.toLowerCase();
  if (/zh-(?:tw|hk|mo|hant)/.test(lower)) return 'zh-TW';
  if (/\bzh\b|zh-/.test(lower)) return 'zh-CN';
  if (/\bja\b|ja-/.test(lower)) return 'ja';
  if (/\bko\b|ko-/.test(lower)) return 'ko';
  if (/\ben\b|en-/.test(lower)) return 'en';
  return 'zh-CN';
}

export function registerPwaRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, buildDisplayContext, rejectUnauthenticated, readMutationBody } = ctx;
  const writeRateLimit = createRateLimitMiddleware({
    keyPrefix: 'web-pwa-share',
    limit: ctx.options.rateLimits?.write?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WRITE_MAX', 30),
    windowMs: ctx.options.rateLimits?.write?.windowMs ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WINDOW_MS', 60_000),
    trustProxy: ctx.options.rateLimits?.trustProxy,
  });

  app.get('/manifest.webmanifest', c => {
    c.header('Content-Type', 'application/manifest+json; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=3600');
    c.header('X-Content-Type-Options', 'nosniff');
    return c.body(JSON.stringify(buildWebAppManifest()), 200);
  });

  app.get('/sw.js', c => {
    c.header('Content-Type', 'application/javascript; charset=utf-8');
    c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
    c.header('Service-Worker-Allowed', '/');
    c.header('X-Content-Type-Options', 'nosniff');
    return c.body(buildServiceWorkerScript(), 200);
  });

  app.get('/pwa-share-native.js', c => {
    c.header('Content-Type', 'text/javascript; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=3600');
    c.header('X-Content-Type-Options', 'nosniff');
    return c.body(readFileSync(new URL('../../public/pwa-share-native.js', import.meta.url), 'utf8'));
  });

  app.get('/offline', c => {
    c.header('Content-Type', 'text/html; charset=utf-8');
    c.header('Cache-Control', 'private, max-age=3600');
    c.header('Vary', 'Cookie, Accept-Language');
    return c.body(renderOfflinePage(resolveOfflineLocale(c)), 200);
  });

  app.get('/me', c => {
    c.header('Cache-Control', 'private, no-store');
    const search = new URL(c.req.url).search;
    const handle = currentHandle();
    if (!handle) {
      return c.redirect(`${ctx.loginPath}?returnTo=${encodeURIComponent(`/me${search}`)}`, 302);
    }
    return c.redirect(`/@${encodeURIComponent(handle)}${search}`, 302);
  });

  app.get('/share', async c => {
    c.header('Cache-Control', 'private, no-store');
    const handle = currentHandle();
    const fullPath = `/share${new URL(c.req.url).search}`;
    if (!handle) {
      return c.redirect(`${ctx.loginPath}?returnTo=${encodeURIComponent(fullPath)}`, 302);
    }

    const parsed = parseShareTargetQuery({
      title: c.req.query('title'),
      text: c.req.query('text'),
      url: c.req.query('url'),
    });
    const forceNew = c.req.query('mode') === 'new';
    const explicitWorkId = (c.req.query('workId') || '').trim();

    // STRICT ZERO SERVER EGRESS: local DB queries only, zero outbound fetch calls.
    const [spaceData, explicitWorkData, urlMatchedWork] = await Promise.all([
      repo.getSpacePageData(handle, handle),
      !forceNew && explicitWorkId
        ? repo.getWorkPageData(explicitWorkId, handle, { lang: 'all', sort: 'latest' })
        : Promise.resolve(null),
      !forceNew && !explicitWorkId && parsed.url
        ? repo.findWorkBySourceUrl(parsed.url)
        : Promise.resolve(null),
    ]);

    const matchedWork = explicitWorkData?.work ?? urlMatchedWork ?? null;
    const selectedViaCandidate = Boolean(explicitWorkData?.work);
    const inLibSet = new Set((spaceData?.study.states ?? []).map(st => st.workId));
    const existingState = matchedWork
      ? (spaceData?.study.states.find(st => st.workId === matchedWork.id) ?? null)
      : null;

    let candidates: ShareCaptureCandidate[] = [];
    if (!matchedWork && !forceNew && parsed.title) {
      const localMatches = await repo.searchWorks(parsed.title, { limit: 3, viewerHandle: handle });
      candidates = localMatches.map(work => ({ work, inLibrary: inLibSet.has(work.id) }));
    }

    const initialMediaType = matchedWork
      ? matchedWork.category === 'screen'
        ? matchedWork.subtype === 'anime'
          ? 'anime'
          : 'movie'
        : matchedWork.category === 'audio'
          ? 'music'
          : matchedWork.category
      : await inferMediaTypeFromUrlOnly(parsed.url);
    const initialIsNsfw = matchedWork ? false : Boolean(parsed.url && detectNsfwSignal({ url: parsed.url }));

    const display = await buildDisplayContext({
      tierLabels: spaceData?.tierLabels,
      avatars: spaceData?.avatars,
    });
    const mintedEdgeToken = ctx.catalogEdgeUrl ? ctx.mintCatalogEdgeToken(handle) : null;
    return c.html(
      renderShareCapturePage({
        display,
        handle,
        extractedUrl: parsed.url,
        initialTitle: parsed.title,
        initialMediaType,
        initialIsNsfw,
        matchedWork,
        existingState,
        candidates,
        selectedViaCandidate,
        catalogEdgeUrl: ctx.catalogEdgeUrl,
        catalogEdgeToken: mintedEdgeToken?.token,
        catalogEdgeTokenExp: mintedEdgeToken?.exp,
      }),
    );
  });

  app.post('/share', writeRateLimit, async c => {
    c.header('Cache-Control', 'private, no-store');
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const body = await readMutationBody(c);
    const wantsJson =
      Boolean(c.req.header('content-type')?.includes('application/json')) ||
      Boolean(c.req.header('accept')?.includes('application/json')) ||
      c.req.header('x-requested-with') === 'fetch';

    const existingWorkId = String(body.existingWorkId ?? '').trim();
    const rawSourceUrl = typeof body.sourceUrl === 'string' ? body.sourceUrl.trim() : '';
    if (rawSourceUrl.length > URL_MAX) {
      return c.json({ error: t('limits.urlTooLong') }, 400);
    }
    const rawTier = String(body.rating ?? body.systemList ?? 'ready').trim();
    const rating = rawTier === 'ready' || rawTier === 'archive' ? undefined : (normalizeRating(rawTier) ?? undefined);
    const statusText = String(body.statusText ?? '').trim();
    const note = String(body.note ?? '').trim();
    const visibility: 'public' | 'private' | undefined =
      body.visibility === 'private' ? 'private' : body.visibility === 'public' ? 'public' : undefined;
    const sourceUrl = rawSourceUrl ? httpUrl(rawSourceUrl) : undefined;
    if (rawSourceUrl && !sourceUrl) return c.json({ error: t('sources.invalidInput') }, 400);

    if (existingWorkId) {
      if (weightedTextLength(note) > REVIEW_NOTE_MAX_WEIGHT) {
        return c.json({ error: t('limits.reviewNoteTooLong') }, 400);
      }
      if (codePointLength(statusText) > STATUS_TEXT_MAX) {
        return c.json({ error: t('limits.statusTooLong') }, 400);
      }
      if (sourceUrl) {
        // A suggested match can add an unclaimed source, never merge existing works.
        const linked = await repo.linkWorkSource(viewer, existingWorkId, { url: sourceUrl, attachOnly: true });
        if (!linked.ok) {
          return c.json({ error: t(linked.status === 409 ? 'pwa.shareSourceConflict' : 'pwa.shareSaveFailed') }, linked.status);
        }
      }
      const res = await repo.markWorkFromWeb(viewer, existingWorkId, {
        status: statusText,
        systemList: rating ? String(rating) : rawTier === 'archive' ? 'archive' : 'ready',
        rating,
        note,
        tags: [],
        preserveTags: true,
        topicTitle: '',
        topicScore: undefined,
        topicNote: '',
        visibility,
        allowComments: true,
        justNowLabel: t('justNow'),
      });
      if (res.kind === 'not_found') return c.notFound();
      if (res.kind === 'error') return c.json({ error: res.error }, res.status);
      const redirectUrl = `/@${encodeURIComponent(viewer)}?tab=library&work=${encodeURIComponent(existingWorkId)}`;
      return wantsJson ? c.json({ ok: true, state: res.state, redirectUrl }) : c.redirect(redirectUrl, 303);
    }

    const rawCoverUrl = typeof body.coverUrl === 'string' ? body.coverUrl.trim() : '';
    const candidateCover = rawCoverUrl && rawCoverUrl.length <= URL_MAX ? httpUrl(rawCoverUrl) : undefined;
    const safeCoverUrl = candidateCover && !/\/api\/(?:proxy\/image|image-proxy)(?:[/?#]|$)/i.test(candidateCover)
      ? candidateCover
      : undefined;
    const parsedYear = Number(body.releaseYear);
    const releaseYear = Number.isInteger(parsedYear) && parsedYear >= 1800 && parsedYear <= 2100 ? parsedYear : undefined;
    const rawNsfw = Array.isArray(body.isNsfw) ? body.isNsfw[body.isNsfw.length - 1] : body.isNsfw;
    const isNsfw = rawNsfw === true || rawNsfw === 'true' || rawNsfw === 'on' || rawNsfw === '1';

    // STRICT ZERO SERVER EGRESS: allowLiveFetch is ALWAYS false on /share.
    const result = await repo.createOrResolveWorkAndMark(viewer, {
      title: String(body.title ?? '').trim(),
      mediaType: String(body.mediaType ?? 'game').trim(),
      sourceUrl,
      systemList: rating ? String(rating) : 'ready',
      rating,
      statusText,
      note,
      visibility,
      coverUrl: safeCoverUrl,
      originalTitle: typeof body.originalTitle === 'string' ? body.originalTitle.trim() : undefined,
      releaseYear,
      creatorText: typeof body.creatorText === 'string' ? body.creatorText.trim() : undefined,
      isNsfw,
      justNowLabel: t('justNow'),
      allowLiveFetch: false,
    });
    if (result.kind === 'error') {
      if (wantsJson) return c.json({ error: result.error }, result.status);
      const display = await buildDisplayContext();
      const mintedEdgeToken = ctx.catalogEdgeUrl ? ctx.mintCatalogEdgeToken(viewer) : null;
      return c.html(
        renderShareCapturePage({
          display,
          handle: viewer,
          extractedUrl: rawSourceUrl,
          initialTitle: String(body.title ?? '').trim(),
          initialMediaType: String(body.mediaType ?? 'game').trim(),
          initialIsNsfw: isNsfw,
          matchedWork: null,
          existingState: null,
          candidates: [],
          errorMessage: result.error,
          catalogEdgeUrl: ctx.catalogEdgeUrl,
          catalogEdgeToken: mintedEdgeToken?.token,
          catalogEdgeTokenExp: mintedEdgeToken?.exp,
        }),
        400,
      );
    }
    const redirectUrl = `/@${encodeURIComponent(viewer)}?tab=library&work=${encodeURIComponent(result.work.id)}`;
    return wantsJson
      ? c.json({ ok: true, work: result.work, state: result.state, created: result.created, redirectUrl })
      : c.redirect(redirectUrl, 303);
  });
}
