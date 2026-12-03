import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const OWNER_KEY = 'tp_live_pn_search_vis_0001';
const tempDirs: string[] = [];

function createTempDir(): string {
  mkdirSync('/tmp/opencode', { recursive: true });
  const dir = mkdtempSync('/tmp/opencode/pn-search-vis-');
  tempDirs.push(dir);
  return dir;
}

afterAll(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('Personal Node — Strict Search Visibility & Zero-Orphan Filtering', () => {
  it('hides orphan, private, archived, and unverified-only works from guests while showing owner library items to the owner', async () => {
    const node = await createPersonalNode({
      dataDir: createTempDir(),
      ownerKey: OWNER_KEY,
      publicOrigin: 'http://127.0.0.1:4411',
    });
    try {
      const ownerHeaders = { Authorization: `Bearer ${OWNER_KEY}`, 'Content-Type': 'application/json' };

      // 1. Public verified work -> visible to guest & owner
      expect(
        (
          await node.app.request('/api/marks', {
            method: 'POST',
            headers: ownerHeaders,
            body: JSON.stringify({
              url: 'https://store.steampowered.com/app/632470/',
              namespace: 'steam',
              externalId: '632470',
              title: 'PNPublicVerified 极乐迪斯科',
              rating: 5,
              visibility: 'public',
            }),
          })
        ).status,
      ).toBe(200);

      // 2. Private verified work -> owner only
      expect(
        (
          await node.app.request('/api/marks', {
            method: 'POST',
            headers: ownerHeaders,
            body: JSON.stringify({
              url: 'https://bgm.tv/subject/400602',
              namespace: 'bangumi',
              externalId: '400602',
              title: 'PNPrivateVerified 芙莉莲',
              rating: 5,
              visibility: 'private',
            }),
          })
        ).status,
      ).toBe(200);

      // 3. Archived verified work -> owner only
      expect(
        (
          await node.app.request('/api/marks', {
            method: 'POST',
            headers: ownerHeaders,
            body: JSON.stringify({
              url: 'https://vndb.org/v2002',
              namespace: 'vndb',
              externalId: 'v2002',
              title: 'PNArchivedVerified 命运石之门',
              systemList: 'archive',
              visibility: 'public',
            }),
          })
        ).status,
      ).toBe(200);

      // 4. Public unverified-only URL work -> owner only
      expect(
        (
          await node.app.request('/api/marks', {
            method: 'POST',
            headers: ownerHeaders,
            body: JSON.stringify({
              url: 'https://github.com/owner/unverified-tool',
              namespace: 'github.com',
              externalId: 'https://github.com/owner/unverified-tool',
              title: 'PNUnverifiedOnly GitHubTool',
              rating: 4,
              visibility: 'public',
            }),
          })
        ).status,
      ).toBe(200);

      // 5. Orphan 0-state work -> hidden from both guest & owner
      await node.repo.resolveOrCreateWorkFromUrl('https://store.steampowered.com/app/3240220/', {
        html: '<title>PNOrphanStub</title>',
        allowLiveFetch: false,
      });

      const guestApi = (await (await node.app.request('/api/works/search?limit=24')).json()) as {
        works: Array<{ primaryTitle: string }>;
      };
      const guestTitles = guestApi.works.map(w => w.primaryTitle);
      expect(guestTitles).toContain('PNPublicVerified 极乐迪斯科');
      expect(guestTitles).not.toContain('PNPrivateVerified 芙莉莲');
      expect(guestTitles).not.toContain('PNArchivedVerified 命运石之门');
      expect(guestTitles).not.toContain('PNUnverifiedOnly GitHubTool');
      expect(guestTitles.some(t => t.includes('PNOrphanStub'))).toBe(false);

      const guestWeb = (await (await node.app.request('/works/search?format=json&limit=24')).json()) as {
        works: Array<{ primaryTitle: string }>;
      };
      expect(guestWeb.works.map(w => w.primaryTitle)).toEqual(['PNPublicVerified 极乐迪斯科']);

      const ownerApi = (
        await (await node.app.request('/api/works/search?limit=24', { headers: { Authorization: `Bearer ${OWNER_KEY}` } })).json()
      ) as { works: Array<{ primaryTitle: string }> };
      const ownerTitles = ownerApi.works.map(w => w.primaryTitle);
      expect(ownerTitles).toEqual(
        expect.arrayContaining([
          'PNPublicVerified 极乐迪斯科',
          'PNPrivateVerified 芙莉莲',
          'PNArchivedVerified 命运石之门',
          'PNUnverifiedOnly GitHubTool',
        ]),
      );
      expect(ownerTitles.some(t => t.includes('PNOrphanStub'))).toBe(false);
    } finally {
      await node.close();
    }
  }, 30_000);
});
