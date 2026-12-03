import { randomUUID } from 'node:crypto';
import type { Context, Hono, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import {
  buildMcpDiscoveryPayload,
  buildMcpUnauthorizedResponse,
  handleMcpHttpRequest,
  MCP_CORS_HEADERS,
} from '@touched/mcp';
import {
  BODY_LIMIT_CONTENT_BYTES,
  BODY_LIMIT_DEFAULT_BYTES,
  computeWorkTierBreakdown,
  createRateLimitMiddleware,
  filterPublicSourceRefs,
  isWorkNsfw,
  normalizeRating,
  parsePositiveIntEnv,
  shouldHideNsfwOnDiscover,
  TOPIC_CONTEXT_NOTE_MAX,
} from '@touched/web';
import type { OwnerAuth } from './auth.js';
import { findWorkRowByAnyKey } from './repo-loader.js';
import type { PersonalNodeRepository } from './repository.js';

async function readJsonObj(c: Context): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false }> {
  try {
    const data = await c.req.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false };
    return { ok: true, data: data as Record<string, unknown> };
  } catch (error) {
    console.warn('[personal-node] Malformed JSON body:', error);
    return { ok: false };
  }
}

export function mountMcpAndApiRoutes(
  app: Hono,
  repo: PersonalNodeRepository,
  auth: OwnerAuth,
  ownerOnly: MiddlewareHandler,
  publicOrigin: (c: Context) => string,
): Hono {
  const defaultLimit = bodyLimit({
    maxSize: BODY_LIMIT_DEFAULT_BYTES,
    onError: c => c.json({ error: 'payload_too_large', maxBytes: BODY_LIMIT_DEFAULT_BYTES }, 413),
  });
  const contentLimit = bodyLimit({
    maxSize: BODY_LIMIT_CONTENT_BYTES,
    onError: c => c.json({ error: 'payload_too_large', maxBytes: BODY_LIMIT_CONTENT_BYTES }, 413),
  });

  app.get('/api/works/search', async c => {
    const isOwner = auth.isOwner(c);
    const owner = await repo.getOwnerConfig();
    const q = (c.req.query('q') || '').trim();
    const category = (c.req.query('category') || '').trim().toLowerCase();
    const limit = Math.min(24, Math.max(1, Number(c.req.query('limit')) || 12));
    const hideNsfw = shouldHideNsfwOnDiscover(isOwner ? { nsfwMode: owner.nsfwMode } : null);
    const matches = (
      await repo.searchWorks(q, {
        limit,
        hideNsfw,
        category: category || undefined,
        viewerHandle: isOwner ? owner.handle : null,
      })
    ).slice(0, limit);
    c.header('Cache-Control', 'no-store');
    return c.json({
      works: matches.map(w => ({
        id: w.id,
        slug: w.id,
        primaryTitle: w.primaryTitle,
        titlesI18n: w.titlesI18n,
        category: w.category,
        subtype: w.subtype,
        creatorText: w.creatorText,
        releaseYear: w.releaseYear,
        isNsfw: isWorkNsfw(w),
        ratingCount: w.ratingCount,
        averageRating: w.ratingAverage ? Number(w.ratingAverage) : null,
      })),
    });
  });

  app.get('/api/works/:idOrSlug', async c => {
    const isOwner = auth.isOwner(c);
    const owner = await repo.getOwnerConfig();
    const page = await repo.getWorkPageData(
      c.req.param('idOrSlug'),
      isOwner ? owner.handle : null,
      { lang: c.req.query('langs') || 'all', sort: c.req.query('sort') || 'latest' },
    );
    if (!page) return c.json({ error: 'Work not found' }, 404);
    const rawTier = Number(c.req.query('tier') || '');
    const tierBreakdown = computeWorkTierBreakdown(page.impressions).counts;
    const filteredImpressions = Number.isInteger(rawTier) && rawTier >= 1 && rawTier <= 5
      ? page.impressions.filter(imp => imp.ratingAtLog === rawTier)
      : page.impressions;
    c.header('Cache-Control', 'no-store');
    return c.json({
      work: {
        ...page.work,
        slug: page.work.id,
      },
      sourceRefs: isOwner ? page.work.sourceRefs : filterPublicSourceRefs(page.work.sourceRefs),
      averageRating: page.work.ratingAverage ? Number(page.work.ratingAverage) : null,
      impressions: filteredImpressions,
      states: page.viewerWorkState ? [page.viewerWorkState] : [],
      articles: page.articles,
      topicItems: [],
      tierBreakdown,
    });
  });

  app.get('/api/articles/:idOrSlug', async c => {
    const isOwner = auth.isOwner(c);
    const owner = await repo.getOwnerConfig();
    const reader = await repo.getArticleReaderData(c.req.param('idOrSlug'), isOwner ? owner.handle : null);
    if (!reader) return c.json({ error: 'Article not found' }, 404);
    c.header('Cache-Control', 'no-store');
    return c.json({
      article: {
        ...reader.article,
        slug: reader.article.id,
        author: reader.author
          ? { handle: reader.author.handle, displayName: reader.author.displayName }
          : { handle: owner.handle, displayName: owner.displayName },
      },
    });
  });

  app.post('/api/articles', ownerOnly, contentLimit, async c => {
    const bodyRes = await readJsonObj(c);
    if (!bodyRes.ok) return c.json({ error: 'Expected JSON body' }, 400);
    const b = bodyRes.data;
    const owner = await repo.getOwnerConfig();
    const workIds = Array.isArray(b.workIds) ? b.workIds.map(String).filter(Boolean) : [];
    const res = await repo.saveOrPublishArticle(owner.handle, {
      title: String(b.title ?? ''),
      contentMarkdown: String(b.contentMarkdown ?? ''),
      summary: typeof b.summary === 'string' ? b.summary : undefined,
      originalUrl: typeof b.originalUrl === 'string' ? b.originalUrl : '',
      workId: workIds[0] || (typeof b.workId === 'string' ? b.workId : ''),
      workIds,
      visibility: b.visibility === 'private' ? 'private' : 'public',
      displayMode: b.displayMode === 'title_only' || b.displayMode === 'summary' ? b.displayMode : 'full_text',
      allowComments: b.allowComments !== false,
      isNsfw: b.isNsfw === true,
    });
    if (res.kind !== 'ok') {
      const status = res.kind === 'error' ? 400 : res.kind === 'forbidden' ? 403 : 404;
      return c.json({ error: res.kind === 'error' ? res.error : res.kind }, status);
    }
    return c.json({ article: { ...res.article, slug: res.article.id } }, 201);
  });

  app.patch('/api/topics/:id', ownerOnly, defaultLimit, async c => {
    const bodyRes = await readJsonObj(c);
    if (!bodyRes.ok) return c.json({ error: 'Expected JSON body' }, 400);
    const owner = await repo.getOwnerConfig();
    const topicParam = c.req.param('id').trim();
    const existing = await repo.db.queryOne<{ title: string; description: string; visibility: string }>(
      `SELECT title, description, visibility FROM topics WHERE id = $1 OR slug = $1 LIMIT 1`,
      [topicParam],
    );
    if (!existing) return c.json({ error: 'Topic not found' }, 404);
    const mergedBody = {
      title: bodyRes.data.title ?? existing.title,
      ...(bodyRes.data.description !== undefined ? { description: bodyRes.data.description } : {}),
      ...(bodyRes.data.visibility !== undefined ? { visibility: bodyRes.data.visibility } : {}),
    };
    const res = await repo.saveTopic(owner.handle, topicParam, { body: mergedBody, isJson: true });
    if (res.kind !== 'saved_topic') {
      return c.json({ error: res.kind === 'error' ? res.error : 'Not found' }, res.kind === 'error' ? res.status : 404);
    }
    return c.json({ ok: true, topic: res.topic }, 200);
  });

  app.post('/api/topics/:id/items', ownerOnly, defaultLimit, async c => {
    const bodyRes = await readJsonObj(c);
    if (!bodyRes.ok) return c.json({ error: 'Expected JSON body' }, 400);
    const topicParam = c.req.param('id').trim();
    const topicRow = await repo.db.queryOne<{ id: string }>(
      `SELECT id FROM topics WHERE id = $1 OR slug = $1 LIMIT 1`,
      [topicParam],
    );
    if (!topicRow) return c.json({ error: 'Topic not found' }, 404);
    const rawWorkId = String(bodyRes.data.workId ?? '').trim();
    if (!rawWorkId) return c.json({ error: 'workId is required' }, 400);
    const foundWork = await findWorkRowByAnyKey(repo.db, rawWorkId);
    if (!foundWork) return c.json({ error: 'Work not found' }, 404);
    const contextNote = typeof bodyRes.data.contextNote === 'string'
      ? bodyRes.data.contextNote.trim().slice(0, TOPIC_CONTEXT_NOTE_MAX)
      : '';
    const rawScore = bodyRes.data.topicScore;
    const topicScore = rawScore === null || rawScore === undefined
      ? null
      : (normalizeRating(typeof rawScore === 'number' || typeof rawScore === 'string' ? rawScore : null) ?? null);
    const now = new Date().toISOString();
    const existingItem = await repo.db.queryOne<{ id: string; position: number }>(
      `SELECT id, position FROM topic_items WHERE topic_id = $1 AND work_id = $2 LIMIT 1`,
      [topicRow.id, foundWork.row.id],
    );
    if (existingItem) {
      await repo.db.query(
        `UPDATE topic_items SET context_note = $1, topic_score = $2 WHERE id = $3`,
        [contextNote, topicScore, existingItem.id],
      );
      return c.json({ item: { id: existingItem.id, workId: foundWork.row.public_id, contextNote, topicScore } }, 201);
    }
    const newId = `ti-${randomUUID().slice(0, 12)}`;
    const countRow = await repo.db.queryOne<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM topic_items WHERE topic_id = $1`,
      [topicRow.id],
    );
    const position = Number(countRow?.cnt ?? 0);
    await repo.db.query(
      `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [newId, topicRow.id, foundWork.row.id, contextNote, topicScore, position, now],
    );
    return c.json({ item: { id: newId, workId: foundWork.row.public_id, contextNote, topicScore } }, 201);
  });

  app.delete('/api/topics/:id/items/:workKey', ownerOnly, async c => {
    const topicRow = await repo.db.queryOne<{ id: string }>(
      `SELECT id FROM topics WHERE id = $1 OR slug = $1 LIMIT 1`,
      [c.req.param('id').trim()],
    );
    if (!topicRow) return c.json({ error: 'Topic not found' }, 404);
    const foundWork = await findWorkRowByAnyKey(repo.db, c.req.param('workKey').trim());
    if (!foundWork) return c.json({ error: 'Topic item not found' }, 404);
    const res = await repo.db.query<{ id: string }>(
      `DELETE FROM topic_items WHERE topic_id = $1 AND work_id = $2 RETURNING id`,
      [topicRow.id, foundWork.row.id],
    );
    return res.rows.length > 0 ? c.json({ deleted: true }) : c.json({ error: 'Topic item not found' }, 404);
  });

  const mcpRateLimit = createRateLimitMiddleware({
    keyPrefix: 'pn-mcp',
    limit: parsePositiveIntEnv('TOUCHED_RATE_LIMIT_READ_MAX', 120),
    windowMs: parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WINDOW_MS', 60_000),
  });

  app.options('/mcp', c => c.body(null, 204, MCP_CORS_HEADERS));

  app.get('/mcp', mcpRateLimit, c => {
    const origin = publicOrigin(c);
    return c.json(buildMcpDiscoveryPayload(origin, { mode: 'personal-node' }), 200, {
      ...MCP_CORS_HEADERS,
      'Cache-Control': 'no-store',
    });
  });

  app.delete('/mcp', c => c.body(null, 204, MCP_CORS_HEADERS));

  app.post('/mcp', mcpRateLimit, async c => {
    const rawAuth = (c.req.header('Authorization') || '').trim();
    const bearer = /^Bearer\s+(\S+)$/i.exec(rawAuth)?.[1];
    if (auth.hasOwnerKey) {
      if (!bearer || !auth.matchesKey(bearer)) {
        return buildMcpUnauthorizedResponse('Valid Bearer OWNER_KEY required', 'touched.page');
      }
    } else if (rawAuth) {
      return buildMcpUnauthorizedResponse('OWNER_KEY is not configured on this node', 'touched.page');
    } else if (!auth.isOwner(c)) {
      return buildMcpUnauthorizedResponse('Owner authentication required', 'touched.page');
    }

    const origin = publicOrigin(c);
    const internalFetch: typeof fetch = async (input, init) =>
      input instanceof Request && init === undefined
        ? app.fetch(input)
        : app.fetch(new Request(input, init));

    return handleMcpHttpRequest({
      request: c.req.raw,
      clientConfig: {
        baseUrl: 'http://127.0.0.1',
        publicOrigin: origin,
        apiKey: bearer,
        fetchImpl: internalFetch,
      },
    });
  });

  return app;
}
