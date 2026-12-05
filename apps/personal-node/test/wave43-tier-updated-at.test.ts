import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

describe('Wave 43 Live Bug #2 — Personal Node TierMaker & Work-Edit updated_at Preservation', () => {
  it('only bumps updated_at for tier-changed works and preserves updated_at on reorder, unchanged, and media/topic-only saves', async () => {
    const node = await createPersonalNode({
      dataDir: ':memory:',
      handle: 'pnowner',
      displayName: 'PN Owner',
      ownerKey: 'tp_live_personal_node_owner_0001',
    });
    try {
      const workIds: string[] = [];
      for (let i = 0; i < 5; i++) {
        const created = await node.repo.createOrResolveWorkAndMark('pnowner', {
          title: `PN Work ${i + 1}`,
          mediaType: 'game',
          rating: i < 2 ? '5' : i < 4 ? '4' : 'ready',
          sourceUrl: `https://store.steampowered.com/app/${800000 + i}`,
        });
        expect(created.kind).toBe('ok');
        if (created.kind === 'ok') workIds.push(created.work.id);
      }

      const timestamps = [
        '2025-01-01T00:00:00.000Z',
        '2025-01-02T00:00:00.000Z',
        '2025-01-03T00:00:00.000Z',
        '2025-01-04T00:00:00.000Z',
        '2025-01-05T00:00:00.000Z',
      ];
      const orders = [0, 1, 0, 1, 0];
      for (let i = 0; i < 5; i++) {
        await node.db.query(
          `UPDATE work_states SET tier_order = $1, updated_at = $2 WHERE work_id = $3`,
          [orders[i], timestamps[i], workIds[i]],
        );
      }

      const loadState = async (pubId: string) =>
        (await node.db.queryOne<{ system_list: string; rating: number | null; tier_order: number; updated_at: string }>(
          `SELECT system_list, rating, tier_order, updated_at FROM work_states WHERE work_id = $1`,
          [pubId],
        ))!;

      // Save 5-work board: swap order of w0/w1 in tier 5, keep w2 & w4 untouched, move w3 4->3
      const batch = await node.repo.saveTierBatch('pnowner', {
        tiers: {
          '5': [workIds[1], workIds[0]],
          '4': [workIds[2]],
          '3': [workIds[3]],
          '2': [],
          '1': [],
          ready: [workIds[4]],
        },
      });
      expect(batch.ok).toBe(true);

      expect((await loadState(workIds[0])).tier_order).toBe(1);
      expect((await loadState(workIds[1])).tier_order).toBe(0);
      expect((await loadState(workIds[0])).updated_at).toBe(timestamps[0]);
      expect((await loadState(workIds[1])).updated_at).toBe(timestamps[1]);
      expect((await loadState(workIds[2])).updated_at).toBe(timestamps[2]);
      expect(Date.parse((await loadState(workIds[3])).updated_at)).toBeGreaterThan(Date.parse(timestamps[3]));
      expect((await loadState(workIds[4])).updated_at).toBe(timestamps[4]);

      // Media-only and curation-only work edits preserve updated_at
      const mediaEdit = await node.repo.saveWorkEdit('pnowner', workIds[0], {
        body: { activeTab: 'media', customTitle: 'PN Custom Title' },
        isJson: true,
      });
      expect(mediaEdit.kind).toBe('saved_state');
      expect((await loadState(workIds[0])).updated_at).toBe(timestamps[0]);

      const curationEdit = await node.repo.saveWorkEdit('pnowner', workIds[0], {
        body: { activeTab: 'curation', topicTitle: 'PN Topic' },
        isJson: true,
      });
      expect(curationEdit.kind).toBe('saved_state');
      expect((await loadState(workIds[0])).updated_at).toBe(timestamps[0]);

      // Actual review edit advances updated_at
      const reviewEdit = await node.repo.saveWorkEdit('pnowner', workIds[0], {
        body: { activeTab: 'general', rating: '5', note: 'New note', visibility: 'public' },
        isJson: true,
      });
      expect(reviewEdit.kind).toBe('saved_state');
      expect(Date.parse((await loadState(workIds[0])).updated_at)).toBeGreaterThan(Date.parse(timestamps[0]));
    } finally {
      await node.close();
    }
  });
});
