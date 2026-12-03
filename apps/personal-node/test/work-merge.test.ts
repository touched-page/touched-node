import { mkdtempSync, rmSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const ownerKey = 'tp_live_test_owner_merge_case';
const origin = 'http://127.0.0.1:4411';

describe('personal node duplicate work operations', () => {
  it('persists dismissal, redirects and lossless guarded undo across reopen', async () => {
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
      expect(await node.repo.getWorkMergeContext('owner', secondary, [primary])).toMatchObject({ duplicateDismissedWorkIds: [primary] });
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

  it('splits only the chosen source, moves its anchored review, and prevents immediate remerge', async () => {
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
      await node.repo.linkWorkSource('owner', a.work.id, { sourceInput: 'bangumi:456', title: 'Other title' });
      expect(await node.repo.mutateWorkMerge('owner', a.work.id, { kind: 'split', sourceRefId: 'missing' })).toMatchObject({ ok: false, status: 404 });
      const result = await node.repo.mutateWorkMerge('owner', a.work.id, { kind: 'split', sourceRefId: a.sourceRef.id });
      expect(result).toMatchObject({ ok: true, stateMoved: true });
      if (!result.ok || !result.workId) throw new Error('Expected split');
      const id = result.workId;
      const space = await node.repo.getSpacePageData('owner', 'owner');
      expect(space?.works[id].sourceRefs.map(r => r.id)).toEqual([a.sourceRef.id]);
      expect(space?.study.states.filter(st => st.summaryNote === 'Only one review').map(st => st.workId)).toEqual([id]);
      expect(space?.study.states.find(st => st.workId === a.work.id)).toMatchObject({ visibility: 'private', systemList: 'ready' });
      expect((await node.repo.getTopicPageData(topic.topic.id, null))?.items).toEqual([]);
      expect(await node.repo.getWorkMergeContext('owner', a.work.id, [id])).toMatchObject({ lockedWorkIds: [id] });
      const post = (route: string, input: unknown) => node.app.request(`${origin}/@owner/works/${a.work.id}/${route}`, {
        method: 'POST', headers: { Authorization: `Bearer ${ownerKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(input),
      });
      expect((await post('merge', { otherWorkId: id, primaryWorkId: a.work.id })).status).toBe(409);
      expect((await post('sources', { sourceInput: 'steam:123' })).status).toBe(409);
      expect(await node.repo.mutateWorkMerge('owner', id, { kind: 'split', sourceRefId: a.sourceRef.id })).toMatchObject({ ok: false, status: 400 });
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
