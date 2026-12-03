import { describe, expect, it } from 'vitest';
import { createMemoryWebRepository } from '../src/data/memory-repository.js';
import { createWebApp } from '../src/index.js';
import { createWebStore } from '../src/persistence.js';
import type { DemoWork } from '../src/data/types.js';

async function setup() {
  const store = createWebStore(undefined, { seedDemo: false });
  const repo = createMemoryWebRepository(store, { allowLiveFetch: false });
  for (const handle of ['alice', 'bob', 'charlie', 'dana']) {
    await repo.registerStudy({ handle, displayName: handle, email: `touched-test-${handle}@gmail.com`, authUserId: handle });
    store.profileFor(handle).canPublishPublicly = true;
  }
  const add = async (id: string, namespace: 'steam' | 'bangumi' | 'vndb', canonicalUrl: string) => {
    const title = `Title for ${id}`;
    const work: DemoWork = {
      id, primaryTitle: title, titlesI18n: { en: [title] }, category: 'game', subtype: '', releaseYear: 2000,
      creatorText: '', ratingAverage: '', ratingCount: 0, topicTags: [], impressions: [], articles: [],
      sourceRefs: [{ id: `sr-${id}`, workId: id, namespace, externalId: '123', canonicalUrl, label: namespace, extractedTitle: title }],
    };
    store.state.works[id] = work;
    return work;
  };
  const a = await add('primary', 'steam', 'https://store.steampowered.com/app/123/');
  const b = await add('secondary', 'bangumi', 'https://bgm.tv/subject/123');
  const c = await add('unrelated', 'vndb', 'https://vndb.org/v123');
  const mark = (handle: string, work: DemoWork, rating: number, note = '', visibility: 'public' | 'private' = 'public') =>
    repo.markWorkFromWeb(handle, work.id, {
      status: '', systemList: String(rating), rating, note, visibility, tags: [work.id],
      allowComments: false, justNowLabel: '', topicTitle: '', topicScore: undefined, topicNote: '',
    });
  const mutate = repo.mutateWorkMerge!;
  const context = repo.getWorkMergeContext!;
  return { store, repo, a, b, c, mutate, context, mark };
}

describe('memory duplicate work operations', () => {
  it('keeps private text private, migrates links and history, and restores both work entries', async () => {
    const { store, repo, a, b, mutate, context, mark } = await setup();
    await mark('alice', a, 5);
    const secondary = await mark('alice', b, 2, 'private text', 'private');
    expect(secondary.kind).toBe('ok');
    if (secondary.kind !== 'ok' || !secondary.footprint) throw new Error('Expected fixture review');
    const owner = store.studyFor('alice');
    owner.footprints.push(secondary.footprint);
    const primary = owner.states.find(st => st.workId === a.id)!;
    primary.customTitle = 'My primary';
    await repo.saveOrPublishArticle('alice', {
      title: 'Linked post', workId: b.id, workIds: [a.id, b.id],
      visibility: 'private', contentMarkdown: 'body', originalUrl: '', allowComments: false,
    });
    owner.topics.push({ id: 'topic', title: 'Topic', description: '', items: [{
      workId: b.id, workTitle: b.primaryTitle, category: 'game', globalRating: 2, topicScore: 4, contextNote: 'Topic note',
    }] });
    const before = structuredClone(owner);

    expect(await mutate('alice', a.id, { kind: 'dismiss', otherWorkId: b.id })).toMatchObject({ ok: true });
    expect(await context('alice', b.id, [a.id])).toMatchObject({ duplicateDismissedWorkIds: [a.id] });
    expect(await context('bob', b.id, [a.id])).toMatchObject({ duplicateDismissedWorkIds: [] });
    const merged = await mutate('alice', a.id, { kind: 'merge', otherWorkId: b.id, primaryWorkId: a.id });
    expect(merged).toMatchObject({ ok: true, mergedWorkId: a.id, revisionId: expect.any(String) });
    if (!merged.ok || !merged.revisionId) throw new Error('Expected revision');
    expect(owner.states).toEqual([expect.objectContaining({
      id: primary.id, workId: a.id, rating: 5, summaryNote: 'private text', visibility: 'private',
      tags: [a.id, b.id], customTitle: 'My primary',
    })]);
    expect(owner.articles[0]).toMatchObject({ workId: a.id, workIds: [a.id] });
    expect(owner.topics[0].items[0]).toMatchObject({ workId: a.id, topicScore: 4, contextNote: 'Topic note' });
    expect(owner.footprints[0]).toMatchObject({ workId: a.id, sourceRef: { id: b.sourceRefs[0].id, workId: a.id } });
    expect(await repo.resolveWorkKey(b.id)).toEqual({ matchedVia: 'merged', canonicalKey: a.id });
    expect(await repo.resolveWorkKey('bangumi:123')).toEqual({ matchedVia: 'alias', canonicalKey: a.id });
    expect(await mutate('bob', a.id, { kind: 'undo', revisionId: merged.revisionId })).toMatchObject({ ok: false, status: 404 });
    expect(await mutate('alice', a.id, { kind: 'undo', revisionId: merged.revisionId })).toMatchObject({ ok: true, workId: a.id });
    expect(owner).toEqual(before);
    expect(await repo.resolveWorkKey(b.id)).toEqual({ matchedVia: 'canonical', canonicalKey: b.id });
  });

  it('requires a review choice and does not undo newer edits', async () => {
    const { store, a, b, mutate, mark } = await setup();
    await mark('alice', a, 5, 'public');
    await mark('alice', b, 2, 'private', 'private');
    store.studyFor('alice').states.find(st => st.workId === b.id)!.tags = [a.id];
    const action = { kind: 'merge', otherWorkId: b.id, primaryWorkId: a.id } as const;
    expect(await mutate('alice', a.id, action)).toMatchObject({ ok: false, status: 422 });
    const merged = await mutate('alice', a.id, { ...action, reviewChoice: 'primary' });
    if (!merged.ok || !merged.revisionId) throw new Error('Expected revision');
    expect(store.studyFor('alice').states[0]).toMatchObject({ summaryNote: 'public', visibility: 'public' });
    await mark('alice', a, 4, 'new edit');
    expect(await mutate('alice', a.id, { kind: 'undo', revisionId: merged.revisionId })).toMatchObject({ ok: false, status: 409 });
    expect(store.studyFor('alice').states[0]).toMatchObject({ summaryNote: 'new edit', rating: 4 });
  });

  it('keeps private tags in the owner collection without publishing the merged review', async () => {
    const { store, repo, a, b, mutate, mark } = await setup();
    await mark('alice', a, 5, 'public');
    await mark('alice', b, 2, '', 'private');
    expect(await mutate('alice', a.id, { kind: 'merge', otherWorkId: b.id, primaryWorkId: a.id })).toMatchObject({ ok: true });
    expect(store.studyFor('alice').states[0]).toMatchObject({ tags: [a.id, b.id], visibility: 'private' });
    expect((await repo.getWorkPageData(a.id, null, { lang: 'all', sort: 'top' }))?.impressions).toEqual([]);
    expect((await repo.getSpacePageData('alice', null))?.study.states).toEqual([]);
  });

  it('consolidates only the actor below threshold, then preserves passive records at supermajority', async () => {
    const { store, repo, a, b, c, mutate, context, mark } = await setup();
    for (const h of ['alice', 'bob', 'charlie', 'dana']) {
      await mark(h, a, 5, `${h}-public`);
      await mark(h, b, 2, `${h}-private`, 'private');
      await mark(h, c, 1);
    }
    const action = { kind: 'merge', otherWorkId: b.id, primaryWorkId: a.id, reviewChoice: 'primary' } as const;
    const originalDana = structuredClone(store.studyFor('dana'));
    const one = await mutate('alice', a.id, action);
    expect(one).toMatchObject({ ok: true, pending: true });
    expect(store.studyFor('dana')).toEqual(originalDana);
    expect(await repo.resolveWorkKey(b.id)).toMatchObject({ matchedVia: 'canonical' });
    const two = await mutate('bob', a.id, action);
    expect(two).toMatchObject({ ok: true, pending: true });
    const three = await mutate('charlie', a.id, action);
    expect(three).toMatchObject({ ok: true, mergedWorkId: a.id });
    if (!one.ok || !one.revisionId || !three.ok || !three.revisionId) throw new Error('Expected revisions');
    expect(await context('dana', a.id, [])).toMatchObject({ hasMergeSnapshot: true });
    expect(store.studyFor('dana').states.find(st => st.workId === a.id)).toMatchObject({ summaryNote: 'dana-public', rating: 5 });
    expect(await mutate('alice', a.id, { kind: 'undo', revisionId: one.revisionId })).toMatchObject({ ok: false, status: 409 });
    expect(await mutate('charlie', a.id, { kind: 'undo', revisionId: three.revisionId })).toMatchObject({ ok: true });
    expect(store.studyFor('dana')).toEqual(originalDana);
  });

  it('splits the anchored state once and blocks direct and legacy source remerge', async () => {
    const { store, repo, a, b, mutate, context, mark } = await setup();
    await mark('alice', a, 5, 'original review', 'private');
    await mark('alice', b, 2);
    store.studyFor('alice').topics.push({
      id: 'split-topic', title: 'Split topic', description: '', items: [{
        workId: a.id, workTitle: a.primaryTitle, category: 'game', globalRating: 5, topicScore: 3, contextNote: 'kept private',
      }],
    });
    expect(await mutate('alice', a.id, { kind: 'merge', otherWorkId: b.id, primaryWorkId: a.id })).toMatchObject({ ok: true });
    const split = await mutate('alice', a.id, { kind: 'split', sourceRefId: a.sourceRefs[0].id });
    expect(split).toMatchObject({ ok: true, stateMoved: true, workId: expect.any(String) });
    if (!split.ok || !split.workId) throw new Error('Expected split');
    const newId = split.workId;
    expect(store.studyFor('alice').states.filter(st => st.summaryNote === 'original review').map(st => st.workId)).toEqual([newId]);
    expect(store.studyFor('alice').states.find(st => st.workId === a.id)).toMatchObject({ visibility: 'private', systemList: 'ready' });
    expect((await repo.getTopicPageData('split-topic', null))?.items).toEqual([]);
    const lookup = await repo.resolveWorkKey('steam:123');
    expect(lookup?.canonicalKey).toBe(newId);
    expect(await context('alice', a.id, [newId])).toMatchObject({ lockedWorkIds: [newId] });
    const app = createWebApp({ repo, defaultUserHandle: 'alice', allowLiveFetch: false });
    const post = (route: string, input: unknown) => app.request(`/@alice/works/${a.id}/${route}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(input),
    });
    expect((await post('merge', { otherWorkId: newId, primaryWorkId: a.id })).status).toBe(409);
    expect((await post('sources', { sourceInput: 'steam:123' })).status).toBe(409);
  });
});
