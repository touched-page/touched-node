import { mkdtempSync, rmSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';
import type { WorkStateRow } from '../src/repo-types.js';

const ownerKey = 'tp_live_test_owner_merge_case';
const origin = 'http://127.0.0.1:4411';

describe('personal node duplicate work operations', () => {
  it('clears dismissal and persists redirects and lossless guarded undo across reopen', async () => {
    const dataDir = mkdtempSync('/tmp/opencode/pn-merge-');
    let node: Awaited<ReturnType<typeof createPersonalNode>> | undefined;
    try {
      node = await createPersonalNode({ dataDir, ownerKey });
      const a = await node.repo.captureWork({
        namespace: 'steam', externalId: '123', title: 'Title A', rating: 5, tags: ['one'],
        customTitle: 'Custom A', note: 'Public first',
      });
      const b = await node.repo.captureWork({
        namespace: 'bangumi', externalId: '456', title: 'Title B', rating: 2, tags: ['two'],
        localizedTitles: { ja: ['作品の別名'] }, visibility: 'private', note: 'Private second',
      });
      if (!a.ok || !b.ok) throw new Error('Expected works');
      const primary = a.work.id;
      const secondary = b.work.id;
      await node.repo.saveTopic('owner', undefined, {
        isJson: true,
        body: { title: 'Second topic', workIds: [secondary], [`topicScore_${secondary}`]: 3, [`topicNote_${secondary}`]: 'kept' },
      });
      await node.repo.saveOrPublishArticle('owner', {
        title: 'Linked post', workId: secondary, workIds: [secondary, primary],
        visibility: 'private', contentMarkdown: 'body', originalUrl: '', allowComments: false,
      });
      const before = await node.repo.exportBackup();
      const action = { kind: 'merge', otherWorkId: secondary, primaryWorkId: primary } as const;
      expect(await node.repo.mutateWorkMerge('owner', primary, { kind: 'dismiss', otherWorkId: secondary })).toMatchObject({ ok: true });
      expect(await node.repo.mutateWorkMerge('other', primary, action)).toMatchObject({ ok: false, status: 403 });
      expect(await node.repo.mutateWorkMerge('owner', primary, action)).toMatchObject({ ok: false, status: 422 });
      expect(await node.repo.getWorkMergeContext('owner', secondary, [primary])).toMatchObject({ duplicateDismissedWorkIds: [primary] });
      const merged = await node.repo.mutateWorkMerge('owner', primary, { ...action, reviewChoice: 'concat' });
      expect(merged).toMatchObject({ ok: true, mergedWorkId: primary, revisionId: expect.any(String) });
      if (!merged.ok || !merged.revisionId) throw new Error('Expected revision');
      const backup = await node.repo.exportBackup();
      expect(backup.states).toEqual([expect.objectContaining({
        workPublicId: primary, rating: 5, customTitle: 'Custom A', summaryNote: 'Public first\n\nPrivate second', visibility: 'private',
        tags: ['one', 'two'],
      })]);
      expect(backup.works).toEqual([expect.objectContaining({ titlesI18n: expect.objectContaining({ ja: ['作品の別名'] }),
        sourceRefs: expect.arrayContaining([expect.objectContaining({ namespace: 'steam' }), expect.objectContaining({ namespace: 'bangumi' })]) })]);
      expect(backup.topics[0].items).toEqual([expect.objectContaining({ workPublicId: primary, topicScore: 3, contextNote: 'kept' })]);
      expect(backup.articles[0].workPublicIds).toEqual([primary]);
      await node.close();
      node = await createPersonalNode({ dataDir, ownerKey });
      expect(await node.repo.resolveWorkKey(secondary)).toEqual({ canonicalKey: primary, matchedVia: 'merged' });
      const redirect = await node.app.request(`${origin}/works/${secondary}?tab=reviews`);
      expect(redirect.status).toBe(301);
      expect(redirect.headers.get('location')).toBe(`/works/${primary}?tab=reviews`);
      expect(await node.repo.mutateWorkMerge('owner', primary, { kind: 'undo', revisionId: merged.revisionId })).toMatchObject({ ok: true, workId: primary });
      expect(await node.repo.getWorkMergeContext('owner', secondary, [primary])).toMatchObject({ duplicateDismissedWorkIds: [] });
      const restored = await node.repo.exportBackup();
      expect(restored.states).toEqual(before.states);
      expect(restored.works).toEqual(before.works);
      expect(restored.topics).toEqual(before.topics);
      expect(restored.articles).toEqual(before.articles);
      const mergedAgain = await node.repo.mutateWorkMerge('owner', primary, { ...action, reviewChoice: 'primary' });
      if (!mergedAgain.ok || !mergedAgain.revisionId) throw new Error('Expected revision');
      await node.repo.saveWorkEdit('owner', primary, { isJson: true, body: { activeTab: 'general', note: 'changed later', rating: 4 } });
      expect(await node.repo.mutateWorkMerge('owner', primary, { kind: 'undo', revisionId: mergedAgain.revisionId })).toMatchObject({ ok: false, status: 409 });
      expect((await node.repo.exportBackup()).states[0]).toMatchObject({ summaryNote: 'changed later', rating: 4 });
    } finally {
      await node?.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 30_000);

  it('re-anchors the original review on a link-only split and adds a clean library entry', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', ownerKey });
    try {
      const a = await node.repo.captureWork({
        namespace: 'steam', externalId: '123', title: 'Title A', note: 'Only one review', rating: 5, visibility: 'private',
      });
      if (!a.ok) throw new Error('Expected work');
      const topic = await node.repo.saveTopic('owner', undefined, {
        isJson: true, body: { title: 'Split topic', workIds: [a.work.id], [`topicNote_${a.work.id}`]: 'kept private' },
      });
      if (topic.kind !== 'saved_topic') throw new Error('Expected topic');
      const linked = await node.repo.linkWorkSource('owner', a.work.id, { sourceInput: 'bangumi:456', title: 'Other title' });
      if (!linked.ok) throw new Error('Expected linked source');
      const original = await node.db.queryOne<WorkStateRow>(`SELECT * FROM work_states WHERE work_id = $1`, [a.work.id]);
      if (!original) throw new Error('Expected original state');
      expect(original).toMatchObject({ primary_source_ref_id: a.sourceRef.id, visibility: 'private' });
      const post = (route: string, input: unknown) => node.app.request(`${origin}/@owner/works/${a.work.id}/${route}`, {
        method: 'POST', headers: { Authorization: `Bearer ${ownerKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(input),
      });
      expect(await node.repo.mutateWorkMerge('owner', a.work.id, { kind: 'split', sourceRefId: 'missing' })).toMatchObject({ ok: false, status: 404 });
      const response = await post('source-split', { sourceRefId: a.sourceRef.id });
      expect(response.status).toBe(200);
      const result = await response.json() as { ok: boolean; workId?: string; stateMoved?: boolean };
      expect(result).toMatchObject({ ok: true, stateMoved: false });
      if (!result.ok || !result.workId) throw new Error('Expected split');
      const id = result.workId;
      const space = await node.repo.getSpacePageData('owner', 'owner');
      expect(space?.works[id].sourceRefs.map(r => r.id)).toEqual([a.sourceRef.id]);
      expect(space?.works[a.work.id].sourceRefs.map(r => r.id)).toEqual([linked.sourceRef.id]);
      expect(space?.study.states).toHaveLength(2);
      expect(space?.study.states.find(st => st.workId === a.work.id)).toMatchObject({
        id: original.id, rating: 5, summaryNote: 'Only one review', visibility: 'private', workUrl: linked.sourceRef.canonicalUrl,
      });
      expect(await node.db.queryOne(`SELECT * FROM work_states WHERE work_id = $1`, [a.work.id])).toEqual({
        ...original, primary_source_ref_id: linked.sourceRef.id,
      });
      const detached = await node.db.queryOne<WorkStateRow>(`SELECT * FROM work_states WHERE work_id = $1`, [id]);
      expect(detached?.id).not.toBe(original.id);
      expect(detached).toMatchObject({
        primary_source_ref_id: a.sourceRef.id,
        visibility: 'public', system_list: 'ready', rating: null, summary_note: '', status_text: '', tags_json: '[]',
      });
      expect((await node.repo.searchWorks('', { viewerHandle: 'owner' })).map(work => work.id).sort()).toEqual([a.work.id, id].sort());
      expect((await node.repo.getTopicPageData(topic.topic.id, null))?.items).toEqual([]);
      expect(await node.repo.getWorkMergeContext('owner', a.work.id, [id])).toMatchObject({
        duplicateDismissedWorkIds: [id], lockedWorkIds: [],
      });
      expect((await post('sources', { sourceInput: 'steam:123' })).status).toBe(409);
      expect(await node.repo.mutateWorkMerge('owner', id, { kind: 'split', sourceRefId: a.sourceRef.id })).toMatchObject({ ok: false, status: 400 });
      expect((await post('merge', { otherWorkId: id, primaryWorkId: a.work.id })).status).toBe(200);
    } finally {
      await node.close();
    }
  }, 30_000);

  it('restores a merged secondary review with a new ID only on the first split', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', ownerKey });
    try {
      const a = await node.repo.captureWork({ namespace: 'steam', externalId: '123', title: 'Title A', rating: 5, note: 'Primary review' });
      const b = await node.repo.captureWork({
        namespace: 'bangumi', externalId: '456', title: 'Title B', rating: 2, note: 'Secondary review', tags: ['second'],
      });
      if (!a.ok || !b.ok) throw new Error('Expected works');
      const primary = a.work.id;
      const secondary = b.work.id;
      const linked = await node.repo.linkWorkSource('owner', secondary, { sourceInput: 'steam:789', title: 'Secondary alias' });
      if (!linked.ok) throw new Error('Expected linked source');
      await node.db.query(`UPDATE work_states SET status_text = 'Completed', tier_order = 7, sort_title = 'Sort B',
        custom_title = 'Custom B', custom_category = 'screen', custom_nsfw = FALSE,
        custom_cover_url = 'https://example.com/b-cover.jpg', custom_backdrop_url = 'https://example.com/b-backdrop.jpg',
        language = 'ja', visibility = 'private', allow_comments = FALSE, reconsume_count = 3 WHERE work_id = $1`, [secondary]);
      await node.repo.saveTopic('owner', undefined, { isJson: true, body: { title: 'Keep on original', workIds: [secondary] } });
      await node.repo.saveOrPublishArticle('owner', {
        title: 'Keep on original', workId: secondary, workIds: [secondary],
        visibility: 'private', contentMarkdown: 'body', originalUrl: '', allowComments: false,
      });
      const readState = (workId: string) => node.db.queryOne<WorkStateRow>(`SELECT * FROM work_states WHERE work_id = $1`, [workId]);
      const beforeSecondary = await readState(secondary);
      expect(beforeSecondary).toMatchObject({ primary_source_ref_id: b.sourceRef.id, rating: 2, summary_note: 'Secondary review' });
      expect(await node.repo.mutateWorkMerge('owner', primary, {
        kind: 'merge', otherWorkId: secondary, primaryWorkId: primary, reviewChoice: 'primary',
      })).toMatchObject({ ok: true });
      await node.repo.saveWorkEdit('owner', primary, {
        isJson: true, body: { activeTab: 'general', rating: 4, note: 'Current primary review' },
      });
      const beforePrimary = await readState(primary);
      const split = () => node.repo.mutateWorkMerge('owner', primary, { kind: 'split', sourceRefId: linked.sourceRef.id });
      const result = await split();
      if (!result.ok || !result.workId) throw new Error('Expected split');
      const id = result.workId;
      expect(result.stateMoved).toBe(false);
      expect(await readState(primary)).toEqual(beforePrimary);
      const restored = await readState(id);
      expect(restored?.id).not.toBe(beforeSecondary?.id);
      expect(restored).toEqual({ ...beforeSecondary, id: restored?.id, work_id: id, primary_source_ref_id: linked.sourceRef.id });
      expect((await node.repo.getSpacePageData('owner', 'owner'))?.study.states).toEqual(expect.arrayContaining([
        expect.objectContaining({ workId: primary, rating: 4, summaryNote: 'Current primary review' }),
        expect.objectContaining({ workId: id, rating: 2, summaryNote: 'Secondary review' }),
      ]));
      expect((await node.repo.searchWorks('', { viewerHandle: 'owner' })).map(work => work.id).sort()).toEqual([primary, id].sort());
      expect(await node.db.queryAll('SELECT work_id FROM topic_items')).toEqual([{ work_id: primary }]);
      expect(await node.db.queryAll('SELECT work_id FROM article_works')).toEqual([{ work_id: primary }]);

      // The non-anchor source already restored the review; splitting the old anchor must not duplicate it.
      await node.repo.updateUserPreferences('owner', { defaultWorkVisibility: 'private' });
      const anchorSplit = await node.repo.mutateWorkMerge('owner', primary, { kind: 'split', sourceRefId: b.sourceRef.id });
      if (!anchorSplit.ok || !anchorSplit.workId) throw new Error('Expected anchor split');
      expect(await readState(anchorSplit.workId)).toMatchObject({
        primary_source_ref_id: b.sourceRef.id, system_list: 'ready', rating: null,
        summary_note: '', custom_title: null, visibility: 'private',
      });

      // Simulate reattachment retaining the same source ID, without a new merge revision.
      await node.db.query(`UPDATE source_refs SET work_id = $1 WHERE id = $2`, [primary, linked.sourceRef.id]);
      await node.db.query(`DELETE FROM works WHERE id = $1`, [id]);
      const resplit = await split();
      if (!resplit.ok || !resplit.workId) throw new Error('Expected second split');
      expect(await readState(resplit.workId)).toMatchObject({
        primary_source_ref_id: linked.sourceRef.id, system_list: 'ready', rating: null,
        summary_note: '', custom_title: null, visibility: 'private',
      });
    } finally {
      await node.close();
    }
  }, 30_000);

  it('keeps genuine hard locks but clears a historical owner split lock on manual re-merge', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', ownerKey });
    try {
      const a = await node.repo.captureWork({ namespace: 'steam', externalId: '123', title: 'Same Title' });
      const b = await node.repo.captureWork({ namespace: 'bangumi', externalId: '456', title: 'Same Title' });
      if (!a.ok || !b.ok) throw new Error('Expected works');
      const primary = a.work.id;
      const merge = (otherWorkId: string) => node.repo.mutateWorkMerge('owner', primary, {
        kind: 'merge', otherWorkId, primaryWorkId: primary,
      });
      expect(await merge(b.work.id)).toMatchObject({ ok: true });
      const split = await node.repo.mutateWorkMerge('owner', primary, { kind: 'split', sourceRefId: b.sourceRef.id });
      if (!split.ok || !split.workId) throw new Error('Expected split');
      const detached = split.workId;
      expect(await node.db.queryAll('SELECT decision FROM work_merge_pairs')).toEqual([{ decision: 'dismissed' }]);
      expect(await node.db.queryAll('SELECT * FROM work_source_merge_blocks')).toEqual([]);

      await node.db.query(`UPDATE work_merge_pairs SET decision = 'do_not_merge'`);
      expect(await node.repo.getWorkMergeContext('owner', primary, [detached])).toMatchObject({ lockedWorkIds: [detached] });
      expect(await merge(detached)).toMatchObject({ ok: false, status: 409, error: 'work_merge_blocked' });

      // Previous releases wrote both the hard pair and source-pair rows at split time.
      await node.db.query(
        `INSERT INTO work_source_merge_blocks (source_a_id, source_b_id)
         VALUES (LEAST($1::text,$2::text), GREATEST($1::text,$2::text))`, [a.sourceRef.id, b.sourceRef.id],
      );
      expect(await node.repo.getWorkMergeContext('owner', primary, [detached])).toMatchObject({
        duplicateDismissedWorkIds: [detached], lockedWorkIds: [],
      });
      expect(await merge(detached)).toMatchObject({ ok: true, mergedWorkId: primary });
      expect(await node.repo.resolveWorkKey(detached)).toEqual({ canonicalKey: primary, matchedVia: 'merged' });
      expect(await node.db.queryAll('SELECT * FROM work_merge_pairs')).toEqual([]);
      expect(await node.db.queryAll('SELECT * FROM work_source_merge_blocks')).toEqual([]);
    } finally {
      await node.close();
    }
  }, 30_000);

  it('keeps new private tags from surfacing on a formerly public work', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', ownerKey });
    try {
      const a = await node.repo.captureWork({ namespace: 'steam', externalId: '123', title: 'Title A', rating: 5, tags: ['public'] });
      const b = await node.repo.captureWork({ namespace: 'bangumi', externalId: '456', title: 'Title B', visibility: 'private', tags: ['private'] });
      if (!a.ok || !b.ok) throw new Error('Expected works');
      const result = await node.repo.mutateWorkMerge('owner', a.work.id, { kind: 'merge', otherWorkId: b.work.id, primaryWorkId: a.work.id });
      expect(result).toMatchObject({ ok: true });
      expect((await node.repo.exportBackup()).states).toEqual([expect.objectContaining({ tags: ['public', 'private'], visibility: 'private' })]);
      expect((await node.repo.getTouchedProtocolData('owner'))?.reviews).toEqual([]);
      expect(await node.repo.getWorkPageData(a.work.id, null, { lang: 'all', sort: 'top' })).toBeNull();
    } finally {
      await node.close();
    }
  }, 30_000);
});
