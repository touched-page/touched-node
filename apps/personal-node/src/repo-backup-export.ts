import {
  TOUCHED_BACKUP_VERSION,
  type TouchedSystemList,
} from '@touched/shared/protocol';
import {
  getSystemList,
  isQualifyingReviewState,
  normalizeIsoTimestamp,
  normalizeTopicVisibility,
} from '@touched/web';
import type { PersonalNodeDb } from './db.js';
import { loadFullSnapshot } from './repo-loader.js';
import { computeActiveDays, normalizeCategory, safeJsonParse, type WorkRow } from './repo-types.js';

export async function exportBackupV1(
  db: PersonalNodeDb,
  opts: { useCloudPublicId?: boolean } = {},
) {
  const snap = await loadFullSnapshot(db);
  const workPubKey = (row: WorkRow) => (opts.useCloudPublicId && row.cloud_public_id ? row.cloud_public_id : row.public_id);
  const pubKeyByInternal = new Map(snap.workRows.map(w => [w.id, workPubKey(w)]));

  const works = snap.workRows.map(w => ({
    publicId: workPubKey(w),
    primaryTitle: w.primary_title,
    isNsfw: Boolean(w.is_nsfw),
    titlesI18n: safeJsonParse<Record<string, string[]>>(w.titles_i18n_json, {}),
    category: normalizeCategory(w.category),
    subtype: w.subtype ?? null,
    creator: w.creator ?? null,
    releaseYear: w.release_year ?? null,
    coverUrl: w.cover_url ?? null,
    backdropUrl: w.backdrop_url ?? null,
    sourceRefs: (snap.refsByWorkId.get(w.id) ?? []).map(ref => ({
      namespace: ref.namespace,
      externalId: ref.external_id,
      canonicalUrl: ref.canonical_url,
      extractedTitle: ref.extracted_title || w.primary_title,
      label: ref.label || ref.namespace,
    })),
  }));

  const tagMap = new Map<string, Set<string>>();
  const states = snap.stateRows.flatMap(st => {
    const pubId = pubKeyByInternal.get(st.work_id);
    if (!pubId) return [];
    const refs = snap.refsByWorkId.get(st.work_id) ?? [];
    const primaryRef = refs.find(r => r.id === st.primary_source_ref_id) ?? refs[0];
    const cleanTags = safeJsonParse<string[]>(st.tags_json, []).filter(Boolean);
    for (const tag of cleanTags) {
      const set = tagMap.get(tag) ?? new Set<string>();
      set.add(pubId);
      tagMap.set(tag, set);
    }
    return [
      {
        workPublicId: pubId,
        primarySource: primaryRef ? { namespace: primaryRef.namespace, externalId: primaryRef.external_id } : null,
        systemList: st.system_list as TouchedSystemList,
        rating: st.rating ?? null,
        statusText: st.status_text || '',
        summaryNote: st.summary_note || '',
        tags: cleanTags,
        tierOrder: st.tier_order ?? 0,
        sortTitle: st.sort_title ?? null,
        customTitle: st.custom_title ?? null,
        customCategory: st.custom_category ? normalizeCategory(st.custom_category) : null,
        customSubtype: st.custom_subtype ?? null,
        customCreator: st.custom_creator ?? null,
        customReleaseYear: typeof st.custom_release_year === 'number' ? st.custom_release_year : null,
        customNsfw: typeof st.custom_nsfw === 'boolean' ? st.custom_nsfw : null,
        customCoverUrl: st.custom_cover_url ?? null,
        customBackdropUrl: st.custom_backdrop_url ?? null,
        language: st.language || 'zh',
        visibility: (st.visibility === 'private' ? 'private' : 'public') as 'public' | 'private',
        allowComments: Boolean(st.allow_comments),
        reconsumeCount: st.reconsume_count ?? 0,
        updatedAt: normalizeIsoTimestamp(st.updated_at),
      },
    ];
  });

  const itemsByTopic = new Map<string, typeof snap.topicItemRows>();
  for (const item of snap.topicItemRows) {
    const list = itemsByTopic.get(item.topic_id) ?? [];
    list.push(item);
    itemsByTopic.set(item.topic_id, list);
  }
  const topics = snap.topicRows.map(tp => ({
    slug: tp.slug ?? null,
    title: tp.title,
    description: tp.description || '',
    tierLabels: safeJsonParse<Record<string, string> | null>(tp.tier_labels_json, null),
    visibility: normalizeTopicVisibility(tp.visibility),
    allowComments: Boolean(tp.allow_comments),
    sortOrder: tp.sort_order ?? 0,
    items: (itemsByTopic.get(tp.id) ?? []).flatMap((item, idx) => {
      const pubId = pubKeyByInternal.get(item.work_id);
      if (!pubId) return [];
      const sources = (snap.refsByWorkId.get(item.work_id) ?? []).map(r => ({
        namespace: r.namespace,
        externalId: r.external_id,
      }));
      return [{ workPublicId: pubId, sources, contextNote: item.context_note || '', topicScore: item.topic_score ?? null, position: item.position ?? idx }];
    }),
  }));

  const tags = [...tagMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, set]) => ({ name, workPublicIds: [...set] }));

  const linksByArt = new Map<string, string[]>();
  for (const l of snap.articleWorkRows) {
    const list = linksByArt.get(l.article_id) ?? [];
    list.push(l.work_id);
    linksByArt.set(l.article_id, list);
  }
  const articles = snap.articleRows.map(art => {
    const internalIds = linksByArt.get(art.id) ?? [];
    const workPublicIds: string[] = [];
    const workSources: Array<{ workPublicId: string; namespace: string; externalId: string }> = [];
    for (const wid of internalIds) {
      const pubId = pubKeyByInternal.get(wid);
      if (!pubId) continue;
      if (!workPublicIds.includes(pubId)) workPublicIds.push(pubId);
      const ref = (snap.refsByWorkId.get(wid) ?? [])[0];
      if (ref) workSources.push({ workPublicId: pubId, namespace: ref.namespace, externalId: ref.external_id });
    }
    return {
      slug: art.slug ?? null,
      title: art.title,
      isNsfw: Boolean(art.is_nsfw),
      summary: art.summary || '',
      contentMarkdown: art.content_markdown || '',
      displayMode: (art.display_mode === 'title_only' || art.display_mode === 'summary' ? art.display_mode : 'full_text') as 'title_only' | 'summary' | 'full_text',
      language: art.language || 'zh',
      visibility: (art.visibility === 'private' ? 'private' : 'public') as 'public' | 'private',
      allowComments: Boolean(art.allow_comments),
      originalUrl: art.original_url ?? null,
      workPublicIds,
      workSources,
      publishedAt: normalizeIsoTimestamp(art.published_at),
      updatedAt: normalizeIsoTimestamp(art.updated_at),
    };
  });

  return {
    format: TOUCHED_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    profile: {
      handle: snap.owner.handle,
      displayName: snap.owner.displayName,
      bio: snap.owner.bio,
      avatarUrl: snap.owner.avatarUrl,
      blogUrl: snap.owner.blogUrl,
      blogUrlPublic: snap.owner.blogUrlPublic,
      nodeUrl: snap.owner.nodeUrl,
      nodeUrlPublic: snap.owner.nodeUrlPublic,
      tierLabels: snap.owner.tierLabels ?? null,
      personalizationEnabled: snap.owner.personalizationEnabled,
      nsfwMode: snap.owner.nsfwMode,
      defaultWorkVisibility: snap.owner.defaultWorkVisibility,
      updatedAt: snap.owner.updatedAt,
    },
    works,
    states,
    topics,
    tags,
    articles,
    following: [],
    mutes: [],
  };
}

export async function applyCloudPublicIds(db: PersonalNodeDb, mapping: Record<string, string>): Promise<number> {
  const entries = Object.entries(mapping).filter(([k, v]) => Boolean(k?.trim() && v?.trim()));
  if (!entries.length) return 0;
  const updatedIds = new Set<string>();
  await db.transaction(async tx => {
    for (const [key, cloudId] of entries) {
      if (key.includes(':')) {
        const idx = key.indexOf(':');
        const ns = key.slice(0, idx);
        const ext = key.slice(idx + 1);
        const rows = await tx.queryAll<{ id: string }>(
          `UPDATE works SET cloud_public_id = $1
           WHERE id IN (SELECT work_id FROM source_refs WHERE LOWER(namespace) = LOWER($2) AND external_id = $3)
           RETURNING id`,
          [cloudId, ns, ext],
        );
        for (const r of rows) updatedIds.add(r.id);
      } else {
        const rows = await tx.queryAll<{ id: string }>(
          `UPDATE works SET cloud_public_id = $1 WHERE public_id = $2 OR id = $2 OR cloud_public_id = $2 RETURNING id`,
          [cloudId, key],
        );
        for (const r of rows) updatedIds.add(r.id);
      }
    }
  });
  return updatedIds.size;
}

export async function buildExtensionSpaceSnapshot(db: PersonalNodeDb) {
  const snap = await loadFullSnapshot(db);
  const activeDays = computeActiveDays(snap.study.states, snap.articles);
  const worksPayload = snap.study.states.map(st => {
    const work = snap.worksMap[st.workId];
    return {
      id: st.workId,
      slug: st.workId,
      stateId: st.id,
      workTitle: work?.primaryTitle || st.workTitle,
      ...(work?.titlesI18n && Object.keys(work.titlesI18n).length > 0 ? { titlesI18n: work.titlesI18n } : {}),
      ...(st.workUrl ? { workUrl: st.workUrl } : {}),
      ...(st.customTitle ? { customTitle: st.customTitle } : {}),
      ...(st.customCategory ? { customCategory: st.customCategory } : {}),
      ...(st.customSubtype ? { customSubtype: st.customSubtype } : {}),
      ...(st.customCreator ? { customCreator: st.customCreator } : {}),
      ...(typeof st.customReleaseYear === 'number' ? { customReleaseYear: st.customReleaseYear } : {}),
      ...(typeof st.customNsfw === 'boolean' ? { customNsfw: st.customNsfw } : {}),
      ...(st.customCoverUrl || work?.coverUrl ? { coverUrl: st.customCoverUrl || work?.coverUrl } : {}),
      ...(st.customBackdropUrl || work?.backdropUrl ? { backdropUrl: st.customBackdropUrl || work?.backdropUrl } : {}),
      isNsfw: Boolean(work?.isNsfw),
      category: st.category,
      mediaType: work?.subtype || st.category,
      ...(work?.subtype ? { subtype: work.subtype } : {}),
      ...(work?.creatorText ? { creator: work.creatorText } : {}),
      ...(work?.releaseYear ? { releaseYear: work.releaseYear } : {}),
      systemList: getSystemList(st),
      ...(st.rating != null ? { rating: st.rating } : {}),
      tierOrder: st.tierOrder ?? 0,
      statusText: st.statusText || '',
      note: st.summaryNote || '',
      tags: st.tags ?? [],
      visibility: st.visibility || 'public',
      allowComments: st.allowComments !== false,
      updatedAt: st.updatedAt,
    };
  });
  const reviews = snap.study.states
    .filter(st => getSystemList(st) !== 'archive' && isQualifyingReviewState(st))
    .map(st => ({
      id: st.id,
      workId: st.workId,
      stateId: st.id,
      text: st.summaryNote || '',
      content: st.summaryNote || '',
      statusAtLog: st.statusText || '',
      ...(st.rating != null ? { ratingAtLog: st.rating } : {}),
      language: st.language || 'zh',
      visibility: st.visibility || 'public',
      allowComments: false,
      createdAt: st.updatedAt,
      comments: [],
    }));
  return {
    version: 2,
    generatedAt: new Date().toISOString(),
    user: {
      id: 'owner',
      handle: snap.owner.handle,
      displayName: snap.owner.displayName,
      bio: snap.owner.bio,
      about: snap.owner.bio,
      ...(snap.owner.avatarUrl ? { avatarUrl: snap.owner.avatarUrl } : {}),
      blogUrl: snap.owner.blogUrlPublic ? snap.owner.blogUrl : '',
      blogUrlPublic: snap.owner.blogUrlPublic,
      publicBindings: [],
      canPublishPublicly: true,
      checkinDaysCount: activeDays.length,
      checkinDays: activeDays,
      checkIn: `已活跃 ${activeDays.length} 天`,
      tierLabels: snap.owner.tierLabels ?? null,
      preferredLanguages: [snap.owner.preferredLanguage],
      defaultWorkVisibility: snap.owner.defaultWorkVisibility,
    },
    works: worksPayload,
    articles: snap.articles,
    topics: snap.topics,
    reviews,
    footprints: reviews,
    states: snap.study.states.filter(st => getSystemList(st) !== 'archive'),
    archivedStates: snap.study.states.filter(st => getSystemList(st) === 'archive'),
    sourceRefs: snap.refRows.map(r => ({
      id: r.id,
      workId: snap.workRowByInternalId.get(r.work_id)?.public_id ?? r.work_id,
      namespace: r.namespace,
      externalId: r.external_id,
      canonicalUrl: r.canonical_url,
      label: r.label,
      extractedTitle: r.extracted_title,
    })),
  };
}
