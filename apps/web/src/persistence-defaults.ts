import { readFileSync } from 'node:fs';
import { DEMO_STUDY_LIN, DEMO_OTHER_STUDIES, DEMO_WORKS, DISCOVER_IMPRESSIONS } from './data.js';
import type { WebPersistentState } from './persistence.js';
import { resolveArticleLinkedWorks, unquoteCorruptedText } from './persistence-net.js';
export function initialWebState(persistFilePath?: string, options?: { seedDemo?: boolean }) {
  const makeSeedStudy = (works: Record<string, import('./data.js').DemoWork>) => (handle: string, displayName: string, languages: string[]) => {
    const footprints = [...new Map(Object.values(works).flatMap(work => work.impressions).filter(fp => fp.userHandle === handle).map(fp => [fp.id, fp])).values()];
    const articles = Object.values(works).flatMap(work => work.articles).filter(article => article.userHandle === handle);
    return {
      handle,
      displayName,
      bio: handle === 'haruka' ? '物語の余韻と、日々の小さな発見。' : '在这里留下自己的作品与文字。',
      aboutMe: '',
      blogUrl: handle === 'haruka' ? 'https://haruka-room.jp' : '',
      feedUrl: '',
      domainVerified: false,
      snapshotGeneratedAt: new Date().toISOString(),
      preferredLanguages: languages,
      followingHandles: [],
      states: [],
      topics: [],
      footprints,
      articles,
    };
  };
  if (options?.seedDemo === false) {
    const empty: WebPersistentState = {
      study: undefined as unknown as WebPersistentState['study'],
      studiesByHandle: {},
      profilesByHandle: {},
      sessionsByToken: {},
      works: {},
      discoverImpressions: [],
      userEmail: '',
      rssUrl: '',
      checkinDays: [],
      apiKeys: [],
      rssSyncLogs: [],
      reviewLikes: {},
      articleLikes: {},
    };
    if (persistFilePath) {
      try {
        const loaded = JSON.parse(readFileSync(persistFilePath, 'utf8')) as Partial<WebPersistentState>;
        Object.assign(empty, loaded, {
          works: loaded.works ?? {},
          studiesByHandle: loaded.studiesByHandle ?? {},
          profilesByHandle: loaded.profilesByHandle ?? {},
          sessionsByToken: loaded.sessionsByToken ?? {},
          discoverImpressions: loaded.discoverImpressions ?? [],
        });
      } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    }
    return { state: empty, seedStudy: makeSeedStudy(empty.works) };
  }
  const defaults: WebPersistentState = structuredClone({ study: DEMO_STUDY_LIN, studiesByHandle: {}, profilesByHandle: {}, sessionsByToken: {}, works: DEMO_WORKS, discoverImpressions: DISCOVER_IMPRESSIONS,
    userEmail: 'lin@gmail.com', rssUrl: 'https://lin-notes.me/feed.xml',
    checkinDays: Array.from({ length: 96 }, (_, i) => new Date(Date.now() - (96 - i) * 86400000).toISOString().slice(0, 10)),
    apiKeys: [{ id: 'key-1', name: 'Chrome 随手记插件', keyPrefix: 'tp_live_9f8a...3c1d', scopes: ['write:log', 'read:shelf'], createdAt: '2026-10-12' }],
    rssSyncLogs: [{ id: 'rss-1', syncedAt: '2026-11-04', feedUrl: 'https://lin-notes.me/feed.xml', articlesSynced: 1, cardsSynced: 1, status: 'ok', message: '同步完成' }],
    reviewLikes: {},
    articleLikes: {},
  });
  let state = defaults;
  if (persistFilePath) {
    try {
      const loaded = JSON.parse(readFileSync(persistFilePath, 'utf8')) as Partial<WebPersistentState>;
      state = { ...defaults, ...loaded, study: { ...defaults.study, ...loaded.study }, works: { ...defaults.works, ...loaded.works }, studiesByHandle: loaded.studiesByHandle ?? {}, profilesByHandle: loaded.profilesByHandle ?? {} };
    } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  state.studiesByHandle.lin = state.study;
  if (state.studiesByHandle.lin && !state.studiesByHandle.lin.states.some(st => st.rating === 5)) {
    for (const st of state.studiesByHandle.lin.states) {
      const seed = DEMO_STUDY_LIN.states.find(item => item.workId === st.workId);
      if (seed && !st.systemList) st.rating = seed.rating;
    }
  }
  state.profilesByHandle.lin ??= { email: state.userEmail, rssUrl: state.rssUrl, rssSyncMode: 'all', checkinDays: state.checkinDays, hasHighWeightOAuth: false, apiKeys: state.apiKeys, rssSyncLogs: state.rssSyncLogs };
  const seedStudy = makeSeedStudy(state.works);
  for (const [handle, name, days] of [['haruka', '遥 (Haruka)', 12], ['seoyeon', '서연 (Seoyeon)', 42], ['newbie', '初来者 (Newbie)', 1], ['chen', '陈默', 32], ['claire', 'Claire', 35]] as const) {
    const fixture = structuredClone(DEMO_OTHER_STUDIES[handle]);
    const existing = state.studiesByHandle[handle];
    state.studiesByHandle[handle] ??= fixture;
    if (existing) {
      existing.states.push(...fixture.states.filter(st => !existing.states.some(saved => saved.workId === st.workId)));
      existing.footprints.push(...fixture.footprints.filter(fp => !existing.footprints.some(saved => saved.workId === fp.workId)));
      existing.articles.push(...fixture.articles.filter(a => !existing.articles.some(saved => (saved.id === 'art-disco-2' ? 'art-disco-ja' : saved.id) === a.id)));
      if (!existing.blogUrl && fixture.blogUrl) existing.blogUrl = fixture.blogUrl;
    }
    state.profilesByHandle[handle] ??= { email: `${handle}@outlook.com`, rssUrl: '', rssSyncMode: 'all', checkinDays: state.checkinDays.slice(-days), hasHighWeightOAuth: handle === 'haruka', apiKeys: [], rssSyncLogs: [] };
  }
  for (const profile of Object.values(state.profilesByHandle)) profile.rssSyncMode ??= 'all';
  for (const work of Object.values(state.works)) {
    work.primaryTitle = unquoteCorruptedText(work.primaryTitle);
    work.creatorText = unquoteCorruptedText(work.creatorText);
    // Migrate an old demo binding which reused Disco's identity for an unrelated game.
    if (work.id === '13-sentinels') work.sourceRefs = work.sourceRefs.filter(ref => !(ref.namespace === 'bangumi' && ref.externalId === '292970'));
    if (work.id === 'invisible-cities' && work.coverUrl?.includes('s1074291')) Object.assign(work, { coverUrl: DEMO_WORKS['invisible-cities'].coverUrl, backdropUrl: DEMO_WORKS['invisible-cities'].backdropUrl });
    work.titlesI18n = { ...DEMO_WORKS[work.id]?.titlesI18n, ...work.titlesI18n };
    work.coverUrl ||= DEMO_WORKS[work.id]?.coverUrl;
    work.backdropUrl ||= DEMO_WORKS[work.id]?.backdropUrl || work.coverUrl;
    if (!work.sourceRefs?.length && DEMO_WORKS[work.id]?.sourceRefs?.length) work.sourceRefs = structuredClone(DEMO_WORKS[work.id].sourceRefs);
  }
  const korean = structuredClone(DISCOVER_IMPRESSIONS.find(fp => fp.id === 'fp-disco-ko-1')!);
  if (!state.works['disco-elysium'].impressions.some(fp => fp.id === korean.id)) state.works['disco-elysium'].impressions.push(korean);
  if (!state.discoverImpressions.some(fp => fp.id === korean.id)) state.discoverImpressions.push(korean);
  for (const study of Object.values(state.studiesByHandle)) {
    for (const st of study.states) {
      st.workTitle = unquoteCorruptedText(st.workTitle);
      st.tags ??= (state.works[st.workId]?.topicTags ?? []).slice(0, 5);
    }
    for (const article of study.articles) {
      for (const work of resolveArticleLinkedWorks(state.works, article.contentMarkdown || '', article.workId)) {
        if (!work.articles.some(saved => saved.id === article.id)) work.articles.push(article);
      }
    }
    for (const log of study.footprints) {
      const work = state.works[log.workId];
      if (work && !work.impressions.some(saved => saved.id === log.id)) work.impressions.push(log);
    }
  }
  // Older on-disk demo snapshots gain essay bodies without replacing user edits.
  const seededArticles = [...DEMO_STUDY_LIN.articles, ...Object.values(DEMO_WORKS).flatMap(work => work.articles)];
  const articleAliases: Record<string, string> = { 'art-disco-2': 'art-disco-ja', 'art-calvino-1': 'art-cities-1' };
  for (const article of [...Object.values(state.studiesByHandle).flatMap(study => study.articles), ...Object.values(state.works).flatMap(work => work.articles)]) {
    const seed = seededArticles.find(item => item.id === (articleAliases[article.id] ?? article.id));
    if (seed && !article.contentMarkdown) { article.contentMarkdown = seed.contentMarkdown; article.readingMinutes ??= seed.readingMinutes; }
    if (seed?.id === 'art-cities-1') article.summary = seed.summary;
    if (seed?.id === 'art-disco-1') article.displayMode = 'full_text';
  }
  return { state, seedStudy };
}
