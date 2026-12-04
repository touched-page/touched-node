import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const ORIGIN = 'http://127.0.0.1:4411';
const OWNER_KEY = 'tp_live_wave13_create_work_test_key';

describe('Wave 13 — Personal Node Full Create Work Persistence', () => {
  it('persists subtype, backdropUrl, statusText, rating, note, visibility, tags, existing topic & new topic entries via POST /works/create', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', handle: 'owner', displayName: 'Owner', ownerKey: OWNER_KEY });
    try {
      const unlockRes = await node.app.request(`${ORIGIN}/unlock`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: ORIGIN },
        body: JSON.stringify({ ownerKey: OWNER_KEY }),
      });
      expect(unlockRes.status).toBeLessThan(400);
      const cookie = unlockRes.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');

      const topicRes = await node.repo.saveTopic('owner', undefined, {
        body: { title: '经典科幻', description: '科幻清单' },
        isJson: true,
      });
      expect(topicRes.kind).toBe('saved_topic');
      const existingTopicId = topicRes.kind === 'saved_topic' ? topicRes.topic.id : '';

      const res = await node.app.request(`${ORIGIN}/works/create`, {
        method: 'POST',
        headers: {
          cookie,
          origin: ORIGIN,
          'content-type': 'application/json',
          accept: 'application/json',
          'x-requested-with': 'fetch',
        },
        body: JSON.stringify({
          title: '海伯利安',
          mediaType: 'book',
          subtype: 'novel',
          creatorText: 'Dan Simmons',
          releaseYear: 1989,
          coverUrl: 'https://cdn.example/hyperion-cover.jpg',
          backdropUrl: 'https://cdn.example/hyperion-backdrop.jpg',
          originalTitle: 'Hyperion',
          rating: '5',
          statusText: '二刷中',
          visibility: 'private',
          note: '七个朝圣者的故事结构太迷人了。',
          tags: ['太空歌剧', '科幻经典'],
          topicIds: [existingTopicId, 'new:长篇科幻'],
          topicEntries: [
            { key: existingTopicId, score: 5, note: '太空歌剧代表作' },
            { key: 'new:长篇科幻', score: 4, note: '多线叙事结构' },
          ],
        }),
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as { ok: boolean; work: { id: string; subtype: string; backdropUrl?: string } };
      expect(data.ok).toBe(true);
      expect(data.work.subtype).toBe('novel');
      expect(data.work.backdropUrl).toBe('https://cdn.example/hyperion-backdrop.jpg');

      const space = await node.repo.getSpacePageData('owner', 'owner');
      expect(space).not.toBeNull();
      const persistedWork = space!.works[data.work.id];
      expect(persistedWork.category).toBe('book');
      expect(persistedWork.subtype).toBe('novel');
      expect(persistedWork.backdropUrl).toBe('https://cdn.example/hyperion-backdrop.jpg');
      expect(persistedWork.creatorText).toBe('Dan Simmons');
      expect(persistedWork.releaseYear).toBe(1989);

      const persistedState = space!.study.states.find((s) => s.workId === data.work.id)!;
      expect(persistedState.rating).toBe(5);
      expect(persistedState.statusText).toBe('二刷中');
      expect(persistedState.visibility).toBe('private');
      expect(persistedState.summaryNote).toBe('七个朝圣者的故事结构太迷人了。');
      expect(persistedState.tags).toEqual(['太空歌剧', '科幻经典']);

      const existingTopic = space!.study.topics.find((tp) => tp.id === existingTopicId)!;
      expect(existingTopic.items.find((i) => i.workId === data.work.id)).toMatchObject({
        topicScore: 5,
        contextNote: '太空歌剧代表作',
      });
      const newTopic = space!.study.topics.find((tp) => tp.title === '长篇科幻')!;
      expect(newTopic).toBeTruthy();
      expect(newTopic.items.find((i) => i.workId === data.work.id)).toMatchObject({
        topicScore: 4,
        contextNote: '多线叙事结构',
      });
    } finally {
      await node.close();
    }
  });
});
