import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const ORIGIN = 'http://127.0.0.1:4411';
const OWNER_KEY = 'tp_live_curation_aliases_pn_2026';

async function unlockClient(app: { request: (input: string, init?: RequestInit) => Promise<Response> }) {
  const res = await app.request(`${ORIGIN}/unlock`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN },
    body: JSON.stringify({ ownerKey: OWNER_KEY }),
  });
  expect(res.status).toBe(303);
  const cookie = res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
  return {
    postJson: (path: string, body: unknown) =>
      app.request(`${ORIGIN}${path}`, {
        method: 'POST',
        headers: { cookie, origin: ORIGIN, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      }),
    postForm: (path: string, body: Record<string, string>) =>
      app.request(`${ORIGIN}${path}`, {
        method: 'POST',
        headers: { cookie, origin: ORIGIN, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(body).toString(),
      }),
  };
}

describe('Personal Node — Direction B (#tag vs 主题 decoupling) & Explicit-Locale Aliases', () => {
  it('round-trips personal overlays without changing the canonical work', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', handle: 'lin', ownerKey: OWNER_KEY });
    try {
      const client = await unlockClient(node.app);
      const capture = await node.app.request(`${ORIGIN}/api/works/capture`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${OWNER_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ namespace: 'bangumi', externalId: '326', title: 'Canonical title', category: 'screen' }),
      });
      expect(capture.status).toBe(200);
      const { work } = await capture.json();
      const edit = `/@lin/works/${work.id}/edit`;
      const overlay = { customTitle: 'Personal title', customCategory: 'audio', customNsfw: true };
      const save = await client.postJson(edit, { activeTab: 'media', ...overlay });
      expect(save.status).toBe(200);
      expect((await save.json()).state).toMatchObject(overlay);
      const backup = await node.repo.exportBackup();
      expect(backup.states).toEqual([expect.objectContaining(overlay)]);
      const reset = await client.postJson(edit, { activeTab: 'media', customTitle: '', customCategory: '', customNsfw: false });
      expect(reset.status).toBe(200);
      expect((await reset.json()).state.customNsfw).toBe(false);
      await node.repo.importBackup(backup);
      const restored = await node.repo.getSpacePageData('lin', 'lin');
      expect(restored?.study.states).toEqual([expect.objectContaining(overlay)]);
      expect(restored?.works[work.id]).toMatchObject({ primaryTitle: 'Canonical title', category: 'screen', isNsfw: false });
    } finally {
      await node.close();
    }
  }, 30_000);

  it('decouples #tags from topics, strips #, never leaks tags into work.topicTags, and supports /aliases + aliasLocale', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', handle: 'lin', displayName: 'Lin', ownerKey: OWNER_KEY });
    try {
      const client = await unlockClient(node.app);

      // 1. Capture via /api/works/capture with #tags
      const capRes = await node.app.request(`${ORIGIN}/api/works/capture`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${OWNER_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namespace: 'bangumi',
          externalId: '326',
          title: '攻壳机动队',
          category: 'screen',
          rating: 5,
          tags: ['#赛博朋克', '赛博朋克', '#押井守'],
        }),
      });
      expect(capRes.status).toBe(200);
      const { work, state } = (await capRes.json()) as {
        work: { id: string; topicTags: string[] };
        state: { tags: string[] };
      };
      expect(state.tags).toEqual(['赛博朋克', '押井守']);
      expect(work.topicTags).toEqual([]);

      // 2. Saving Tab 2 topics (including new:<title>) preserves existing #tags and does NOT copy topic titles into tags
      const saveTopics = await client.postJson(`/@lin/works/${work.id}/edit`, {
        activeTab: 'curation',
        topicsPresent: '1',
        topicIds: ['new:九十年代动画'],
      });
      expect(saveTopics.status).toBe(200);
      expect((await saveTopics.json()).state.tags).toEqual(['赛博朋克', '押井守']);

      // 3. Saving Tab 2 #tags strips #, dedupes, and preserves attached topics
      const saveTags = await client.postJson(`/@lin/works/${work.id}/edit`, {
        activeTab: 'curation',
        tagsPresent: '1',
        tags: '#科幻, 科幻，#经典重温',
      });
      expect(saveTags.status).toBe(200);
      expect((await saveTags.json()).state.tags).toEqual(['科幻', '经典重温']);

      const spaceAfterTags = await node.repo.getSpacePageData('lin', 'lin');
      expect(spaceAfterTags?.works[work.id]?.topicTags).toEqual([]);
      expect(spaceAfterTags?.study.topics.find(tp => tp.title === '九十年代动画')?.items.some(i => i.workId === work.id)).toBe(true);

      // 4. Detaching all topics with topicsPresent=1 leaves #tags untouched
      const detachRes = await client.postForm(`/@lin/works/${work.id}/edit`, {
        activeTab: 'curation',
        topicsPresent: '1',
      });
      expect(detachRes.status).toBe(303);
      const spaceAfterDetach = await node.repo.getSpacePageData('lin', 'lin');
      expect(spaceAfterDetach?.study.states.find(st => st.workId === work.id)?.tags).toEqual(['科幻', '经典重温']);
      expect(spaceAfterDetach?.study.topics.find(tp => tp.title === '九十年代动画')?.items).toHaveLength(0);

      // 5. Search alias /aliases endpoint + Tab 3 form fallback + guards (strictly stored in `aliases`, never overwriting display locales)
      const aliasPath = `/@lin/works/${work.id}/aliases`;
      expect((await node.app.request(`${ORIGIN}${aliasPath}`, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Ghost in the Shell' }) })).status).toBe(401);

      const jaRes = await client.postJson(aliasPath, { title: '攻殻機動隊' });
      expect(jaRes.status).toBe(200);
      expect(await jaRes.json()).toMatchObject({ ok: true, locale: 'aliases', badge: '', duplicate: false });

      const twRes = await client.postJson(aliasPath, { title: '攻殼機動隊' });
      expect(twRes.status).toBe(200);
      expect(await twRes.json()).toMatchObject({ ok: true, locale: 'aliases', badge: '', duplicate: false });

      const autoRes = await client.postJson(aliasPath, { title: 'Ghost in the Shell' });
      expect(autoRes.status).toBe(200);
      expect(await autoRes.json()).toMatchObject({ ok: true, locale: 'aliases', badge: '', duplicate: false });

      expect((await client.postJson(aliasPath, { title: 'Valid', locale: 'bogus' })).status).toBe(400);
      expect((await client.postJson(aliasPath, { title: 'https://example.com' })).status).toBe(400);

      const fallbackRes = await client.postForm(`/@lin/works/${work.id}/edit`, {
        activeTab: 'media',
        aliasTitle: '공각기동대',
      });
      expect(fallbackRes.status).toBe(303);

      const finalSpace = await node.repo.getSpacePageData('lin', 'lin');
      expect(finalSpace?.works[work.id]?.titlesI18n.aliases).toEqual(
        expect.arrayContaining(['攻殻機動隊', '攻殼機動隊', 'Ghost in the Shell', '공각기동대']),
      );
      expect(finalSpace?.works[work.id]?.titlesI18n.en).toBeUndefined();
      expect(finalSpace?.works[work.id]?.titlesI18n.ja).toBeUndefined();
    } finally {
      await node.close();
    }
  }, 30_000);
});
