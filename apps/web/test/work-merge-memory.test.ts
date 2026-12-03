import { Window } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import { renderWorkEditMergeScript } from '../src/client/work-edit-merge.js';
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

  it('keeps and re-anchors the original state when splitting a linked work without a snapshot', async () => {
    const { store, repo, a, mutate, context, mark } = await setup();
    await mark('alice', a, 5, 'original review', 'private');
    const owner = store.studyFor('alice');
    const original = structuredClone(owner.states[0]);
    const detachedSource = a.sourceRefs[0];
    owner.topics.push({
      id: 'split-topic', title: 'Split topic', description: '', items: [{
        workId: a.id, workTitle: a.primaryTitle, category: 'game', globalRating: 5, topicScore: 3, contextNote: 'kept private',
      }],
    });
    const link = await repo.linkWorkSource('alice', a.id, { sourceInput: 'bangumi:456' });
    if (!link.ok || link.status !== 'linked' || !link.sourceRef) throw new Error('Expected linked source');
    const save = vi.spyOn(store, 'save').mockImplementationOnce(() => {
      expect(owner.states).toHaveLength(2);
      expect(store.state.works[owner.states[1].workId]).toBeDefined();
    });
    const pending = mutate('alice', a.id, { kind: 'split', sourceRefId: detachedSource.id });
    expect(save).toHaveBeenCalledTimes(1);
    const split = await pending;
    expect(split).toMatchObject({ ok: true, stateMoved: false, workId: expect.any(String) });
    if (!split.ok || !split.workId) throw new Error('Expected split');
    const newId = split.workId;
    expect(owner.states).toEqual([
      { ...original, workUrl: link.sourceRef.canonicalUrl },
      {
        id: expect.not.stringMatching(original.id), workId: newId, workTitle: detachedSource.extractedTitle,
        category: a.category, subtype: a.subtype, systemList: 'ready', visibility: 'public',
        workUrl: detachedSource.canonicalUrl, discussUrl: `/works/${newId}`, summaryNote: '', status: '',
        reconsumeCount: 0, updatedAt: expect.any(String),
      },
    ]);
    const space = await repo.getSpacePageData('alice', 'alice');
    expect(space?.study.states.map(st => st.workId)).toEqual(expect.arrayContaining([a.id, newId]));
    expect((await repo.searchWorks('Title for primary', { viewerHandle: 'alice' })).map(w => w.id).sort())
      .toEqual([a.id, newId].sort());
    expect((await repo.getTopicPageData('split-topic', null))?.items).toEqual([]);
    expect(await repo.resolveWorkKey('steam:123')).toEqual({ matchedVia: 'alias', canonicalKey: newId });
    expect(await repo.resolveWorkKey('bangumi:456')).toEqual({ matchedVia: 'alias', canonicalKey: a.id });
    expect((await repo.findWorkBySourceUrl(detachedSource.canonicalUrl))?.id).toBe(newId);
    expect(await context('alice', a.id, [newId])).toMatchObject({ duplicateDismissedWorkIds: [newId], lockedWorkIds: [] });
    expect(await context('bob', a.id, [newId])).toMatchObject({ duplicateDismissedWorkIds: [], lockedWorkIds: [] });
    const app = createWebApp({ repo, defaultUserHandle: 'alice', allowLiveFetch: false });
    const post = (route: string, input: unknown) => app.request(`/@alice/works/${a.id}/${route}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(input),
    });
    expect((await post('sources', { sourceInput: 'steam:123' })).status).toBe(409);
  });

  it('finds a split work through manual editor search and allows an explicit re-merge', async () => {
    const { repo, a, b, mutate, context, mark } = await setup();
    await mark('alice', a, 5);
    await mark('alice', b, 2);
    const ref = b.sourceRefs[0];
    await mutate('alice', a.id, { kind: 'merge', otherWorkId: b.id, primaryWorkId: a.id });
    const split = await mutate('alice', a.id, { kind: 'split', sourceRefId: ref.id });
    if (!split.ok || !split.workId) throw new Error('Expected split');
    const id = split.workId;
    expect(await context('alice', a.id, [id])).toMatchObject({ duplicateDismissedWorkIds: [id], lockedWorkIds: [] });

    const app = createWebApp({ repo, defaultUserHandle: 'alice', allowLiveFetch: false });
    const base = `/@alice/works/${a.id}`;
    const editor = await app.request(`${base}/edit?tab=media`);
    expect(editor.status).toBe(200);
    const win = new Window({ url: `https://touched.page${base}/edit?tab=media`, settings: { disableJavaScriptEvaluation: true, disableCSSFileLoading: true } });
    try {
      win.document.write(await editor.text());
      new Function('window', 'document', 'location', 'fetch', 'showToast', renderWorkEditMergeScript())(
        win, win.document, win.location, vi.fn(), vi.fn(),
      );
      expect(win.document.querySelector(`[data-merge-suggestion="${id}"]`)).toBeNull();
      win.document.querySelector<import('happy-dom').HTMLElement>('[data-merge-search]')!.click();
      const input = win.document.querySelector<import('happy-dom').HTMLInputElement>('[data-merge-search-input]')!;
      await vi.waitFor(() => expect(win.document.activeElement).toBe(input));
      input.value = ref.extractedTitle!;
      input.dispatchEvent(new win.Event('input', { bubbles: true }));
      const found = win.document.querySelector(`[data-merge-results] [data-merge-pick="${id}"]`);
      expect(found).not.toBeNull();
      const response = await app.request(`${base}/merge`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ otherWorkId: found!.getAttribute('data-merge-pick'), primaryWorkId: a.id }),
      });
      expect(response.status).toBe(200);
      const result = await response.json() as { revisionId: string; mergedWorkId: string };
      expect(result.mergedWorkId).toBe(a.id);
      expect(await repo.resolveWorkKey(id)).toEqual({ matchedVia: 'merged', canonicalKey: a.id });
      expect(await mutate('alice', a.id, { kind: 'undo', revisionId: result.revisionId })).toMatchObject({ ok: true });
      expect(await context('alice', a.id, [id])).toMatchObject({ duplicateDismissedWorkIds: [], lockedWorkIds: [] });
    } finally {
      await win.happyDOM.close();
    }
  });

  it('restores the pre-merge secondary metadata once without changing the current primary state', async () => {
    const { store, repo, a, b, mutate, mark } = await setup();
    await mark('alice', a, 5, 'primary note');
    await mark('alice', b, 2, 'secondary note', 'private');
    const owner = store.studyFor('alice');
    const secondary = owner.states.find(st => st.workId === b.id)!;
    Object.assign(secondary, {
      statusText: 'Paused after chapter two', partContext: 'Chapter 2', language: 'ja', reconsumeCount: 3,
      tierOrder: 2, sortTitle: 'Secondary sort', customTitle: 'My secondary title', customCategory: 'book',
      customNsfw: true, customCoverUrl: 'https://example.com/cover', customBackdropUrl: 'https://example.com/backdrop',
    });
    const before = structuredClone(secondary);
    const extra = await repo.linkWorkSource('alice', b.id, { sourceInput: 'steam:789' });
    if (!extra.ok || extra.status !== 'linked' || !extra.sourceRef) throw new Error('Expected linked source');
    const source = b.sourceRefs[0];
    const merged = await mutate('alice', a.id, { kind: 'merge', otherWorkId: b.id, primaryWorkId: a.id, reviewChoice: 'primary' });
    if (!merged.ok || !merged.revisionId) throw new Error('Expected revision');
    const current = owner.states.find(st => st.workId === a.id)!;
    current.summaryNote = 'primary note saved after merge';
    const primaryBefore = structuredClone(current);
    const split = await mutate('alice', a.id, { kind: 'split', sourceRefId: source.id });
    if (!split.ok || !split.workId) throw new Error('Expected split');
    expect(split.stateMoved).toBe(false);
    const detached = owner.states.find(st => st.workId === split.workId)!;
    expect(detached.id).not.toBe(before.id);
    expect(detached.id).not.toBe(current.id);
    expect(detached).toEqual({
      ...before, id: detached.id, workId: split.workId, workTitle: source.extractedTitle,
      workUrl: source.canonicalUrl, discussUrl: `/works/${split.workId}`,
    });
    expect(owner.states.find(st => st.workId === a.id)).toEqual(primaryBefore);
    const space = await repo.getSpacePageData('alice', 'alice');
    expect(space?.study.states).toEqual(expect.arrayContaining([primaryBefore, detached]));
    expect((await repo.searchWorks(a.primaryTitle, { viewerHandle: 'alice' })).map(w => w.id)).toContain(a.id);
    expect((await repo.searchWorks(source.extractedTitle!, { viewerHandle: 'alice' })).map(w => w.id)).toContain(split.workId);
    expect(await repo.resolveWorkKey('steam:123')).toEqual({ matchedVia: 'alias', canonicalKey: a.id });
    expect(await repo.resolveWorkKey('bangumi:123')).toEqual({ matchedVia: 'alias', canonicalKey: split.workId });
    expect(await mutate('alice', a.id, { kind: 'undo', revisionId: merged.revisionId })).toMatchObject({ ok: false, status: 409 });

    const secondSplit = await mutate('alice', a.id, { kind: 'split', sourceRefId: extra.sourceRef.id });
    if (!secondSplit.ok || !secondSplit.workId) throw new Error('Expected second split');
    expect(owner.states.find(st => st.workId === secondSplit.workId)).toMatchObject({
      summaryNote: '', systemList: 'ready', visibility: 'public',
    });
    expect(owner.states.find(st => st.workId === secondSplit.workId)?.rating).toBeUndefined();
  });

  it('ignores an undone revision even if legacy source linking later merges the same pair', async () => {
    const { store, repo, a, b, mutate, mark } = await setup();
    await mark('alice', a, 5);
    await mark('alice', b, 2, 'do not restore this from the undone revision');
    const merged = await mutate('alice', a.id, { kind: 'merge', otherWorkId: b.id, primaryWorkId: a.id });
    if (!merged.ok || !merged.revisionId) throw new Error('Expected revision');
    expect(await mutate('alice', a.id, { kind: 'undo', revisionId: merged.revisionId })).toMatchObject({ ok: true });
    expect(await repo.linkWorkSource('alice', a.id, { sourceInput: 'bangumi:123' })).toMatchObject({
      ok: true, status: 'merged', mergedWorkId: b.id,
    });
    const split = await mutate('alice', a.id, { kind: 'split', sourceRefId: b.sourceRefs[0].id });
    if (!split.ok || !split.workId) throw new Error('Expected split');
    const detached = store.studyFor('alice').states.find(st => st.workId === split.workId);
    expect(detached).toMatchObject({ systemList: 'ready', summaryNote: '' });
    expect(detached?.rating).toBeUndefined();
  });

  it.each(['manual', 'unverified'] as const)('re-anchors to a remaining %s source', async kind => {
    const { store, repo, a, mutate, mark } = await setup();
    await mark('alice', a, 3, 'keep this');
    const workUrl = kind === 'manual' ? `/works/${a.id}` : 'https://example.com/works/123';
    a.sourceRefs.push({
      id: 'fallback', workId: a.id, namespace: 'web', externalId: a.id, canonicalUrl: workUrl, label: 'Web',
      extractedTitle: a.primaryTitle,
    });
    expect(await mutate('alice', a.id, { kind: 'split', sourceRefId: a.sourceRefs[0].id })).toMatchObject({
      ok: true, stateMoved: false,
    });
    expect(store.studyFor('alice').states.find(st => st.workId === a.id)).toMatchObject({
      workUrl, summaryNote: 'keep this', rating: 3,
    });
    expect((await repo.searchWorks(a.primaryTitle, { viewerHandle: 'alice' })).map(w => w.id)).toContain(a.id);
  });

  it.each(['public', 'unlisted'] as const)('does not expose hidden context in a %s topic', async visibility => {
    const { store, repo, a, mutate, mark } = await setup();
    await mark('alice', a, 5, 'hidden review', visibility === 'public' ? 'private' : 'public');
    const owner = store.studyFor('alice');
    if (visibility === 'unlisted') owner.states[0].systemList = 'archive';
    const source = a.sourceRefs[0];
    await repo.linkWorkSource('alice', a.id, { sourceInput: 'bangumi:456' });
    owner.topics.push({
      id: 'hidden-topic', title: 'Hidden topic context', description: '', visibility, items: [{
        workId: a.id, sourceRefId: source.id, workTitle: a.primaryTitle, category: a.category,
        globalRating: 5, topicScore: 3, contextNote: 'hidden context',
      }],
    });
    const before = structuredClone(owner);
    const action = { kind: 'split', sourceRefId: source.id } as const;
    expect(await mutate('alice', a.id, action)).toEqual({ ok: false, status: 409, error: 'split_topic_privacy_conflict' });
    expect(owner).toEqual(before);
    expect(await repo.resolveWorkKey('steam:123')).toEqual({ matchedVia: 'alias', canonicalKey: a.id });
    expect((await repo.getTopicPageData('hidden-topic', null))?.items).toEqual([]);

    if (visibility === 'public') {
      await repo.updateUserPreferences('alice', { defaultWorkVisibility: 'private' });
    } else {
      store.profileFor('alice').canPublishPublicly = false;
    }
    const split = await mutate('alice', a.id, action);
    if (!split.ok || !split.workId) throw new Error('Expected private split');
    expect(owner.states.find(st => st.workId === split.workId)).toMatchObject({ systemList: 'ready', visibility: 'private' });
    expect((await repo.getTopicPageData('hidden-topic', null))?.items).toEqual([]);
  });
});
