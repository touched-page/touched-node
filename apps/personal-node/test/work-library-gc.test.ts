import { expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

it('GCs manual/unverified library works but preserves article links, merge redirects, and dormant verified IDs', async () => {
  const handle = 'alice';
  const ownerKey = 'gc-node-test-key';
  const node = await createPersonalNode({ dataDir: ':memory:', handle, ownerKey });
  const post = (body: unknown) => ({
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerKey}`, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const remove = (id: string) => node.app.request(`/@${handle}/works/${id}/delete`, post({}));
  const add = async (title: string, sourceUrl?: string) => {
    const result = await node.repo.createOrResolveWorkAndMark(handle, { title, sourceUrl, allowLiveFetch: false, justNowLabel: '' });
    if (result.kind !== 'ok') throw new Error(JSON.stringify(result));
    return result.work.id;
  };
  try {
    for (const id of [await add('Node Manual'), await add('Node Unverified', 'https://library-gc.example/node')]) {
      expect((await remove(id)).status).toBe(200);
      expect((await node.app.request(`/works/${id}`)).status).toBe(404);
    }
    expect(await node.db.queryAll('SELECT * FROM source_refs')).toEqual([]);

    const linked = await add('Node Linked');
    const now = new Date().toISOString();
    await node.db.query(`INSERT INTO articles (id, title, visibility, published_at, updated_at)
      VALUES ('gc-article', 'Private link', 'private', $1, $1)`, [now]);
    await node.db.query(`INSERT INTO article_works (article_id, work_id)
      SELECT 'gc-article', id FROM works WHERE public_id = $1`, [linked]);
    expect((await remove(linked)).status).toBe(200);
    expect(await node.db.queryAll('SELECT * FROM article_works')).toHaveLength(1);
    expect((await node.app.request(`/works/${linked}`)).status).toBe(200);

    const target = await add('Node Merge Target');
    await node.db.query(`INSERT INTO work_merge_redirects (alias_key, work_id)
      SELECT 'node-gc-merged', id FROM works WHERE public_id = $1`, [target]);
    expect((await remove('node-gc-merged')).status).toBe(200);
    expect(await node.repo.searchWorks('Node Merge Target', { viewerHandle: handle })).toHaveLength(1);
    expect((await remove(target)).status).toBe(200);
    expect(await node.repo.searchWorks('Node Merge Target', { viewerHandle: handle })).toEqual([]);
    expect((await node.app.request('/works/node-gc-merged')).status).toBe(301);
    expect((await node.app.request(`/works/${target}`)).status).toBe(200);

    const title = 'Node Verified Revival';
    const materialize = () => node.app.request('/works/catalog-materialize', post({
      namespace: 'steam', externalId: '832952', title, mediaType: 'game',
      canonicalUrl: 'https://store.steampowered.com/app/832952/',
    }));
    const first = await materialize();
    expect(first.status).toBe(200);
    const { publicId } = await first.json() as { publicId: string };
    expect(await node.repo.searchWorks(title)).toHaveLength(1);
    expect((await remove(publicId)).status).toBe(200);
    expect(await node.repo.searchWorks(title, { viewerHandle: handle })).toEqual([]);
    expect(await node.repo.searchWorks(title)).toEqual([]);
    expect((await node.app.request(`/works/${publicId}`)).status).toBe(200);
    const revived = await materialize();
    expect(revived.status).toBe(200);
    expect(await revived.json()).toMatchObject({ publicId, created: false, inLibrary: true });
    expect(await node.repo.searchWorks(title)).toHaveLength(1);
  } finally {
    await node.close();
  }
}, 30_000);
