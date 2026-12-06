import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const ORIGIN = 'http://127.0.0.1:4411';
const OWNER_KEY = 'tp_live_wave52_node_owner_0001';

describe('Wave 52 — Safe Idempotent External Import (Personal Node)', () => {
  it('preserves historical updatedAt, clamps future timestamps, skips existing states, deduplicates URL-less works, preserves NSFW & Verified refs in merge mode', async () => {
    const node = await createPersonalNode({
      dataDir: ':memory:',
      ownerKey: OWNER_KEY,
      handle: 'lin',
      displayName: 'Lin Merge',
      siteTitle: 'Lin Merge Node',
    });

    try {
      // Seed an existing Bangumi work via quick-add
      const seedRes = await node.app.request(`${ORIGIN}/api/works/quick-add`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${OWNER_KEY}` },
        body: JSON.stringify({
          title: '星际牛仔',
          mediaType: 'anime',
          category: 'screen',
          sourceUrl: 'https://bgm.tv/subject/253',
          rating: 4,
          note: 'Existing Node Review',
          visibility: 'public',
        }),
      });
      expect(seedRes.status).toBe(200);
      const seededWorkId = (await seedRes.json() as { work: { id: string } }).work.id;
      const beforeSeedRow = await node.db.queryOne<{ updated_at: string }>(
        `SELECT updated_at FROM work_states WHERE work_id = $1 LIMIT 1`,
        [seededWorkId],
      );
      expect(beforeSeedRow).toBeTruthy();

      const beforeImport = Date.now();
      const mergePayload = {
        format: 'touched.page/backup/v1',
        mode: 'merge' as const,
        works: [
          {
            publicId: 'ext:bgm-existing',
            primaryTitle: 'Cowboy Bebop',
            category: 'screen',
            releaseYear: 1998,
            sourceRefs: [{ namespace: 'bangumi', externalId: '253', canonicalUrl: 'https://bgm.tv/subject/253' }],
          },
          {
            publicId: 'ext:bgm-2019',
            primaryTitle: '鬼灭之刃',
            category: 'screen',
            releaseYear: 2019,
            sourceRefs: [{ namespace: 'bangumi', externalId: '245665', canonicalUrl: 'https://bgm.tv/subject/245665' }],
          },
          {
            publicId: 'ext:bgm-2022',
            primaryTitle: '孤独摇滚！',
            category: 'screen',
            releaseYear: 2022,
            sourceRefs: [{ namespace: 'bangumi', externalId: '328609', canonicalUrl: 'https://bgm.tv/subject/328609' }],
          },
          {
            publicId: 'ext:future-item',
            primaryTitle: 'Future Item',
            category: 'game',
            releaseYear: 2024,
            sourceRefs: [{ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/' }],
          },
          {
            publicId: 'ext:urlless-zine',
            primaryTitle: 'Local Indie Zine',
            category: 'book',
            releaseYear: 2021,
            sourceRefs: [],
          },
          {
            publicId: 'ext:nsfw-item',
            primaryTitle: 'White Album 2',
            category: 'game',
            isNsfw: true,
            sourceRefs: [{ namespace: 'erogamescape', externalId: '28100' }],
          },
        ],
        states: [
          {
            workPublicId: 'ext:bgm-existing',
            primarySource: { namespace: 'bangumi', externalId: '253' },
            systemList: '1',
            rating: 1,
            summaryNote: 'SHOULD_NOT_OVERWRITE',
            updatedAt: '2025-02-01T00:00:00.000Z',
          },
          {
            workPublicId: 'ext:bgm-2019',
            primarySource: { namespace: 'bangumi', externalId: '245665' },
            systemList: '5',
            rating: 5,
            summaryNote: 'Great 2019 anime',
            updatedAt: '2019-10-12',
          },
          {
            workPublicId: 'ext:bgm-2022',
            primarySource: { namespace: 'bangumi', externalId: '328609' },
            systemList: '4',
            rating: 4,
            summaryNote: 'Bocchi 2022',
            updatedAt: '2022-12-25T09:15:00.000Z',
          },
          {
            workPublicId: 'ext:future-item',
            primarySource: { namespace: 'steam', externalId: '632470' },
            systemList: '5',
            rating: 5,
            summaryNote: 'Future clamped item',
            updatedAt: '2099-01-01T00:00:00.000Z',
          },
          {
            workPublicId: 'ext:urlless-zine',
            systemList: '4',
            rating: 4,
            summaryNote: 'No-URL CSV work',
            updatedAt: '2021-07-20T00:00:00.000Z',
          },
          {
            workPublicId: 'ext:nsfw-item',
            primarySource: { namespace: 'erogamescape', externalId: '28100' },
            systemList: '5',
            rating: 5,
            summaryNote: 'Adult visual novel',
            updatedAt: '2020-12-25T00:00:00.000Z',
          },
        ],
      };

      const imp1Res = await node.app.request(`${ORIGIN}/api/me/import`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${OWNER_KEY}` },
        body: JSON.stringify(mergePayload),
      });
      expect(imp1Res.status).toBe(200);
      const afterImport = Date.now();
      const imp1 = await imp1Res.json() as { ok: boolean; imported: Record<string, number> };
      expect(imp1).toEqual({
        ok: true,
        imported: { works: 6, states: 5, topics: 0, tags: 0, articles: 0, following: 0, skipped: 1 },
      });

      // Single-tenant personal node preserves Verified Bangumi refs freely
      const bgmRef = await node.db.queryOne<{ namespace: string }>(
        `SELECT namespace FROM source_refs WHERE external_id = '245665' LIMIT 1`,
      );
      expect(bgmRef?.namespace).toBe('bangumi');

      // Existing state untouched
      const afterSeedRow = await node.db.queryOne<{ rating: number; summary_note: string; updated_at: string }>(
        `SELECT rating, summary_note, updated_at FROM work_states WHERE work_id = $1 LIMIT 1`,
        [seededWorkId],
      );
      expect(afterSeedRow?.rating).toBe(4);
      expect(afterSeedRow?.summary_note).toBe('Existing Node Review');
      expect(afterSeedRow?.updated_at).toBe(beforeSeedRow?.updated_at);

      // Historical updatedAt preserved & future timestamp clamped
      const st2019 = await node.db.queryOne<{ updated_at: string }>(
        `SELECT updated_at FROM work_states WHERE summary_note = 'Great 2019 anime' LIMIT 1`,
      );
      expect(st2019?.updated_at).toBe('2019-10-12T00:00:00.000Z');
      const st2022 = await node.db.queryOne<{ updated_at: string }>(
        `SELECT updated_at FROM work_states WHERE summary_note = 'Bocchi 2022' LIMIT 1`,
      );
      expect(st2022?.updated_at).toBe('2022-12-25T09:15:00.000Z');
      const futureState = await node.db.queryOne<{ updated_at: string }>(
        `SELECT updated_at FROM work_states WHERE summary_note = 'Future clamped item' LIMIT 1`,
      );
      const futureMs = Date.parse(futureState?.updated_at ?? '');
      expect(futureMs).toBeGreaterThanOrEqual(beforeImport);
      expect(futureMs).toBeLessThanOrEqual(afterImport);

      // NSFW flag preserved in DB & open protocol
      const nsfwWork = await node.db.queryOne<{ is_nsfw: boolean }>(
        `SELECT is_nsfw FROM works WHERE primary_title = 'White Album 2' LIMIT 1`,
      );
      expect(nsfwWork?.is_nsfw).toBe(true);
      const proto = await (await node.app.request(`${ORIGIN}/touched.json`)).json() as {
        reviews: Array<{ work: { title: string }; contentWarning?: string }>;
      };
      const wa2Proto = proto.reviews.find(r => r.work.title === 'White Album 2');
      expect(wa2Proto?.contentWarning).toBe('nsfw');

      // Re-import via ?mode=merge with slightly altered NFKC URL-less title -> 100% idempotent skip
      const reimportPayload = {
        format: 'touched.page/backup/v1',
        works: [
          ...mergePayload.works.filter(w => w.publicId !== 'ext:urlless-zine'),
          {
            publicId: 'ext:urlless-zine-2',
            primaryTitle: '  Ｌｏｃａｌ  Ｉｎｄｉｅ  Ｚｉｎｅ  ',
            category: 'book',
            releaseYear: 2021,
            sourceRefs: [],
          },
        ],
        states: [
          ...mergePayload.states.filter(s => s.workPublicId !== 'ext:urlless-zine'),
          {
            workPublicId: 'ext:urlless-zine-2',
            systemList: '2',
            rating: 2,
            summaryNote: 'SHOULD_SKIP_URLLESS',
            updatedAt: '2024-01-01',
          },
        ],
      };
      const worksCountBefore = (await node.db.queryAll(`SELECT id FROM works`)).length;
      const imp2Res = await node.app.request(`${ORIGIN}/api/me/import?mode=merge`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${OWNER_KEY}` },
        body: JSON.stringify(reimportPayload),
      });
      expect(imp2Res.status).toBe(200);
      const imp2 = await imp2Res.json() as { ok: boolean; imported: Record<string, number> };
      expect(imp2.imported.states).toBe(0);
      expect(imp2.imported.skipped).toBe(6);
      expect((await node.db.queryAll(`SELECT id FROM works`)).length).toBe(worksCountBefore);

      // Cold restore on a clean node preserves Verified Bangumi refs without Model A quota cap
      const exportRes = await node.app.request(`${ORIGIN}/api/export.json`, {
        headers: { authorization: `Bearer ${OWNER_KEY}` },
      });
      const exported = await exportRes.json() as Record<string, unknown>;
      const coldNode = await createPersonalNode({ dataDir: ':memory:', ownerKey: OWNER_KEY, handle: 'lin', displayName: 'Lin Cold' });
      try {
        const coldImp = await coldNode.app.request(`${ORIGIN}/api/import`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${OWNER_KEY}` },
          body: JSON.stringify(exported),
        });
        expect(coldImp.status).toBe(200);
        const coldJson = await coldImp.json() as { ok: boolean; imported: Record<string, unknown> };
        expect('skipped' in coldJson.imported).toBe(false);
        const coldBgmRef = await coldNode.db.queryOne<{ namespace: string }>(
          `SELECT namespace FROM source_refs WHERE external_id = '245665' LIMIT 1`,
        );
        expect(coldBgmRef?.namespace).toBe('bangumi');
      } finally {
        await coldNode.close();
      }
    } finally {
      await node.close();
    }
  }, 45_000);
});
