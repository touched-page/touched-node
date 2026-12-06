import type { WebAppContext } from '../context.js';
import type { WorkMergeAction } from '../data/work-merge.js';
import { t } from '../i18n.js';

const actions = {
  merge: 'merge',
  'merge-dismiss': 'dismiss',
  'merge-undo': 'undo',
  'source-split': 'split',
  'consensus-vote': 'consensus_vote',
} as const;

function id(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 128 && /^[A-Za-z0-9_-]+$/.test(value) ? value : undefined;
}

export function parseWorkMergeAction(kind: WorkMergeAction['kind'], input: unknown): WorkMergeAction | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return;
  const body = input as Record<string, unknown>;
  if (kind === 'split') {
    const sourceRefId = id(body.sourceRefId);
    if (sourceRefId) return { kind, sourceRefId };
  } else if (kind === 'undo') {
    const revisionId = id(body.revisionId);
    if (revisionId) return { kind, revisionId };
  } else if (kind === 'consensus_vote') {
    const proposalId = id(body.proposalId);
    const vote = body.vote;
    if (proposalId && (vote === 'yes' || vote === 'no' || vote === 'withdraw')) return { kind, proposalId, vote };
  } else {
    const otherWorkId = id(body.otherWorkId);
    if (!otherWorkId) return;
    if (kind === 'dismiss') return { kind, otherWorkId };
    const primaryWorkId = id(body.primaryWorkId);
    if (!primaryWorkId) return;
    const reviewChoice = body.reviewChoice;
    if (reviewChoice !== undefined && reviewChoice !== 'primary' && reviewChoice !== 'secondary' && reviewChoice !== 'concat') return;
    return { kind, otherWorkId, primaryWorkId, reviewChoice };
  }
}

const REFRESH_FWD_HEADERS = [
  'cookie',
  'authorization',
  'x-user-id',
  'x-forwarded-for',
  'cf-connecting-ip',
  'content-type',
  'accept',
] as const;

function extractHandleParam(raw?: string): string {
  return raw && raw.startsWith('@') ? raw.slice(1) : (raw ?? '');
}

export function registerWorkEditMergeRoutes(ctx: WebAppContext) {
  const { app, currentHandle, repo, rejectUnauthenticated, publicOrigin } = ctx;

  const handleRefreshSource = async (c: any) => {
    c.header('Cache-Control', 'private, no-store');
    const handle = extractHandleParam(c.req.param('handle'));
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (!handle || handle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
    const origin = c.req.header('Origin');
    if ((origin && origin !== publicOrigin(c)) || c.req.header('Sec-Fetch-Site') === 'cross-site') {
      return c.json({ error: 'invalid_origin' }, 403);
    }
    if (c.req.header('Content-Type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
      return c.json({ ok: false, error: 'invalid_refresh_source_request' }, 400);
    }
    const workId = id(c.req.param('workId'));
    if (!workId) return c.json({ ok: false, error: 'invalid_refresh_source_request' }, 400);
    const rawBody = await c.req.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      return c.json({ ok: false, error: 'invalid_refresh_source_request' }, 400);
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return c.json({ ok: false, error: 'invalid_refresh_source_request' }, 400);
    }
    if (ctx.options?.apiFetch) {
      const headers = new Headers();
      for (const key of REFRESH_FWD_HEADERS) {
        const val = c.req.header(key);
        if (val) headers.set(key, val);
      }
      if (!headers.has('content-type')) headers.set('content-type', 'application/json');
      if (!headers.has('accept')) headers.set('accept', 'application/json');
      const upstreamRes = await ctx.options.apiFetch(
        new Request(`http://127.0.0.1/api/works/${encodeURIComponent(workId)}/refresh-source`, {
          method: 'POST',
          headers,
          body: rawBody,
        }),
      );
      const text = await upstreamRes.text();
      return new Response(text, {
        status: upstreamRes.status,
        headers: {
          'content-type': upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8',
          'cache-control': 'private, no-store',
        },
      });
    }
    if (repo.refreshWorkSource) {
      const result = await repo.refreshWorkSource(handle, workId, parsed as Record<string, unknown>);
      return result.ok
        ? c.json(result, 200)
        : c.json({ ok: false, error: result.error }, result.status);
    }
    return c.json({ ok: false, error: 'refresh_source_unavailable' }, 501);
  };
  app.post('/@:handle/works/:workId/refresh-source', handleRefreshSource);
  app.post('/:handle{@[^/]+}/works/:workId/refresh-source', handleRefreshSource);

  if (!repo.mutateWorkMerge) return;
  for (const [suffix, kind] of Object.entries(actions)) {
    const route = `/:handle{@[^/]+}/works/:workId/${suffix}`;
    app.post(route, async c => {
      const rawHandle = c.req.param('handle') ?? '';
      const handle = rawHandle.startsWith('@') ? rawHandle.slice(1) : rawHandle;
      const viewer = currentHandle();
      if (!viewer) return rejectUnauthenticated(c);
      if (handle !== viewer) return c.json({ error: t('ownStudyOnly') }, 403);
      const origin = c.req.header('Origin');
      if ((origin && origin !== publicOrigin(c)) || c.req.header('Sec-Fetch-Site') === 'cross-site') {
        return c.json({ error: 'invalid_origin' }, 403);
      }
      if (c.req.header('Content-Type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
        return c.json({ error: 'invalid_work_merge_request' }, 400);
      }
      const workId = id(c.req.param('workId'));
      let raw: unknown;
      try {
        raw = await c.req.json();
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        return c.json({ error: 'invalid_work_merge_request' }, 400);
      }
      const action = parseWorkMergeAction(kind, raw);
      if (!action || !workId) return c.json({ error: 'invalid_work_merge_request' }, 400);
      const result = await repo.mutateWorkMerge!(handle, workId, action);
      return result.ok
        ? c.json(result)
        : c.json({ error: result.error, ...(result.message ? { message: result.message } : {}) }, result.status);
    });
  }
}
