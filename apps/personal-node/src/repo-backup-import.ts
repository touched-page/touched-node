import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TOUCHED_BACKUP_VERSION, TOUCHED_SYSTEM_LISTS, TOUCHED_WORK_CATEGORIES } from '@touched/shared/protocol';
import {
  BIO_MAX, calcReadingMinutes, collectTitleEntriesFromSource, CUSTOM_CREATOR_MAX, CUSTOM_RELEASE_YEAR_MAX,
  CUSTOM_RELEASE_YEAR_MIN, CUSTOM_SUBTYPE_MAX, DISPLAY_NAME_MAX_WEIGHT, httpUrl, isAdultNamespace,
  matchVerifiedSourceByNamespace, mergeTitlesI18n, normalizeExternalNodeUrl, normalizeIsoTimestamp,
  normalizeNsfwMode, parseCustomCategory, parseCustomCreator, parseCustomReleaseYear, parseCustomSubtype,
  POST_MARKDOWN_MAX, POST_SUMMARY_MAX, POST_TITLE_MAX, REVIEW_NOTE_MAX_WEIGHT, SORT_TITLE_MAX,
  STATUS_TEXT_MAX, titlesI18nEqual, TOPIC_CONTEXT_NOTE_MAX, TOPIC_DESC_MAX, TOPIC_MAX_COUNT, TOPIC_TITLE_MAX,
  truncateByWeight, truncateCodePoints, truncateToVisualWeight, validateTierLabelsRecord, WORK_TITLE_MAX,
} from '@touched/web';
import type { PersonalNodeDb, QueryRunner } from './db.js';
import { ensurePrimarySourceRef, generateUniqueSlug, generateUniqueWorkPublicId, loadOwnerConfig } from './repo-loader.js';
import {
  canonicalUrlForSource, normalizeCategory, normalizeLanguage, safeJsonParse,
  type ArticleRow, type SourceRefRow, type TopicRow, type WorkRow, type WorkStateRow,
} from './repo-types.js';
import { upsertWorkState } from './repo-works.js';

const sourceKeySchema = z.object({
  namespace: z.string().trim().min(1).max(60),
  externalId: z.string().trim().min(1).max(200),
});

const backupSourceRefSchema = sourceKeySchema.extend({
  canonicalUrl: z.string().trim().max(2048).optional().nullable(),
  extractedTitle: z.string().trim().max(WORK_TITLE_MAX).optional().nullable(),
  label: z.string().trim().max(60).optional().nullable(),
});

const backupWorkSchema = z.object({
  isNsfw: z.boolean().optional(),
  publicId: z.string().trim().min(1).max(120),
  primaryTitle: z.string().trim().min(1).max(WORK_TITLE_MAX),
  titlesI18n: z.record(z.array(z.string().max(WORK_TITLE_MAX))).optional().nullable(),
  category: z.enum(TOUCHED_WORK_CATEGORIES).default('other'),
  subtype: z.string().trim().max(60).optional().nullable(),
  creator: z.string().trim().max(200).optional().nullable(),
  releaseYear: z.number().int().min(1800).max(2200).optional().nullable(),
  coverUrl: z.string().trim().max(2048).optional().nullable(),
  backdropUrl: z.string().trim().max(2048).optional().nullable(),
  sourceRefs: z.array(backupSourceRefSchema).max(50).default([]),
});

const backupStateSchema = z.object({
  workPublicId: z.string().trim().min(1).max(120),
  primarySource: sourceKeySchema.optional().nullable(),
  systemList: z.enum(TOUCHED_SYSTEM_LISTS).default('ready'),
  rating: z.number().int().min(1).max(5).optional().nullable(),
  statusText: z.string().max(STATUS_TEXT_MAX * 2).optional().default(''),
  summaryNote: z.string().max(REVIEW_NOTE_MAX_WEIGHT * 2).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(60)).max(50).optional().default([]),
  tierOrder: z.number().int().min(0).max(100_000).optional().default(0),
  sortTitle: z.string().max(SORT_TITLE_MAX * 2).optional().nullable(),
  customTitle: z.string().max(SORT_TITLE_MAX * 2).optional().nullable(),
  customCategory: z
    .preprocess(
      v => (typeof v === 'string' && (!v.trim() || v.trim().toLowerCase() === 'default') ? null : v),
      z.enum(TOUCHED_WORK_CATEGORIES).optional().nullable(),
    ),
  customSubtype: z.string().max(CUSTOM_SUBTYPE_MAX * 2).optional().nullable(),
  customCreator: z.string().max(CUSTOM_CREATOR_MAX * 2).optional().nullable(),
  customReleaseYear: z.preprocess(
    v => (v === undefined ? undefined : parseCustomReleaseYear(v)),
    z.number().int().min(CUSTOM_RELEASE_YEAR_MIN).max(CUSTOM_RELEASE_YEAR_MAX).nullable().optional(),
  ),
  customNsfw: z.boolean().optional().nullable(),
  customCoverUrl: z.string().trim().max(2048).optional().nullable(),
  customBackdropUrl: z.string().trim().max(2048).optional().nullable(),
  language: z.string().max(20).optional().default('zh'),
  visibility: z.enum(['public', 'private']).optional().default('public'),
  allowComments: z.boolean().optional().default(true),
  reconsumeCount: z.number().int().min(0).max(10_000).optional().default(0),
  updatedAt: z.string().optional().nullable(),
});

const backupTopicItemSchema = z.object({
  workPublicId: z.string().trim().min(1).max(120).optional(),
  sources: z.array(sourceKeySchema).max(20).optional().default([]),
  contextNote: z.string().max(TOPIC_CONTEXT_NOTE_MAX * 2).optional().default(''),
  topicScore: z.number().int().min(1).max(5).optional().nullable(),
  position: z.number().int().min(0).max(100_000).optional().default(0),
});

const backupTopicSchema = z.object({
  slug: z.string().trim().max(120).optional().nullable(),
  title: z.string().trim().min(1).max(TOPIC_TITLE_MAX * 2),
  description: z.string().max(TOPIC_DESC_MAX * 2).optional().default(''),
  tierLabels: z.record(z.unknown()).optional().nullable(),
  visibility: z.enum(['public', 'unlisted', 'private']).optional().default('public'),
  allowComments: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(100_000).optional().default(0),
  items: z.array(backupTopicItemSchema).max(500).optional().default([]),
});

const backupArticleSchema = z.object({
  isNsfw: z.boolean().optional(),
  slug: z.string().trim().max(120).optional().nullable(),
  title: z.string().trim().min(1).max(POST_TITLE_MAX * 2),
  summary: z.string().max(POST_SUMMARY_MAX * 2).optional().default(''),
  contentMarkdown: z.string().max(POST_MARKDOWN_MAX).optional().default(''),
  displayMode: z.enum(['title_only', 'summary', 'full_text', 'hosted']).optional().default('full_text'),
  language: z.string().max(20).optional().default('zh'),
  visibility: z.enum(['public', 'private']).optional().default('public'),
  allowComments: z.boolean().optional().default(true),
  originalUrl: z.string().trim().max(2048).optional().nullable(),
  workPublicIds: z.array(z.string().trim().min(1).max(120)).max(50).optional().default([]),
  workSources: z.array(sourceKeySchema.extend({ workPublicId: z.string().optional() })).max(100).optional().default([]),
  publishedAt: z.string().optional().nullable(),
  updatedAt: z.string().optional().nullable(),
});

export const backupPayloadSchema = z.object({
  format: z.literal(TOUCHED_BACKUP_VERSION).optional(),
  mode: z.enum(['restore', 'merge']).optional(),
  exportedAt: z.string().optional(),
  syncedAt: z.string().optional(),
  profile: z
    .object({
      handle: z.string().optional(),
      displayName: z.string().optional(),
      bio: z.string().optional().nullable(),
      avatarUrl: z.string().optional().nullable(),
      blogUrl: z.string().optional().nullable(),
      blogUrlPublic: z.boolean().optional(),
      nodeUrl: z.string().max(2048).optional().nullable(),
      nodeUrlPublic: z.boolean().optional(),
      tierLabels: z.record(z.unknown()).optional().nullable(),
      customTierLabels: z.record(z.unknown()).optional().nullable(),
      personalizationEnabled: z.boolean().optional(),
      nsfwMode: z.enum(['hide', 'blur', 'show']).optional(),
      defaultWorkVisibility: z.enum(['public', 'private']).optional(),
      updatedAt: z.string().optional().nullable(),
    })
    .optional(),
  works: z.array(backupWorkSchema).max(2000).default([]),
  states: z.array(backupStateSchema).max(2000).default([]),
  topics: z.array(backupTopicSchema).max(TOPIC_MAX_COUNT).default([]),
  tags: z.array(z.object({ name: z.string().trim().min(1).max(60), workPublicIds: z.array(z.string()).default([]) })).max(500).default([]),
  articles: z.array(backupArticleSchema).max(1000).default([]),
});

export type BackupV1Payload = z.infer<typeof backupPayloadSchema>;

export interface BackupImportSummary {
  works: number;
  states: number;
  topics: number;
  tags: number;
  articles: number;
  following: number;
  skipped?: number;
}

function normalizeTitleForMerge(raw: string): string {
  return raw.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
}

function clampImportTimestamp(raw: string | null | undefined, nowIso: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return nowIso;
  const isoInput = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00.000Z` : trimmed;
  const parsedMs = Date.parse(isoInput);
  if (Number.isNaN(parsedMs)) return nowIso;
  return parsedMs > Date.parse(nowIso) ? nowIso : new Date(parsedMs).toISOString();
}

async function findExistingWorkByTitleForMerge(
  tx: QueryRunner,
  w: BackupV1Payload['works'][number],
): Promise<WorkRow | undefined> {
  const targetTitle = normalizeTitleForMerge(w.primaryTitle);
  if (!targetTitle) return undefined;
  const targetCat = normalizeCategory(w.category);
  const candidates = await tx.queryAll<WorkRow>(`SELECT * FROM works ORDER BY created_at ASC`);
  for (const cand of candidates) {
    if (normalizeTitleForMerge(cand.primary_title) !== targetTitle) continue;
    const candCat = normalizeCategory(cand.category);
    if (candCat !== targetCat && candCat !== 'other' && targetCat !== 'other') continue;
    if (w.releaseYear != null && w.releaseYear > 0 && cand.release_year != null && cand.release_year > 0 && Math.abs(w.releaseYear - cand.release_year) > 1) {
      continue;
    }
    if (w.sourceRefs.some(r => r.namespace !== 'web')) {
      const candRefs = await tx.queryAll<{ namespace: string; external_id: string }>(
        `SELECT namespace, external_id FROM source_refs WHERE work_id = $1`,
        [cand.id],
      );
      const conflict = w.sourceRefs.some(
        inRef => inRef.namespace !== 'web' && candRefs.some(cr => cr.namespace.toLowerCase() === inRef.namespace.toLowerCase() && cr.external_id !== inRef.externalId),
      );
      if (conflict) continue;
    }
    return cand;
  }
  return undefined;
}

async function resolveBackupWorkInTx(
  tx: QueryRunner,
  w: BackupV1Payload['works'][number],
  fromCloud: boolean,
  isMerge = false,
): Promise<{ workRow: WorkRow; primaryRef: SourceRefRow }> {
  const now = new Date().toISOString();
  const backupIsNsfw = Boolean(w.isNsfw) || w.sourceRefs.some(r => isAdultNamespace(r.namespace));
  let matched: WorkRow | undefined;

  for (const ref of w.sourceRefs) {
    const canonNs = matchVerifiedSourceByNamespace(ref.namespace)?.namespace ?? ref.namespace;
    const existing = await tx.queryOne<WorkRow>(
      `SELECT w.* FROM works w INNER JOIN source_refs sr ON sr.work_id = w.id
       WHERE (LOWER(sr.namespace) = LOWER($1) OR LOWER(sr.namespace) = LOWER($2)) AND sr.external_id = $3 LIMIT 1`,
      [canonNs, ref.namespace, ref.externalId],
    );
    if (existing) { matched = existing; break; }
  }
  if (!matched && (!isMerge || !w.publicId.startsWith('ext:'))) {
    matched = (await tx.queryOne<WorkRow>(
      `SELECT * FROM works WHERE cloud_public_id = $1 OR public_id = $1 OR id = $1 LIMIT 1`,
      [w.publicId],
    )) ?? undefined;
  }
  if (!matched && isMerge) {
    matched = await findExistingWorkByTitleForMerge(tx, w);
  }

  const titleEntries = [
    ...collectTitleEntriesFromSource({ title: w.primaryTitle, localizedTitles: w.titlesI18n ?? undefined, namespace: w.sourceRefs[0]?.namespace }),
    ...w.sourceRefs.flatMap(ref => (ref.extractedTitle ? collectTitleEntriesFromSource({ title: ref.extractedTitle, namespace: ref.namespace, externalId: ref.externalId }) : [])),
  ];
  const safeCover = httpUrl(w.coverUrl ?? undefined) ?? null;
  const safeBackdrop = httpUrl(w.backdropUrl ?? undefined) ?? null;

  if (matched) {
    const prevTitles = safeJsonParse<Record<string, string[]>>(matched.titles_i18n_json, {});
    const mergedTitles = mergeTitlesI18n(prevTitles, titleEntries);
    const nextNsfw = Boolean(matched.is_nsfw) || backupIsNsfw;
    const nextCloudId = fromCloud ? w.publicId : matched.cloud_public_id;
    const changed =
      !titlesI18nEqual(prevTitles, mergedTitles) ||
      nextNsfw !== Boolean(matched.is_nsfw) ||
      nextCloudId !== matched.cloud_public_id ||
      (!matched.cover_url && safeCover) ||
      (!matched.backdrop_url && safeBackdrop);
    if (changed) {
      matched = (await tx.query<WorkRow>(
        `UPDATE works
         SET titles_i18n_json = $1, is_nsfw = $2, cover_url = COALESCE(cover_url, $3), backdrop_url = COALESCE(backdrop_url, $4),
             subtype = COALESCE(subtype, $5), creator = COALESCE(creator, $6), release_year = COALESCE(release_year, $7),
             cloud_public_id = $8, updated_at = $9
         WHERE id = $10 RETURNING *`,
        [JSON.stringify(mergedTitles), nextNsfw, safeCover, safeBackdrop, w.subtype ?? null, w.creator ?? null, w.releaseYear ?? null, nextCloudId, now, matched.id],
      )).rows[0];
    }
  } else {
    const preferred = !w.publicId.startsWith('ext:') && /^[a-z0-9_-]{3,40}$/.test(w.publicId) ? w.publicId : null;
    const clash = preferred ? await tx.queryOne<{ id: string }>(`SELECT id FROM works WHERE public_id = $1 OR id = $1 LIMIT 1`, [preferred]) : { id: 'x' };
    const pubId = !clash && preferred ? preferred : await generateUniqueWorkPublicId(tx);
    matched = (await tx.query<WorkRow>(
      `INSERT INTO works
       (id, public_id, primary_title, titles_i18n_json, category, subtype, creator, release_year, cover_url, backdrop_url, is_nsfw, cloud_public_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13) RETURNING *`,
      [pubId, pubId, truncateCodePoints(w.primaryTitle, WORK_TITLE_MAX), JSON.stringify(mergeTitlesI18n({}, titleEntries)), normalizeCategory(w.category), w.subtype ?? null, w.creator ?? null, w.releaseYear ?? null, safeCover, safeBackdrop, backupIsNsfw, fromCloud ? w.publicId : null, now],
    )).rows[0];
  }

  for (const ref of w.sourceRefs) {
    const insertNs = (matchVerifiedSourceByNamespace(ref.namespace)?.namespace ?? ref.namespace).toLowerCase();
    const safeUrl = httpUrl(ref.canonicalUrl ?? undefined) ?? canonicalUrlForSource(insertNs, ref.externalId, matched.public_id);
    await tx.query(
      `INSERT INTO source_refs (id, work_id, namespace, external_id, canonical_url, label, extracted_title, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (namespace, external_id) DO NOTHING`,
      [`sr-${randomUUID().slice(0, 12)}`, matched.id, insertNs, ref.externalId, safeUrl, ref.label || insertNs, truncateCodePoints(ref.extractedTitle || w.primaryTitle, WORK_TITLE_MAX), now],
    );
  }
  return { workRow: matched, primaryRef: await ensurePrimarySourceRef(tx, matched) };
}

export async function importBackupV1(
  db: PersonalNodeDb,
  payload: BackupV1Payload,
  opts: { mode?: 'import' | 'sync_pull' | 'merge' } = {},
): Promise<BackupImportSummary> {
  const effectiveMode = opts.mode ?? (payload.mode === 'merge' ? 'merge' : 'import');
  const isPull = effectiveMode === 'sync_pull';
  const isMerge = effectiveMode === 'merge';
  return db.transaction(async tx => {
    const owner = await loadOwnerConfig(tx);
    const importNowIso = new Date().toISOString();
    const workByKey = new Map<string, { workRow: WorkRow; primaryRef: SourceRefRow }>();
    for (const w of payload.works) workByKey.set(w.publicId, await resolveBackupWorkInTx(tx, w, isPull, isMerge));

    const resolveWork = async (pubId?: string, sources?: Array<{ namespace: string; externalId: string }>) => {
      if (pubId && workByKey.has(pubId)) return workByKey.get(pubId)!;
      for (const s of sources ?? []) {
        const canonNs = matchVerifiedSourceByNamespace(s.namespace)?.namespace ?? s.namespace;
        const found = await tx.queryOne<WorkRow>(
          `SELECT w.* FROM works w INNER JOIN source_refs sr ON sr.work_id = w.id WHERE (LOWER(sr.namespace) = LOWER($1) OR LOWER(sr.namespace) = LOWER($2)) AND sr.external_id = $3 LIMIT 1`,
          [canonNs, s.namespace, s.externalId],
        );
        if (found) return { workRow: found, primaryRef: await ensurePrimarySourceRef(tx, found) };
      }
      if (pubId && !(isMerge && pubId.startsWith('ext:'))) {
        const found = await tx.queryOne<WorkRow>(`SELECT * FROM works WHERE cloud_public_id = $1 OR public_id = $1 OR id = $1 LIMIT 1`, [pubId]);
        if (found) return { workRow: found, primaryRef: await ensurePrimarySourceRef(tx, found) };
      }
      return null;
    };

    const extraTags = new Map<string, Set<string>>();
    for (const tItem of payload.tags) {
      for (const pid of tItem.workPublicIds) {
        const set = extraTags.get(pid) ?? new Set<string>();
        set.add(tItem.name);
        extraTags.set(pid, set);
      }
    }

    let statesCount = 0;
    let skippedCount = 0;
    for (const st of payload.states) {
      const entry = await resolveWork(st.workPublicId, st.primarySource ? [st.primarySource] : undefined);
      if (!entry) { if (isMerge) skippedCount++; continue; }
      if (isMerge) {
        const prev = await tx.queryOne<{ id: string }>(`SELECT id FROM work_states WHERE work_id = $1 LIMIT 1`, [entry.workRow.id]);
        if (prev) { skippedCount++; continue; }
      }
      const incomingAt = clampImportTimestamp(st.updatedAt, importNowIso);
      if (isPull) {
        const prev = await tx.queryOne<WorkStateRow>(`SELECT * FROM work_states WHERE work_id = $1 LIMIT 1`, [entry.workRow.id]);
        if (prev && Date.parse(incomingAt) < Date.parse(prev.updated_at)) continue;
      }
      const savedRow = await upsertWorkState(tx, entry.workRow, entry.primaryRef, {
        systemList: st.systemList,
        rating: st.rating ?? null,
        statusText: truncateCodePoints((st.statusText || '').trim(), STATUS_TEXT_MAX),
        summaryNote: truncateToVisualWeight(st.summaryNote || '', REVIEW_NOTE_MAX_WEIGHT).text,
        tags: [...new Set([...st.tags, ...(extraTags.get(st.workPublicId) ?? [])])].slice(0, 50),
        tierOrder: st.tierOrder,
        sortTitle: st.sortTitle?.trim() ? truncateCodePoints(st.sortTitle.trim(), SORT_TITLE_MAX) : null,
        customCoverUrl: httpUrl(st.customCoverUrl ?? undefined) ?? null,
        customBackdropUrl: httpUrl(st.customBackdropUrl ?? undefined) ?? null,
        language: normalizeLanguage(st.language),
        visibility: st.visibility,
        allowComments: st.allowComments,
        reconsumeCount: st.reconsumeCount,
        updatedAt: incomingAt,
      });
      await tx.query(
        `UPDATE work_states SET custom_title = $1, custom_category = $2, custom_subtype = $3, custom_creator = $4, custom_release_year = $5, custom_nsfw = $6 WHERE id = $7`,
        [
          st.customTitle?.trim() ? truncateCodePoints(st.customTitle.trim(), SORT_TITLE_MAX) : null,
          parseCustomCategory(st.customCategory),
          st.customSubtype?.trim() ? parseCustomSubtype(truncateCodePoints(st.customSubtype.trim(), CUSTOM_SUBTYPE_MAX)) : null,
          st.customCreator?.trim() ? parseCustomCreator(truncateCodePoints(st.customCreator.trim(), CUSTOM_CREATOR_MAX)) : null,
          parseCustomReleaseYear(st.customReleaseYear),
          typeof st.customNsfw === 'boolean' ? st.customNsfw : null,
          savedRow.id,
        ],
      );
      statesCount++;
    }

    let topicsCount = 0;
    const now = new Date().toISOString();
    for (const tp of payload.topics) {
      const title = truncateCodePoints(tp.title.trim(), TOPIC_TITLE_MAX);
      const desc = truncateCodePoints(tp.description ?? '', TOPIC_DESC_MAX);
      const checkedLabels = validateTierLabelsRecord(tp.tierLabels ?? null);
      const labelsJson = checkedLabels.ok && checkedLabels.value ? JSON.stringify(checkedLabels.value) : null;
      let topicRow = await tx.queryOne<TopicRow>(
        `SELECT * FROM topics WHERE ($1::text IS NOT NULL AND slug = $1) OR title = $2 LIMIT 1`,
        [tp.slug ?? null, title],
      );
      if (topicRow) {
        topicRow = (await tx.query<TopicRow>(
          `UPDATE topics SET title = $1, description = $2, tier_labels_json = $3, visibility = $4, allow_comments = $5, sort_order = $6, updated_at = $7 WHERE id = $8 RETURNING *`,
          [title, desc, labelsJson, tp.visibility, tp.allowComments, tp.sortOrder, now, topicRow.id],
        )).rows[0];
      } else {
        const slug = tp.slug?.trim() || (await generateUniqueSlug(tx, 'topics'));
        topicRow = (await tx.query<TopicRow>(
          `INSERT INTO topics (id, slug, title, description, tier_labels_json, visibility, allow_comments, sort_order, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9) RETURNING *`,
          [slug, slug, title, desc, labelsJson, tp.visibility, tp.allowComments, tp.sortOrder, now],
        )).rows[0];
      }
      for (let i = 0; i < tp.items.length; i++) {
        const item = tp.items[i];
        const entry = await resolveWork(item.workPublicId, item.sources);
        if (!entry) continue;
        await tx.query(
          `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (topic_id, work_id) DO UPDATE SET context_note = EXCLUDED.context_note, topic_score = EXCLUDED.topic_score, position = EXCLUDED.position`,
          [`ti-${randomUUID().slice(0, 12)}`, topicRow.id, entry.workRow.id, truncateCodePoints(item.contextNote ?? '', TOPIC_CONTEXT_NOTE_MAX), item.topicScore ?? null, item.position ?? i, now],
        );
      }
      topicsCount++;
    }

    let articlesCount = 0;
    for (const art of payload.articles) {
      const title = truncateCodePoints(art.title.trim(), POST_TITLE_MAX);
      const summary = truncateCodePoints(art.summary ?? '', POST_SUMMARY_MAX);
      const markdown = truncateCodePoints(art.contentMarkdown ?? '', POST_MARKDOWN_MAX);
      const displayMode = art.displayMode === 'hosted' ? 'full_text' : art.displayMode;
      const publishedAt = normalizeIsoTimestamp(art.publishedAt || now);
      const updatedAt = normalizeIsoTimestamp(art.updatedAt || publishedAt);

      let artRow = art.slug
        ? await tx.queryOne<ArticleRow>(`SELECT * FROM articles WHERE slug = $1 OR id = $1 LIMIT 1`, [art.slug])
        : await tx.queryOne<ArticleRow>(`SELECT * FROM articles WHERE title = $1 AND published_at = $2 LIMIT 1`, [title, publishedAt]);

      if (artRow) {
        if (isPull && Date.parse(updatedAt) < Date.parse(artRow.updated_at)) continue;
        artRow = (await tx.query<ArticleRow>(
          `UPDATE articles SET title = $1, summary = $2, content_markdown = $3, display_mode = $4, language = $5,
           visibility = $6, allow_comments = $7, original_url = $8, is_nsfw = $9, reading_minutes = $10, updated_at = $11
           WHERE id = $12 RETURNING *`,
          [title, summary, markdown, displayMode, normalizeLanguage(art.language), art.visibility, art.allowComments, httpUrl(art.originalUrl ?? undefined) ?? null, Boolean(art.isNsfw), calcReadingMinutes(markdown || summary), updatedAt, artRow.id],
        )).rows[0];
      } else {
        const slug = art.slug?.trim() || (await generateUniqueSlug(tx, 'articles'));
        artRow = (await tx.query<ArticleRow>(
          `INSERT INTO articles (id, slug, title, summary, content_markdown, display_mode, language, visibility, allow_comments, original_url, is_nsfw, reading_minutes, published_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *`,
          [slug, slug, title, summary, markdown, displayMode, normalizeLanguage(art.language), art.visibility, art.allowComments, httpUrl(art.originalUrl ?? undefined) ?? null, Boolean(art.isNsfw), calcReadingMinutes(markdown || summary), publishedAt, updatedAt],
        )).rows[0];
      }
      for (let idx = 0; idx < art.workPublicIds.length; idx++) {
        const pid = art.workPublicIds[idx];
        const entry = await resolveWork(pid, art.workSources.filter(s => !s.workPublicId || s.workPublicId === pid));
        if (entry) await tx.query(`INSERT INTO article_works (article_id, work_id, position) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [artRow.id, entry.workRow.id, idx]);
      }
      articlesCount++;
    }

    if (payload.profile) {
      const profAt = payload.profile.updatedAt ? normalizeIsoTimestamp(payload.profile.updatedAt) : null;
      const stale = isPull && profAt !== null && Date.parse(profAt) < Date.parse(owner.updatedAt);
      if (!stale) {
        const rawTiers = payload.profile.customTierLabels ?? payload.profile.tierLabels;
        const checkedTiers = rawTiers !== undefined ? validateTierLabelsRecord(rawTiers) : null;
        const hasNodeUrl = payload.profile.nodeUrl !== undefined;
        const nextNodeUrl = hasNodeUrl
          ? (payload.profile.nodeUrl?.trim() ? (normalizeExternalNodeUrl(payload.profile.nodeUrl) ?? '') : '')
          : null;
        await tx.query(
          `UPDATE node_config SET
             display_name = COALESCE($1, display_name), bio = COALESCE($2, bio),
             avatar_url = CASE WHEN $3::boolean THEN $4 ELSE avatar_url END,
             blog_url = COALESCE($5, blog_url), blog_url_public = COALESCE($6, blog_url_public),
             node_url = CASE WHEN $7::boolean THEN $8 ELSE node_url END,
             node_url_public = COALESCE($9, node_url_public),
             tier_labels_json = CASE WHEN $10::boolean THEN $11 ELSE tier_labels_json END,
             personalization_enabled = COALESCE($12, personalization_enabled),
             nsfw_mode = COALESCE($13, nsfw_mode),
             default_work_visibility = COALESCE($14, default_work_visibility),
             updated_at = $15
           WHERE id = 'owner'`,
          [
            typeof payload.profile.displayName === 'string' && payload.profile.displayName.trim() ? (truncateByWeight(payload.profile.displayName.trim(), DISPLAY_NAME_MAX_WEIGHT) || null) : null,
            typeof payload.profile.bio === 'string' ? truncateCodePoints(payload.profile.bio.trim(), BIO_MAX) : null,
            payload.profile.avatarUrl !== undefined,
            payload.profile.avatarUrl ? (httpUrl(payload.profile.avatarUrl) ?? null) : null,
            typeof payload.profile.blogUrl === 'string' ? (payload.profile.blogUrl ? (httpUrl(payload.profile.blogUrl) ?? '') : '') : null,
            typeof payload.profile.blogUrlPublic === 'boolean' ? payload.profile.blogUrlPublic : null,
            hasNodeUrl,
            nextNodeUrl ?? '',
            typeof payload.profile.nodeUrlPublic === 'boolean' ? payload.profile.nodeUrlPublic : null,
            Boolean(checkedTiers?.ok && checkedTiers.value),
            checkedTiers?.ok && checkedTiers.value ? JSON.stringify(checkedTiers.value) : null,
            typeof payload.profile.personalizationEnabled === 'boolean' ? payload.profile.personalizationEnabled : null,
            payload.profile.nsfwMode ? normalizeNsfwMode(payload.profile.nsfwMode) : null,
            payload.profile.defaultWorkVisibility === 'public' || payload.profile.defaultWorkVisibility === 'private'
              ? payload.profile.defaultWorkVisibility
              : null,
            profAt ?? now,
          ],
        );
      }
    }

    return {
      works: workByKey.size,
      states: statesCount,
      topics: topicsCount,
      tags: payload.tags.length,
      articles: articlesCount,
      following: 0,
      ...(isMerge ? { skipped: skippedCount } : {}),
    };
  });
}
