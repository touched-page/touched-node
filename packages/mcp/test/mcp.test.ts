import { describe, expect, it } from 'vitest';
import {
  fetchPublicNodeJson,
  handleMcpHttpRequest,
  isDisallowedHostOrIp,
  normalizePublicNodeUrl,
  TOUCHED_MCP_TOOLS,
} from '../src/index.js';

function mcpReq(body: unknown): Request {
  return new Request('https://touched.page/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify(body),
  });
}

describe('@touched/mcp SSRF protection (read_public_node)', () => {
  it('blocks private, loopback, link-local, metadata, and non-https targets', async () => {
    expect(isDisallowedHostOrIp('localhost')).toBe(true);
    expect(isDisallowedHostOrIp('foo.localhost')).toBe(true);
    expect(isDisallowedHostOrIp('127.0.0.1')).toBe(true);
    expect(isDisallowedHostOrIp('10.0.0.8')).toBe(true);
    expect(isDisallowedHostOrIp('172.16.5.4')).toBe(true);
    expect(isDisallowedHostOrIp('192.168.1.10')).toBe(true);
    expect(isDisallowedHostOrIp('169.254.169.254')).toBe(true);
    expect(isDisallowedHostOrIp('::1')).toBe(true);
    expect(isDisallowedHostOrIp('::ffff:127.0.0.1')).toBe(true);
    expect(isDisallowedHostOrIp('fc00::1')).toBe(true);
    expect(isDisallowedHostOrIp('fe80::1')).toBe(true);
    expect(isDisallowedHostOrIp('93.184.216.34')).toBe(false);

    await expect(fetchPublicNodeJson('http://touched.page/@lin/touched.json')).rejects.toThrow(/https/i);
    await expect(fetchPublicNodeJson('https://127.0.0.1/touched.json')).rejects.toThrow(/not allowed/i);
    await expect(fetchPublicNodeJson('https://169.254.169.254/latest/meta-data')).rejects.toThrow(/not allowed/i);
    await expect(fetchPublicNodeJson('https://user:pass@example.com/touched.json')).rejects.toThrow(/credentials/i);
    await expect(fetchPublicNodeJson('https://[::1]/touched.json')).rejects.toThrow(/not allowed/i);
  });

  it('blocks DNS resolution to private IPs and oversized > 512 KB responses', async () => {
    await expect(
      fetchPublicNodeJson('https://rebind.example.com/touched.json', {
        dnsLookup: async () => [{ address: '10.20.30.40' }],
      }),
    ).rejects.toThrow(/non-public IP/i);

    await expect(
      fetchPublicNodeJson('https://big.example.com/touched.json', {
        dnsLookup: async () => [{ address: '93.184.216.34' }],
        fetchImpl: async () =>
          new Response(JSON.stringify({ version: 'touched.page/v1', pad: 'x'.repeat(600 * 1024) }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      }),
    ).rejects.toThrow(/maximum allowed size/i);
  });

  it('normalizes profile URLs and reads valid public touched.json payloads', async () => {
    expect(normalizePublicNodeUrl('https://touched.page/@lin').href).toBe('https://touched.page/@lin/touched.json');
    const result = await fetchPublicNodeJson('https://example.org/@alice', {
      dnsLookup: async () => [{ address: '93.184.216.34' }],
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            version: 'touched.page/v1',
            profile: { handle: 'alice', displayName: 'Alice' },
            reviews: [
              {
                rating: 5,
                note: 'Masterpiece',
                contentWarning: 'nsfw',
                work: { publicId: 'w1', title: 'Hidden Gem', category: 'game', coverUrl: 'https://img.example/nsfw.jpg' },
              },
            ],
            posts: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    });
    expect(result.finalUrl).toBe('https://example.org/@alice/touched.json');
    expect(result.payload.version).toBe('touched.page/v1');
  });
});

describe('@touched/mcp Streamable HTTP JSON-RPC handler', () => {
  const capturedCalls: Array<{ url: string; method: string; body?: Record<string, unknown> }> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const req = input instanceof Request && init === undefined ? input : new Request(input, init);
    const url = new URL(req.url);
    const rawBody = req.method === 'POST' || req.method === 'PATCH' ? await req.text() : '';
    const parsedBody = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : undefined;
    capturedCalls.push({ url: `${url.pathname}${url.search}`, method: req.method, body: parsedBody });

    if (url.pathname === '/api/me/space') {
      return new Response(
        JSON.stringify({
          user: {
            handle: 'lin',
            displayName: 'Lin',
            bio: 'Cross-medium reader',
            email: 'secret@example.com',
            oauthAccounts: [{ provider: 'github', token: 'secret' }],
            mutes: [{ targetHandle: 'muted_user' }],
            tierLabels: { '5': '夯', '4': '顶级' },
          },
          works: [
            { id: 'u1', slug: 'disco123', workTitle: 'Disco Elysium', category: 'game', systemList: '5', rating: 5, note: 'Unmatched dialogue', tags: ['rpg'], visibility: 'public', updatedAt: '2026-12-01T00:00:00Z' },
            { id: 'u2', slug: 'privwork', workTitle: 'Private Diary Work', category: 'book', systemList: '5', rating: 5, note: 'Keep secret', visibility: 'private', updatedAt: '2026-12-01T00:00:00Z' },
            { id: 'u3', slug: 'archwork', workTitle: 'Archived Title', category: 'screen', systemList: 'archive', note: 'Old', visibility: 'public', updatedAt: '2026-12-01T00:00:00Z' },
          ],
          topics: [
            { id: 't1', slug: 'top-rpg', title: 'Narrative RPGs', visibility: 'public', items: [{ workId: 'u1', topicScore: 5 }] },
            { id: 't2', slug: 'priv-tp', title: 'Secret List', visibility: 'private', items: [] },
          ],
          articles: [
            { id: 'a1', slug: 'post-pub', title: 'On Disco', summary: 'Essay', contentMarkdown: '# On Disco', visibility: 'public', workIds: ['u1'], publishedAt: '2026-12-01T00:00:00Z' },
            { id: 'a2', slug: 'post-drf', title: 'Private Draft', summary: 'WIP', contentMarkdown: '# Secret Draft', visibility: 'private', workIds: [], publishedAt: '2026-12-01T00:00:00Z' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (url.pathname === '/api/articles' && req.method === 'POST') {
      return new Response(
        JSON.stringify({
          article: {
            id: 'a-new',
            slug: 'draft123',
            title: parsedBody?.title,
            visibility: parsedBody?.visibility,
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify({ error: 'not_found' }), { status: 404 });
  };

  it('completes initialize -> tools/list and enforces privacy + private draft invariants', async () => {
    const clientConfig = {
      baseUrl: 'https://touched.page',
      apiKey: 'tp_live_example_test_key_00000001',
      fetchImpl: mockFetch,
    };

    const initRes = await handleMcpHttpRequest({
      request: mcpReq({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'vitest', version: '1.0' } },
      }),
      clientConfig,
    });
    expect(initRes.status).toBe(200);
    const initJson = (await initRes.json()) as { result: { serverInfo: { name: string } } };
    expect(initJson.result.serverInfo.name).toBe('touched-page');

    const listRes = await handleMcpHttpRequest({
      request: mcpReq({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
      clientConfig,
    });
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { result: { tools: Array<{ name: string }> } };
    const names = listJson.result.tools.map(t => t.name);
    expect(names).toEqual(TOUCHED_MCP_TOOLS.map(t => t.name));

    const tasteRes = await handleMcpHttpRequest({
      request: mcpReq({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'get_taste_profile', arguments: {} },
      }),
      clientConfig,
    });
    const tastePayload = (await tasteRes.json()) as { result: { content: Array<{ text: string }> } };
    const tasteText = tastePayload.result.content[0].text;
    expect(tasteText).toContain('Disco Elysium');
    expect(tasteText).not.toContain('Private Diary Work');
    expect(tasteText).not.toContain('Archived Title');
    expect(tasteText).not.toContain('Secret List');
    expect(tasteText).not.toContain('secret@example.com');
    expect(tasteText).not.toContain('muted_user');

    const libRes = await handleMcpHttpRequest({
      request: mcpReq({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'list_my_library', arguments: {} },
      }),
      clientConfig,
    });
    const libData = JSON.parse(
      ((await libRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text,
    ) as { items: Array<{ workId: string }> };
    expect(libData.items.map(i => i.workId)).toEqual(['disco123']);

    capturedCalls.length = 0;
    const draftRes = await handleMcpHttpRequest({
      request: mcpReq({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'draft_post',
          arguments: { title: 'My Draft Essay', contentMarkdown: '# Hello\n\nBody text' },
        },
      }),
      clientConfig,
    });
    const draftData = JSON.parse(
      ((await draftRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text,
    ) as { visibility: string; postId: string };
    expect(draftData.visibility).toBe('private');
    expect(draftData.postId).toBe('draft123');
    const postCall = capturedCalls.find(c => c.url === '/api/articles' && c.method === 'POST');
    expect(postCall?.body?.visibility).toBe('private');
  });

  it('summarizes strict touched.page/v1 public node payloads via read_public_node', async () => {
    const publicNodeRes = await handleMcpHttpRequest({
      request: mcpReq({
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: { name: 'read_public_node', arguments: { url: 'https://example.org/@alice' } },
      }),
      clientConfig: {
        baseUrl: 'https://touched.page',
        dnsLookup: async () => [{ address: '93.184.216.34' }],
        publicFetchImpl: async () =>
          new Response(
            JSON.stringify({
              protocol: 'touched.page/v1',
              generatedAt: '2026-12-04T00:00:00.000Z',
              profile: {
                handle: 'alice',
                displayName: 'Alice',
                bio: 'Reader',
                avatarUrl: null,
                spaceUrl: 'https://example.org/@alice',
                rssUrl: 'https://example.org/@alice/rss.xml',
                touchedJsonUrl: 'https://example.org/@alice/touched.json',
                tierLabels: { '5': 'S', '4': 'A', '3': 'B', '2': 'C', '1': 'D' },
              },
              reviews: [
                {
                  id: 'r1',
                  rating: 5,
                  tierLabel: 'S',
                  statusText: 'Done',
                  note: 'Essential RPG',
                  updatedAt: '2026-12-04T00:00:00.000Z',
                  work: {
                    publicId: 'w1',
                    title: 'Disco Elysium',
                    titlesI18n: {},
                    category: 'game',
                    subtype: 'rpg',
                    creator: 'ZA/UM',
                    releaseYear: 2019,
                    coverUrl: null,
                    workUrl: 'https://example.org/works/w1',
                    sources: [],
                  },
                },
              ],
              posts: [
                {
                  id: 'p1',
                  slug: 'disco-notes',
                  title: 'Disco Notes',
                  summary: 'Short summary',
                  url: 'https://example.org/articles/disco-notes',
                  publishedAt: '2026-12-04T00:00:00.000Z',
                  updatedAt: '2026-12-04T00:00:00.000Z',
                  workPublicIds: ['w1'],
                  workSources: [],
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
      },
    });
    expect(publicNodeRes.status).toBe(200);
    const data = JSON.parse(
      ((await publicNodeRes.json()) as { result: { content: Array<{ text: string }> } }).result.content[0].text,
    ) as {
      protocolVersion: string;
      profile: { handle: string };
      reviews: Array<{ workId: string; title: string }>;
      posts: Array<{ slug: string }>;
    };
    expect(data.protocolVersion).toBe('touched.page/v1');
    expect(data.profile.handle).toBe('alice');
    expect(data.reviews[0]).toMatchObject({ workId: 'w1', title: 'Disco Elysium' });
    expect(data.posts[0]).toMatchObject({ slug: 'disco-notes' });
  });
});
