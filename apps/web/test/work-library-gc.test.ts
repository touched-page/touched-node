import { expect, it } from 'vitest';
import { createWebApp } from '../src/index.js';

it('GCs manual and unverified work entries in memory while keeping the dormant verified ID reusable', async () => {
  const handle = 'lin';
  const app = createWebApp({ defaultUserHandle: handle, allowLiveFetch: false });
  for (const [title, sourceUrl] of [
    ['Memory GC Manual', undefined],
    ['Memory GC Unverified', 'https://library-gc.example/memory'],
  ] as const) {
    const result = await app.repo.createOrResolveWorkAndMark(handle, { title, sourceUrl, allowLiveFetch: false, justNowLabel: '' });
    if (result.kind !== 'ok') throw new Error(JSON.stringify(result));
    expect(result.work.sourceRefs).toHaveLength(1);
    await app.repo.deleteWorkFromLibrary(handle, result.work.id);
    expect(app.store.state.works[result.work.id]).toBeUndefined();
    expect(await app.repo.resolveWorkKey(result.work.id)).toBeNull();
    expect((await app.request(`/works/${result.work.id}`)).status).toBe(404);
  }

  const title = 'Memory Verified Revival';
  const materialize = () => app.request('/works/catalog-materialize', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      namespace: 'steam', externalId: '832953', title, mediaType: 'game',
      canonicalUrl: 'https://store.steampowered.com/app/832953/',
    }),
  });
  const first = await materialize();
  expect(first.status).toBe(200);
  const { publicId } = await first.json() as { publicId: string };
  expect(await app.repo.searchWorks(title, { viewerHandle: handle })).toHaveLength(1);
  await app.repo.deleteWorkFromLibrary(handle, publicId);
  expect(await app.repo.searchWorks(title, { viewerHandle: handle })).toEqual([]);
  expect(await app.repo.searchWorks(title)).toEqual([]);
  expect((await app.request(`/works/${publicId}`)).status).toBe(200);
  const revived = await materialize();
  expect(revived.status).toBe(200);
  expect(await revived.json()).toMatchObject({ publicId, created: false, inLibrary: true });
  expect(await app.repo.searchWorks(title, { viewerHandle: handle })).toHaveLength(1);
});

it('retains an unverified memory merge target for its inbound redirect', async () => {
  const handle = 'lin';
  const app = createWebApp({ defaultUserHandle: handle, allowLiveFetch: false });
  const primary = await app.repo.createOrResolveWorkAndMark(handle, { title: 'Memory GC Primary', justNowLabel: '' });
  const secondary = await app.repo.createOrResolveWorkAndMark(handle, {
    title: 'Memory GC Secondary', sourceUrl: 'https://library-gc.example/redirect', allowLiveFetch: false, justNowLabel: '',
  });
  if (primary.kind !== 'ok' || secondary.kind !== 'ok') throw new Error('Could not seed works');
  const ref = secondary.work.sourceRefs[0];
  expect(await app.repo.linkWorkSource(handle, primary.work.id, {
    namespace: ref.namespace, externalId: ref.externalId, canonicalUrl: ref.canonicalUrl,
  })).toMatchObject({ ok: true, status: 'merged' });

  await app.repo.deleteWorkFromLibrary(handle, secondary.work.id);
  expect(await app.repo.searchWorks('Memory GC Primary', { viewerHandle: handle })).toHaveLength(1);
  await app.repo.deleteWorkFromLibrary(handle, primary.work.id);
  expect(await app.repo.searchWorks('Memory GC Primary', { viewerHandle: handle })).toEqual([]);
  expect((await app.request(`/works/${secondary.work.id}`)).status).toBe(301);
  expect((await app.request(`/works/${primary.work.id}`)).status).toBe(200);
});

it('retains a memory merge endpoint with no inbound redirect while undo is still active', async () => {
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  const bob = 'gc_memory_bob';
  app.store.registerStudy({ handle: bob, displayName: 'Bob', email: 'gc-memory-bob@gmail.com' });
  const add = (handle: string, title: string) => app.repo.createOrResolveWorkAndMark(handle, { title, justNowLabel: '' });
  const primary = await add('lin', 'Memory Undo Primary');
  const secondary = await add('lin', 'Memory Undo Secondary');
  if (primary.kind !== 'ok' || secondary.kind !== 'ok') throw new Error('Could not seed works');
  const shared = await app.repo.markWorkFromWeb(bob, secondary.work.id, {
    status: '',
    systemList: 'ready',
    rating: undefined,
    note: '',
    tags: [],
    topicTitle: '',
    topicScore: undefined,
    topicNote: '',
    visibility: 'public',
    allowComments: true,
    justNowLabel: '',
  });
  expect(shared.kind).toBe('ok');
  expect(await app.repo.mutateWorkMerge?.('lin', primary.work.id, {
    kind: 'merge', otherWorkId: secondary.work.id, primaryWorkId: primary.work.id,
  })).toMatchObject({ ok: true, pending: true });

  await app.repo.deleteWorkFromLibrary(bob, secondary.work.id);
  expect(await app.repo.searchWorks('Memory Undo Secondary', { viewerHandle: bob })).toEqual([]);
  expect(await app.repo.resolveWorkKey(secondary.work.id)).toMatchObject({ matchedVia: 'canonical' });
});

it('preserves a manual work identity for a different user’s private memory mute', async () => {
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  const bob = 'gc_mute_bob';
  app.store.registerStudy({ handle: bob, displayName: 'Bob', email: 'gc-mute-bob@gmail.com' });
  const result = await app.repo.createOrResolveWorkAndMark('lin', { title: 'Memory Muted Manual', justNowLabel: '' });
  if (result.kind !== 'ok') throw new Error(JSON.stringify(result));
  const id = result.work.id;
  const created = await app.repo.addUserMute(bob, { targetType: 'work', workId: id });
  if (!created.ok) throw new Error(JSON.stringify(created));
  expect(created.mute.sourceKeys).toEqual([`web:${id}`]);
  await app.repo.deleteWorkFromLibrary('lin', id);
  expect((await app.repo.getUserMutes(bob)).mutedWorks).toEqual([created.mute]);
  expect(await app.repo.resolveWorkKey(id)).toMatchObject({ canonicalKey: id });
  expect(await app.repo.searchWorks('Memory Muted Manual')).toEqual([]);
});
