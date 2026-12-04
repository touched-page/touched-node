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
    if (proposalId && (vote === 'yes' || vote === 'no')) return { kind, proposalId, vote };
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

export function registerWorkEditMergeRoutes(ctx: WebAppContext) {
  const { app, currentHandle, repo, rejectUnauthenticated, publicOrigin } = ctx;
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
      return result.ok ? c.json(result) : c.json({ error: result.error }, result.status);
    });
  }
}
