import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const OWNER_KEY = 'tp_live_personal_node_owner_0001';

async function postMcp(
  app: { request: (input: RequestInfo | URL, init?: RequestInit) => Response | Promise<Response> },
  body: unknown,
  token?: string,
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return app.request('http://127.0.0.1:4411/mcp', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

describe('Remote Streamable HTTP /mcp on @touched/personal-node', () => {
  it('supports discovery, OWNER_KEY Bearer auth, all read/write MCP tools, private drafts, SSRF block, and /settings MCP card', async () => {
    const node = await createPersonalNode({
      ownerKey: OWNER_KEY,
      handle: 'alice',
      displayName: 'Alice Node',
    });
    try {
      // Seed one work via quick-add
      const addRes = await node.app.request('http://127.0.0.1:4411/api/works/quick-add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OWNER_KEY}`,
        },
        body: JSON.stringify({
          title: 'Outer Wilds',
          mediaType: 'game',
          rating: 5,
          note: 'Best space mystery',
        }),
      });
      expect(addRes.status).toBe(200);
      const added = (await addRes.json()) as { work: { id: string } };
      const workId = added.work.id;

      // 1. GET /mcp capability discovery + OPTIONS CORS
      const getRes = await node.app.request('http://127.0.0.1:4411/mcp');
      expect(getRes.status).toBe(200);
      expect(getRes.headers.get('access-control-allow-origin')).toBe('*');
      const disc = (await getRes.json()) as { mode: string; endpoint: string; tools: unknown[] };
      expect(disc.mode).toBe('personal-node');
      expect(disc.endpoint).toBe('http://127.0.0.1:4411/mcp');
      expect(disc.tools.length).toBe(12);

      const optRes = await node.app.request('http://127.0.0.1:4411/mcp', { method: 'OPTIONS' });
      expect(optRes.status).toBe(204);

      // 2. Missing / wrong OWNER_KEY -> 401 + WWW-Authenticate
      const unauthRes = await postMcp(node.app, {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } },
      });
      expect(unauthRes.status).toBe(401);
      expect(unauthRes.headers.get('www-authenticate')).toContain('Bearer realm="touched.page"');

      const badKeyRes = await postMcp(
        node.app,
        { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
        'wrong-owner-key',
      );
      expect(badKeyRes.status).toBe(401);

      // 3. Valid OWNER_KEY -> initialize + tools/list + read/write tools
      const initRes = await postMcp(
        node.app,
        {
          jsonrpc: '2.0',
          id: 3,
          method: 'initialize',
          params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'vitest', version: '1.0' } },
        },
        OWNER_KEY,
      );
      expect(initRes.status).toBe(200);

      const searchRes = await postMcp(
        node.app,
        { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'search_works', arguments: { q: 'Outer Wilds' } } },
        OWNER_KEY,
      );
      const searchData = JSON.parse(
        ((await searchRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text,
      ) as { works: Array<{ workId: string }> };
      expect(searchData.works[0]?.workId).toBe(workId);

      const saveRes = await postMcp(
        node.app,
        {
          jsonrpc: '2.0',
          id: 5,
          method: 'tools/call',
          params: { name: 'save_work_review', arguments: { workId, rating: 5, summaryNote: 'Updated via Node MCP' } },
        },
        OWNER_KEY,
      );
      const saveData = JSON.parse(
        ((await saveRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text,
      ) as { saved: boolean };
      expect(saveData.saved).toBe(true);

      const topicRes = await postMcp(
        node.app,
        {
          jsonrpc: '2.0',
          id: 6,
          method: 'tools/call',
          params: {
            name: 'manage_topic',
            arguments: { title: 'Space Favorites', visibility: 'public', workId, topicScore: 5, contextNote: 'Top pick' },
          },
        },
        OWNER_KEY,
      );
      const topicData = JSON.parse(
        ((await topicRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text,
      ) as { saved: boolean; topicId: string };
      expect(topicData.saved).toBe(true);
      expect(topicData.topicId.length).toBeGreaterThan(0);

      const draftRes = await postMcp(
        node.app,
        {
          jsonrpc: '2.0',
          id: 7,
          method: 'tools/call',
          params: {
            name: 'draft_post',
            arguments: { title: 'Node Draft', contentMarkdown: '# Draft on node', workIds: [workId] },
          },
        },
        OWNER_KEY,
      );
      const draftData = JSON.parse(
        ((await draftRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text,
      ) as { created: boolean; postId: string; visibility: string };
      expect(draftData.created).toBe(true);
      expect(draftData.visibility).toBe('private');

      // Private draft is hidden from guests
      const guestArt = await node.app.request(`http://127.0.0.1:4411/api/articles/${draftData.postId}`);
      expect(guestArt.status).toBe(404);

      // SSRF blocked via read_public_node
      const ssrfRes = await postMcp(
        node.app,
        {
          jsonrpc: '2.0',
          id: 8,
          method: 'tools/call',
          params: { name: 'read_public_node', arguments: { url: 'https://127.0.0.1/touched.json' } },
        },
        OWNER_KEY,
      );
      const ssrfRpc = (await ssrfRes.json()) as { result: { isError?: boolean } };
      expect(ssrfRpc.result.isError).toBe(true);

      // /settings renders MCP Quick-Connect Card with node origin
      const settingsRes = await node.app.request('http://127.0.0.1:4411/settings', {
        headers: { Authorization: `Bearer ${OWNER_KEY}` },
      });
      expect(settingsRes.status).toBe(200);
      const html = await settingsRes.text();
      expect(html).toContain('data-settings-mcp-section');
      expect(html).toContain('http://127.0.0.1:4411/mcp');
    } finally {
      await node.close();
    }
  });

  it('keeps the mobile settings destinations and profile save wired on a real Personal Node', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', ownerKey: OWNER_KEY, handle: 'alice', displayName: 'Alice Node' });
    const origin = 'http://127.0.0.1:4411';
    const headers = { Authorization: `Bearer ${OWNER_KEY}` };
    try {
      for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko']) {
        const response = await node.app.request(`${origin}/settings?hl=${locale}`, { headers });
        expect(response.status).toBe(200);
        const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
        expect(html.match(/data-settings-mob-row="settings-[a-z]+"/g)).toHaveLength(4);
        for (const hook of ['data-settings-mcp-section', 'data-settings-cloud-bridge', 'data-settings-nsfw-group', 'data-settings-logout-section', 'data-settings-mob-status']) {
          expect(html).toContain(hook);
        }
        expect(html).not.toContain('action="/settings/api-keys"');
        expect(html).not.toContain('data-settings-personalization-toggle');
      }
      const saved = await node.app.request(`${origin}/settings/profile?hl=en`, {
        method: 'POST', headers: { ...headers, Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ displayName: 'Updated Node' }),
      });
      expect(saved.status).toBe(200);
      expect(await saved.text()).toContain('data-mobile-section="settings-profile"');
      const response = await node.app.request(`${origin}/settings`, { headers });
      expect(await response.text()).toContain('Updated Node');
    } finally {
      await node.close();
    }
  });
});
