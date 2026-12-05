import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import type { WebAppContext } from '../src/context.js';
import { registerWorkEditMergeRoutes } from '../src/routes/work-edit-merge.routes.js';

function setup(viewer: string | null = 'owner') {
  const app = new Hono();
  const mutateWorkMerge = vi.fn(async () => ({ ok: true, revisionId: 'revision', mergedWorkId: 'other' }));
  registerWorkEditMergeRoutes({
    app,
    currentHandle: () => viewer,
    publicOrigin: () => 'https://touched.page',
    rejectUnauthenticated: () => new Response(null, { status: 401 }),
    repo: { mutateWorkMerge },
  } as unknown as WebAppContext);
  function post(suffix: string, body: unknown, headers?: Record<string, string>) {
    return app.request(`https://touched.page/@owner/works/current/${suffix}`, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Origin: 'https://touched.page', ...headers },
    });
  }
  return { post, mutateWorkMerge };
}

describe('owner Work Editor merge routes', () => {
  it('dispatches the five public operations to the owner repository', async () => {
    const { post, mutateWorkMerge } = setup();
    expect((await post('merge', { otherWorkId: 'other', primaryWorkId: 'current', reviewChoice: 'concat' })).status).toBe(200);
    expect((await post('merge-dismiss', { otherWorkId: 'other' })).status).toBe(200);
    expect((await post('merge-undo', { revisionId: 'revision' })).status).toBe(200);
    expect((await post('source-split', { sourceRefId: 'ref' })).status).toBe(200);
    expect((await post('consensus-vote', { proposalId: 'prop-1', vote: 'yes' })).status).toBe(200);
    expect((await post('consensus-vote', { proposalId: 'prop-1', vote: 'withdraw' })).status).toBe(200);
    expect((await post('consensus-vote', { proposalId: 'prop-1', vote: 'invalid' })).status).toBe(400);
    expect(mutateWorkMerge.mock.calls).toEqual([
      ['owner', 'current', { kind: 'merge', otherWorkId: 'other', primaryWorkId: 'current', reviewChoice: 'concat' }],
      ['owner', 'current', { kind: 'dismiss', otherWorkId: 'other' }],
      ['owner', 'current', { kind: 'undo', revisionId: 'revision' }],
      ['owner', 'current', { kind: 'split', sourceRefId: 'ref' }],
      ['owner', 'current', { kind: 'consensus_vote', proposalId: 'prop-1', vote: 'yes' }],
      ['owner', 'current', { kind: 'consensus_vote', proposalId: 'prop-1', vote: 'withdraw' }],
    ]);
  });

  it('rejects replays from other origins, mismatched handles, guests, and invalid payloads before writing', async () => {
    const { post, mutateWorkMerge } = setup();
    const body = { revisionId: 'revision' };
    expect((await post('merge-undo', body, { Origin: 'https://catalog.touched.page' })).status).toBe(403);
    expect((await post('merge-undo', body, { 'Content-Type': 'text/plain' })).status).toBe(400);
    expect((await post('merge-undo', { revisionId: '../revision' })).status).toBe(400);
    expect((await setup('peer').post('merge-undo', body)).status).toBe(403);
    expect((await setup(null).post('merge-undo', body)).status).toBe(401);
    expect(mutateWorkMerge).not.toHaveBeenCalled();
  });
});
