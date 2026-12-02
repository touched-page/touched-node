import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const ORIGIN = 'http://127.0.0.1:4411';
const OWNER_KEY = 'tp_live_topic_share_test_key_2026';

async function unlockAndRequest(app: { request: (input: string, init?: RequestInit) => Promise<Response> }) {
  const unlockRes = await app.request(`${ORIGIN}/unlock`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN },
    body: JSON.stringify({ ownerKey: OWNER_KEY }),
  });
  expect(unlockRes.status).toBeLessThan(400);
  const cookie = unlockRes.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
  return (path: string, body?: unknown) =>
    app.request(`${ORIGIN}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        cookie,
        origin: ORIGIN,
        ...(body === undefined ? {} : { 'content-type': 'application/json', accept: 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
}

describe('Personal Node — Shareable Topic Page (/t/:topicId) & 3-state visibility', () => {
  it('supports public, unlisted (noindex), and private (404 for guests) topics and filters private works on /t/:topicId', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', handle: 'lin', displayName: 'Lin Solo', ownerKey: OWNER_KEY });
    try {
      const ownerReq = await unlockAndRequest(node.app);

      const safeRes = await ownerReq('/works/create', {
        title: '星际牛仔', mediaType: 'anime', sourceUrl: 'https://bgm.tv/subject/253',
        coverUrl: 'https://cdn.example.com/cowboy.jpg', rating: 5, note: '公开评语', visibility: 'public',
      });
      const safeId = ((await safeRes.json()) as { work: { id: string } }).work.id;

      const privRes = await ownerReq('/works/create', {
        title: 'NODE_SECRET_WORK', mediaType: 'book', rating: 4, note: '私密备注',
      });
      const privId = ((await privRes.json()) as { work: { id: string } }).work.id;
      const markPriv = await ownerReq(`/@lin/works/${privId}/edit`, {
        activeTab: 'general', rating: '4', placement: 'library', visibility: 'private', note: '私密备注',
      });
      expect(markPriv.status).toBe(200);

      const pubTopic = ((await (await ownerReq('/@lin/topics', {
        title: '单节点公开清单', description: '公开分享测试', visibility: 'public',
        workIds: [safeId, privId], [`topicScore_${safeId}`]: '5', [`topicNote_${safeId}`]: '宇宙爵士', [`topicScore_${privId}`]: '4',
      })).json()) as { topic: { id: string; visibility: string } }).topic;
      expect(pubTopic.visibility).toBe('public');

      const unlTopic = ((await (await ownerReq('/@lin/topics', {
        title: '单节点仅链接清单', description: '发给好友', visibility: 'unlisted',
        workIds: [safeId], [`topicScore_${safeId}`]: '5',
      })).json()) as { topic: { id: string; visibility: string } }).topic;
      expect(unlTopic.visibility).toBe('unlisted');

      const prvTopic = ((await (await ownerReq('/@lin/topics', {
        title: '单节点私密清单', description: '仅站长可见', visibility: 'private',
        workIds: [safeId], [`topicScore_${safeId}`]: '5',
      })).json()) as { topic: { id: string; visibility: string } }).topic;
      expect(prvTopic.visibility).toBe('private');

      // Guest: public topic accessible without private work; alias redirects preserving ?view=tier
      const guestPub = await node.app.request(`${ORIGIN}/t/${pubTopic.id}`);
      expect(guestPub.status).toBe(200);
      const guestPubHtml = await guestPub.text();
      expect(guestPubHtml).toContain('单节点公开清单');
      expect(guestPubHtml).toContain('宇宙爵士');
      expect(guestPubHtml).not.toContain('NODE_SECRET_WORK');

      const aliasRes = await node.app.request(`${ORIGIN}/@lin/topics/${pubTopic.id}?view=tier`);
      expect(aliasRes.status).toBe(302);
      expect(aliasRes.headers.get('location')).toBe(`/t/${pubTopic.id}?view=tier`);

      // Guest: unlisted hidden from home/library, accessible via /t/:id with noindex
      const homeHtml = await (await node.app.request(`${ORIGIN}/`)).text();
      expect(homeHtml).toContain(`/t/${pubTopic.id}`);
      expect(homeHtml).not.toContain('单节点仅链接清单');
      expect(homeHtml).not.toContain('单节点私密清单');

      const unlRes = await node.app.request(`${ORIGIN}/t/${unlTopic.id}`);
      expect(unlRes.status).toBe(200);
      expect(await unlRes.text()).toContain('<meta name="robots" content="noindex,nofollow" />');

      // Guest: private 404; Owner: 200 + private work notice
      expect((await node.app.request(`${ORIGIN}/t/${prvTopic.id}`)).status).toBe(404);
      expect((await ownerReq(`/t/${prvTopic.id}`)).status).toBe(200);
      const ownerPubHtml = await (await ownerReq(`/t/${pubTopic.id}`)).text();
      expect(ownerPubHtml).toContain('NODE_SECRET_WORK');
      expect(ownerPubHtml).toContain('data-topic-private-notice');
    } finally {
      await node.close();
    }
  }, 30_000);
});
