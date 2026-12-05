import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { Window } from 'happy-dom';
import { createPersonalNode } from '../src/index.js';

const OWNER_KEY = 'tp_live_personal_node_owner_0001';
const CLOUD_KEY = 'tp_live_1234567890abcdef12345678';

async function startLoopback(fetchHandler: (req: Request) => Response | Promise<Response>) {
  const server = serve({ fetch: fetchHandler, port: 0, hostname: '127.0.0.1' });
  await new Promise<void>((resolveReady, rejectReady) => {
    server.once('listening', () => resolveReady());
    server.once('error', rejectReady);
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((res, rej) => server.close(err => (err ? rej(err) : res()))),
  };
}

describe('Personal Node ⇄ Personal Node Peer-to-Peer Direct Pull', () => {
  it('publishes nodeUrl in 1 click, syncs followed peer nodeUrls into node_config, and preserves peer pull on offline /discover after disconnect', async () => {
    const pushedProfiles: Array<{ nodeUrl?: string; nodeUrlPublic?: boolean }> = [];
    const peerAliceUrl = 'http://127.0.0.1:4411/touched.json';

    const mockCloud = new Hono();
    mockCloud.get('/api/me/sync/pull', c =>
      c.json({
        format: 'touched.page/backup/v1',
        syncedAt: '2026-12-01T10:00:00.000Z',
        since: null,
        profile: { handle: 'bob_cloud', displayName: 'Bob', updatedAt: '2026-12-01T09:00:00.000Z' },
        works: [],
        states: [],
        topics: [],
        tags: [],
        articles: [],
      }),
    );
    mockCloud.post('/api/me/sync/push', async c => {
      const body = await c.req.json();
      if (body.profile) pushedProfiles.push(body.profile);
      return c.json({
        ok: true,
        syncedAt: '2026-12-01T10:01:00.000Z',
        summary: { works: 0, states: 0, skippedStates: 0, topics: 0, articles: 0, skippedArticles: 0, profileUpdated: true },
        workPublicIds: {},
      });
    });
    mockCloud.get('/api/me/following.json', c =>
      c.json({
        protocol: 'touched.page/following/v1',
        generatedAt: '2026-12-01T10:01:00.000Z',
        ownerHandle: 'bob_cloud',
        following: [
          {
            handle: 'alice',
            displayName: 'Alice Peer',
            spaceUrl: 'https://touched.page/@alice',
            touchedJsonUrl: 'https://touched.page/@alice/touched.json',
            nodeUrl: peerAliceUrl,
            rssUrl: 'https://touched.page/@alice/rss.xml',
            followedAt: '2026-12-01T08:00:00.000Z',
          },
          {
            handle: 'private_user',
            displayName: 'Private User',
            spaceUrl: 'https://touched.page/@private_user',
            touchedJsonUrl: 'https://touched.page/@private_user/touched.json',
            rssUrl: 'https://touched.page/@private_user/rss.xml',
            followedAt: '2026-12-01T08:00:00.000Z',
          },
        ],
      }),
    );

    const cloudSrv = await startLoopback(mockCloud.fetch);
    const nodeB = await createPersonalNode({
      dataDir: ':memory:',
      ownerKey: OWNER_KEY,
      handle: 'bob',
      displayName: 'Bob Local',
    });

    try {
      // Confirm strictly 13 single-owner tables in Personal Node schema (0 multi-user tables).
      const tblRes = await nodeB.db.query<{ tablename: string }>(
        `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`,
      );
      expect(tblRes.rows.map(r => r.tablename)).toEqual([
        'article_works',
        'articles',
        'node_config',
        'owner_catalog_keys',
        'source_refs',
        'topic_items',
        'topics',
        'work_merge_pairs',
        'work_merge_redirects',
        'work_revisions',
        'work_source_merge_blocks',
        'work_states',
        'works',
      ]);

      const authHeaders = {
        Authorization: `Bearer ${OWNER_KEY}`,
        'content-type': 'application/json',
        accept: 'application/json',
      };

      // Connect Node B to mock Cloud.
      const connectRes = await nodeB.app.request('http://127.0.0.1:4412/api/cloud/connect', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ cloudApiUrl: cloudSrv.baseUrl, cloudApiKey: CLOUD_KEY }),
      });
      expect(connectRes.status).toBe(200);

      // 1-click opt-in publish of Node B's own direct nodeUrl to Cloud!
      const pubRes = await nodeB.app.request('http://127.0.0.1:4412/api/cloud/node-url', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ nodeUrl: 'http://127.0.0.1:4412/', nodeUrlPublic: true }),
      });
      expect(pubRes.status).toBe(200);
      const pubData = await pubRes.json();
      expect(pubData.publishedToCloud).toBe(true);
      expect(pubData.status.nodeUrl).toBe('http://127.0.0.1:4412/touched.json');
      expect(pubData.status.nodeUrlPublic).toBe(true);
      expect(pushedProfiles.at(-1)?.nodeUrl).toBe('http://127.0.0.1:4412/touched.json');
      expect(pushedProfiles.at(-1)?.nodeUrlPublic).toBe(true);

      // Sync pulls followed peer direct nodes into node_config.followed_nodes_json.
      const syncRes = await nodeB.app.request('http://127.0.0.1:4412/api/cloud/sync', {
        method: 'POST',
        headers: authHeaders,
      });
      expect(syncRes.status).toBe(200);
      const syncData = await syncRes.json();
      expect(syncData.followedNodesCount).toBe(1);

      // Disconnect Node B from Cloud completely (offline P2P mode!).
      const discRes = await nodeB.app.request('http://127.0.0.1:4412/api/cloud/disconnect', {
        method: 'POST',
        headers: authHeaders,
      });
      expect(discRes.status).toBe(200);

      // Even disconnected/offline from Cloud, Node B /discover embeds Alice's direct nodeUrl for P2P CORS pull!
      const offlineDiscoverRes = await nodeB.app.request('http://127.0.0.1:4412/discover');
      expect(offlineDiscoverRes.status).toBe(200);
      const offlineHtml = await offlineDiscoverRes.text();
      const win = new Window();
      win.document.write(offlineHtml);
      try {
        const script = win.document.getElementById('tp-followed-nodes-data');
        expect(script).not.toBeNull();
        expect(JSON.parse(script!.textContent || '[]')).toEqual([
          {
            handle: 'alice',
            displayName: 'Alice Peer',
            nodeUrl: peerAliceUrl,
            host: '127.0.0.1:4411',
          },
        ]);
      } finally {
        win.happyDOM.close();
      }
    } finally {
      await nodeB.close();
      await cloudSrv.close();
    }
  });
});
