import type { Context, Hono, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { TOUCHED_BACKUP_VERSION } from '@touched/shared/protocol';
import {
  BODY_LIMIT_DEFAULT_BYTES,
  BODY_LIMIT_IMPORT_BYTES,
  buildFollowingJsonPayload,
  filterPublicSourceRefs,
  generateWorkCardHtml,
  httpUrl,
  normalizeRating,
  renderFollowingOpmlXml,
  resolveConfiguredPublicOrigin,
  resolvePublicOrigin,
  sanitizeBackupFilenameHandle,
} from '@touched/web';
import { backupPayloadSchema } from './repo-backup-import.js';
import type { ExtensionCaptureInput } from './repo-works.js';
import type { PersonalNodeRepository } from './repository.js';

const EXTENSION_STARTER_RULES_PATH = '/api/extension/rules/starter.json';

function isAllowedApiCorsOrigin(origin: string, c: Context): boolean {
  if (!origin) return false;
  const configured = resolveConfiguredPublicOrigin();
  if (configured && origin === configured) return true;
  if (origin === resolvePublicOrigin(c)) return true;
  return /^(?:https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|(?:[a-z0-9-]+\.)?touched\.page)(?::\d+)?|(?:chrome|moz|edge|safari-web)-extension:\/\/[^/]+)$/i.test(
    origin,
  );
}

async function readJsonBody(c: Context): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false }> {
  try {
    const data = await c.req.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false };
    return { ok: true, data: data as Record<string, unknown> };
  } catch (error) {
    console.warn('[personal-node] Malformed JSON request body:', error);
    return { ok: false };
  }
}

export function mountDataRoutes(
  app: Hono,
  repo: PersonalNodeRepository,
  ownerOnly: MiddlewareHandler,
): Hono {
  app.use('/api/*', (c, next) =>
    c.req.path === EXTENSION_STARTER_RULES_PATH
      ? next()
      : cors({
          origin: (origin, ctx) => (isAllowedApiCorsOrigin(origin, ctx) ? origin : resolvePublicOrigin(ctx)),
          credentials: true,
          allowMethods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
          allowHeaders: ['Authorization', 'Content-Type', 'Accept', 'X-Requested-With'],
          exposeHeaders: ['Content-Disposition'],
        })(c, next),
  );

  const importLimit = bodyLimit({
    maxSize: BODY_LIMIT_IMPORT_BYTES,
    onError: c => c.json({ error: 'payload_too_large', maxBytes: BODY_LIMIT_IMPORT_BYTES }, 413),
  });
  const defaultLimit = bodyLimit({
    maxSize: BODY_LIMIT_DEFAULT_BYTES,
    onError: c => c.json({ error: 'payload_too_large', maxBytes: BODY_LIMIT_DEFAULT_BYTES }, 413),
  });

  const handleExport = async (c: Context) => {
    const backup = await repo.exportBackup();
    const safeHandle = sanitizeBackupFilenameHandle(backup.profile.handle);
    c.header('Content-Type', 'application/json; charset=utf-8');
    c.header('Content-Disposition', `attachment; filename="touched-backup-${safeHandle}.json"`);
    c.header('Cache-Control', 'no-store');
    return c.body(JSON.stringify(backup, null, 2), 200);
  };
  app.get('/api/export.json', ownerOnly, handleExport);
  app.get('/api/me/export.json', ownerOnly, handleExport);

  const handleImport = async (c: Context) => {
    const bodyRes = await readJsonBody(c);
    if (!bodyRes.ok) return c.json({ error: 'invalid_backup_json', message: 'Expected valid JSON backup body' }, 400);
    if (bodyRes.data.format !== TOUCHED_BACKUP_VERSION) {
      return c.json({ error: 'invalid_backup_format', message: `Expected format "${TOUCHED_BACKUP_VERSION}"` }, 400);
    }
    const parsed = backupPayloadSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return c.json({ error: 'invalid_backup_payload', issues: parsed.error.issues.slice(0, 6) }, 400);
    }
    const isMerge = parsed.data.mode === 'merge' || c.req.query('mode') === 'merge';
    const imported = await repo.importBackup(parsed.data, { mode: isMerge ? 'merge' : 'import' });
    c.header('Cache-Control', 'no-store');
    return c.json({ ok: true, imported }, 200);
  };
  app.post('/api/import', ownerOnly, importLimit, handleImport);
  app.post('/api/me/import', ownerOnly, importLimit, handleImport);

  app.get('/api/me/following.json', ownerOnly, async c => {
    const cfg = await repo.getOwnerConfig();
    const payload = buildFollowingJsonPayload({ ownerHandle: cfg.handle, origin: resolvePublicOrigin(c), items: [] });
    c.header('Content-Type', 'application/json; charset=utf-8');
    c.header('Cache-Control', 'no-store');
    return c.body(JSON.stringify(payload, null, 2), 200);
  });

  app.get('/api/me/following.opml', ownerOnly, async c => {
    const cfg = await repo.getOwnerConfig();
    const xml = renderFollowingOpmlXml({ ownerHandle: cfg.handle, origin: resolvePublicOrigin(c), items: [] });
    c.header('Content-Type', 'text/x-opml; charset=utf-8');
    c.header('Content-Disposition', 'attachment; filename="touched-following.opml"');
    c.header('Cache-Control', 'no-store');
    return c.body(xml, 200);
  });

  app.get('/api/me/space', ownerOnly, async c => {
    const payload = await repo.getExtensionSpaceSnapshot();
    c.header('Cache-Control', 'no-store');
    return c.json(payload, 200);
  });

  app.get('/api/works/by-url', ownerOnly, async c => {
    const rawUrl = c.req.query('url')?.trim();
    const ns = c.req.query('namespace')?.trim();
    const extId = (c.req.query('workId') ?? c.req.query('externalId'))?.trim();
    const owner = await repo.getOwnerConfig();

    let workKey: string | null = null;
    if (ns && extId) {
      workKey = (await repo.resolveWorkKey(`${ns}:${extId}`))?.canonicalKey ?? null;
    }
    if (!workKey && rawUrl) {
      const safeUrl = httpUrl(rawUrl);
      if (!safeUrl && !(ns && extId)) return c.json({ error: 'Invalid URL' }, 400);
      if (safeUrl) {
        const matched = await repo.findWorkBySourceUrl(safeUrl);
        workKey = matched?.id ?? null;
      }
    }
    if (!workKey) {
      c.header('Cache-Control', 'no-store');
      return c.json({
        found: false,
        work: null,
        sourceRefs: [],
        states: [],
        publicStates: [],
        impressions: [],
        articles: [],
        linkedArticles: [],
        topics: [],
      });
    }
    const page = await repo.getWorkPageData(workKey, owner.handle, { lang: c.req.query('langs') || 'all', sort: 'latest' });
    if (!page) return c.json({ found: false, work: null, sourceRefs: [], states: [], publicStates: [], impressions: [], articles: [], linkedArticles: [], topics: [] });
    const states = page.viewerWorkState ? [page.viewerWorkState] : [];
    c.header('Cache-Control', 'no-store');
    return c.json({
      found: true,
      work: page.work,
      sourceRefs: page.work.sourceRefs,
      averageRating: page.work.ratingAverage ? Number(page.work.ratingAverage) : null,
      states,
      publicStates: states.filter(s => s.visibility !== 'private'),
      impressions: page.impressions,
      articles: page.articles,
      linkedArticles: page.articles,
      topics: [],
    });
  });

  const handleCapture = async (c: Context) => {
    const bodyRes = await readJsonBody(c);
    if (!bodyRes.ok) return c.json({ error: 'Expected JSON body' }, 400);
    const result = await repo.captureWork(bodyRes.data as ExtensionCaptureInput);
    if (!result.ok) return c.json({ error: result.error }, result.status);
    const verifiedRefs = filterPublicSourceRefs(result.work.sourceRefs);
    const discussUrl = `${resolvePublicOrigin(c)}/works/${result.work.id}`;
    const cardHtml = generateWorkCardHtml({
      workUrl: verifiedRefs[0]?.canonicalUrl ?? discussUrl,
      sources: verifiedRefs.length > 0 ? verifiedRefs.map(sr => ({ namespace: sr.namespace, url: sr.canonicalUrl })) : undefined,
      workTitle: result.work.primaryTitle,
      category: result.work.category,
      coverUrl: result.work.isNsfw ? undefined : (result.state.customCoverUrl || result.work.coverUrl),
      status: result.state.status,
      partContext: result.state.statusText,
      rating: result.state.rating,
      note: result.state.summaryNote,
      discussUrl,
    });
    c.header('Cache-Control', 'no-store');
    return c.json({ ok: true, created: result.created, work: result.work, sourceRef: result.sourceRef, state: result.state, cardHtml }, 200);
  };
  app.post('/api/works/capture', ownerOnly, defaultLimit, handleCapture);
  app.post('/api/marks', ownerOnly, defaultLimit, handleCapture);

  app.post('/api/works/quick-add', ownerOnly, defaultLimit, async c => {
    const bodyRes = await readJsonBody(c);
    if (!bodyRes.ok) return c.json({ error: 'Expected JSON body' }, 400);
    const b = bodyRes.data;
    const owner = await repo.getOwnerConfig();
    const rawTier = String(b.rating ?? b.systemList ?? 'ready').trim();
    const rating = rawTier === 'ready' || rawTier === 'archive' ? undefined : (normalizeRating(rawTier) ?? undefined);
    const rawSourceUrl = typeof b.sourceUrl === 'string' ? b.sourceUrl : typeof b.url === 'string' ? b.url : '';
    const res = await repo.createOrResolveWorkAndMark(owner.handle, {
      title: String(b.title ?? '').trim(),
      mediaType: String(b.mediaType ?? b.category ?? 'other').trim(),
      sourceUrl: rawSourceUrl ? httpUrl(rawSourceUrl) : undefined,
      systemList: b.systemList === 'archive' ? 'archive' : rating ? String(rating) : 'ready',
      rating,
      statusText: typeof b.statusText === 'string' ? b.statusText : undefined,
      note: typeof b.note === 'string' ? b.note : undefined,
      visibility: b.visibility === 'private' ? 'private' : b.visibility === 'public' ? 'public' : undefined,
      coverUrl: typeof b.coverUrl === 'string' ? httpUrl(b.coverUrl) : undefined,
      originalTitle: typeof b.originalTitle === 'string' ? b.originalTitle : undefined,
      releaseYear: typeof b.releaseYear === 'number' ? b.releaseYear : undefined,
      creatorText: typeof b.creatorText === 'string' ? b.creatorText : undefined,
      isNsfw: b.isNsfw === true,
      justNowLabel: '刚刚',
      allowLiveFetch: false,
    });
    if (res.kind === 'error') return c.json({ error: res.error }, res.status);
    c.header('Cache-Control', 'no-store');
    return c.json({ ok: true, created: res.created, work: res.work, state: res.state }, 200);
  });

  app.post('/api/works/resolve', ownerOnly, defaultLimit, async c => {
    const bodyRes = await readJsonBody(c);
    if (!bodyRes.ok) return c.json({ error: 'Expected JSON body' }, 400);
    const b = bodyRes.data;
    const rawUrl = httpUrl(b.url) ?? httpUrl(b.canonicalUrl);
    if (rawUrl) {
      const resolved = await repo.resolveOrCreateWorkFromUrl(rawUrl, { html: typeof b.html === 'string' ? b.html : '', allowLiveFetch: false });
      return c.json(resolved, 200);
    }
    if (typeof b.namespace === 'string' && (typeof b.externalId === 'string' || typeof b.workId === 'string')) {
      const cap = await repo.captureWork(b as ExtensionCaptureInput);
      if (!cap.ok) return c.json({ error: cap.error }, cap.status);
      return c.json({ work: cap.work, sourceRef: cap.sourceRef, created: cap.created }, 200);
    }
    return c.json({ error: 'url or namespace + workId is required' }, 400);
  });

  app.post('/api/works/:workKey/sources', ownerOnly, defaultLimit, async c => {
    const bodyRes = await readJsonBody(c);
    if (!bodyRes.ok) return c.json({ error: 'Expected JSON body' }, 400);
    const owner = await repo.getOwnerConfig();
    const res = await repo.linkWorkSource(owner.handle, c.req.param('workKey'), bodyRes.data as any);
    return c.json(res, res.ok ? 200 : res.status);
  });

  app.post('/api/topics', ownerOnly, defaultLimit, async c => {
    const bodyRes = await readJsonBody(c);
    if (!bodyRes.ok) return c.json({ error: 'Expected JSON body' }, 400);
    const owner = await repo.getOwnerConfig();
    const res = await repo.saveTopic(owner.handle, undefined, { body: bodyRes.data, isJson: true });
    if (res.kind !== 'saved_topic') return c.json({ error: res.kind === 'error' ? res.error : 'Not found' }, res.kind === 'error' ? res.status : 404);
    return c.json({ ok: true, topic: res.topic }, 201);
  });

  return app;
}
