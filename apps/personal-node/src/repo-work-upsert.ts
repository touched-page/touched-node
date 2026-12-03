import { randomUUID } from 'node:crypto';
import {
  collectTitleEntriesFromSource,
  httpUrl,
  isAdultNamespace,
  mergeTitlesI18n,
  titlesI18nEqual,
  truncateCodePoints,
  WORK_TITLE_MAX,
} from '@touched/web';
import type { QueryRunner } from './db.js';
import { generateUniqueWorkPublicId } from './repo-loader.js';
import {
  canonicalUrlForSource,
  normalizeCategory,
  normalizeLanguage,
  safeJsonParse,
  type SourceRefRow,
  type WorkRow,
  type WorkStateRow,
} from './repo-types.js';

export async function upsertWorkAndSource(
  runner: QueryRunner,
  opts: {
    namespace: string;
    externalId: string;
    canonicalUrl?: string;
    title: string;
    originalTitle?: string;
    localizedTitles?: Record<string, string[]>;
    category?: string;
    subtype?: string | null;
    creator?: string | null;
    releaseYear?: number | null;
    coverUrl?: string | null;
    backdropUrl?: string | null;
    isNsfw?: boolean;
    preferredPublicId?: string;
    cloudPublicId?: string | null;
  },
): Promise<{ workRow: WorkRow; sourceRefRow: SourceRefRow; created: boolean }> {
  const now = new Date().toISOString();
  const ns = opts.namespace.trim().toLowerCase() || 'web';
  const extId = opts.externalId.trim();
  const safeTitle = truncateCodePoints((opts.title || `${ns}:${extId}`).trim(), WORK_TITLE_MAX) || 'Untitled';
  const safeCover = httpUrl(opts.coverUrl ?? undefined) ?? null;
  const safeBackdrop = httpUrl(opts.backdropUrl ?? undefined) ?? null;
  const isNsfwFlag = Boolean(opts.isNsfw) || isAdultNamespace(ns);
  const titleEntries = collectTitleEntriesFromSource({
    title: safeTitle,
    originalTitle: opts.originalTitle,
    localizedTitles: opts.localizedTitles,
    namespace: ns,
    externalId: extId,
  });

  const existingRef = await runner.queryOne<SourceRefRow>(
    `SELECT * FROM source_refs WHERE LOWER(namespace) = LOWER($1) AND external_id = $2 LIMIT 1`,
    [ns, extId],
  );
  let workRow = existingRef
    ? (await runner.queryOne<WorkRow>(`SELECT * FROM works WHERE id = $1 LIMIT 1`, [existingRef.work_id])) ?? undefined
    : undefined;

  if (workRow && existingRef) {
    const prevTitles = safeJsonParse<Record<string, string[]>>(workRow.titles_i18n_json, {});
    const mergedTitles = mergeTitlesI18n(prevTitles, titleEntries);
    const nextNsfw = Boolean(workRow.is_nsfw) || isNsfwFlag;
    const nextCover = workRow.cover_url || safeCover;
    const nextBackdrop = workRow.backdrop_url || safeBackdrop;
    const nextCreator = workRow.creator || opts.creator?.trim() || null;
    const nextYear = workRow.release_year || (opts.releaseYear && opts.releaseYear > 0 ? opts.releaseYear : null);
    const nextSubtype = workRow.subtype || opts.subtype?.trim() || null;
    const nextCloudId = opts.cloudPublicId ?? workRow.cloud_public_id;
    const changed =
      !titlesI18nEqual(prevTitles, mergedTitles) ||
      nextNsfw !== Boolean(workRow.is_nsfw) ||
      nextCover !== workRow.cover_url ||
      nextBackdrop !== workRow.backdrop_url ||
      nextCreator !== workRow.creator ||
      nextYear !== workRow.release_year ||
      nextSubtype !== workRow.subtype ||
      nextCloudId !== workRow.cloud_public_id;
    if (changed) {
      workRow = (await runner.query<WorkRow>(
        `UPDATE works
         SET titles_i18n_json = $1, is_nsfw = $2, cover_url = $3, backdrop_url = $4,
             creator = $5, release_year = $6, subtype = $7, cloud_public_id = $8, updated_at = $9
         WHERE id = $10 RETURNING *`,
        [JSON.stringify(mergedTitles), nextNsfw, nextCover, nextBackdrop, nextCreator, nextYear, nextSubtype, nextCloudId, now, workRow.id],
      )).rows[0];
    }
    return { workRow, sourceRefRow: existingRef, created: false };
  }

  const publicId =
    opts.preferredPublicId && /^[a-z0-9_-]{3,40}$/.test(opts.preferredPublicId)
      ? opts.preferredPublicId
      : await generateUniqueWorkPublicId(runner);
  workRow = (await runner.query<WorkRow>(
    `INSERT INTO works
     (id, public_id, primary_title, titles_i18n_json, category, subtype, creator, release_year, cover_url, backdrop_url, is_nsfw, cloud_public_id, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13) RETURNING *`,
    [
      publicId,
      publicId,
      safeTitle,
      JSON.stringify(mergeTitlesI18n({}, titleEntries)),
      normalizeCategory(opts.category),
      opts.subtype?.trim() || null,
      opts.creator?.trim() || null,
      opts.releaseYear && opts.releaseYear > 0 ? opts.releaseYear : null,
      safeCover,
      safeBackdrop,
      isNsfwFlag,
      opts.cloudPublicId ?? null,
      now,
    ],
  )).rows[0];

  const safeCanonical = httpUrl(opts.canonicalUrl) ?? canonicalUrlForSource(ns, extId || publicId, publicId);
  const refRow = (await runner.query<SourceRefRow>(
    `INSERT INTO source_refs (id, work_id, namespace, external_id, canonical_url, label, extracted_title, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (namespace, external_id) DO UPDATE SET extracted_title = COALESCE(EXCLUDED.extracted_title, source_refs.extracted_title)
     RETURNING *`,
    [`sr-${randomUUID().slice(0, 12)}`, workRow.id, ns, extId || publicId, safeCanonical, ns, safeTitle, now],
  )).rows[0];
  return { workRow, sourceRefRow: refRow, created: true };
}

export async function upsertWorkState(
  runner: QueryRunner,
  workRow: WorkRow,
  primaryRef: SourceRefRow,
  patch: {
    systemList?: string;
    rating?: number | null;
    statusText?: string;
    summaryNote?: string;
    tags?: string[];
    tierOrder?: number;
    sortTitle?: string | null;
    customCoverUrl?: string | null;
    customBackdropUrl?: string | null;
    language?: string;
    visibility?: 'public' | 'private';
    defaultVisibility?: 'public' | 'private';
    allowComments?: boolean;
    reconsumeCount?: number;
    updatedAt?: string;
  },
): Promise<WorkStateRow> {
  const prev = await runner.queryOne<WorkStateRow>(`SELECT * FROM work_states WHERE work_id = $1 LIMIT 1`, [workRow.id]);
  const now = patch.updatedAt || new Date().toISOString();
  const rawSys = patch.systemList ?? prev?.system_list ?? 'ready';
  const systemList =
    rawSys === 'archive' || rawSys === 'ready' || /^[1-5]$/.test(rawSys)
      ? rawSys
      : patch.rating && patch.rating >= 1 && patch.rating <= 5
        ? String(patch.rating)
        : 'ready';
  const rating =
    systemList === 'ready' || systemList === 'archive'
      ? null
      : /^[1-5]$/.test(systemList)
        ? Number(systemList)
        : (patch.rating ?? prev?.rating ?? null);
  const statusText = patch.statusText !== undefined ? patch.statusText : (prev?.status_text ?? '');
  const summaryNote = patch.summaryNote !== undefined ? patch.summaryNote : (prev?.summary_note ?? '');
  const tags = patch.tags !== undefined
    ? [...new Set(patch.tags.map(v => truncateCodePoints(v.trim().replace(/^#+/, '').trim(), 40).trim()).filter(Boolean))].slice(0, 50)
    : safeJsonParse<string[]>(prev?.tags_json, []);
  const tierOrder = patch.tierOrder ?? prev?.tier_order ?? 0;
  const sortTitle = patch.sortTitle !== undefined ? patch.sortTitle : (prev?.sort_title ?? null);
  const customCoverUrl = patch.customCoverUrl !== undefined ? patch.customCoverUrl : (prev?.custom_cover_url ?? null);
  const customBackdropUrl = patch.customBackdropUrl !== undefined ? patch.customBackdropUrl : (prev?.custom_backdrop_url ?? null);
  const language = normalizeLanguage(patch.language ?? prev?.language);
  const visibility =
    patch.visibility ??
    (prev ? (prev.visibility === 'private' ? 'private' : 'public') : (patch.defaultVisibility === 'private' ? 'private' : 'public'));
  const allowComments = patch.allowComments ?? (prev ? Boolean(prev.allow_comments) : true);
  const reconsumeCount = patch.reconsumeCount ?? prev?.reconsume_count ?? 0;

  if (prev) {
    return (await runner.query<WorkStateRow>(
      `UPDATE work_states
       SET primary_source_ref_id = $1, system_list = $2, rating = $3, status_text = $4, summary_note = $5,
           tags_json = $6, tier_order = $7, sort_title = $8, custom_cover_url = $9, custom_backdrop_url = $10,
           language = $11, visibility = $12, allow_comments = $13, reconsume_count = $14, updated_at = $15
       WHERE id = $16 RETURNING *`,
      [prev.primary_source_ref_id || primaryRef.id, systemList, rating, statusText, summaryNote, JSON.stringify(tags), tierOrder, sortTitle, customCoverUrl, customBackdropUrl, language, visibility, allowComments, reconsumeCount, now, prev.id],
    )).rows[0];
  }
  return (await runner.query<WorkStateRow>(
    `INSERT INTO work_states
     (id, work_id, primary_source_ref_id, system_list, rating, status_text, summary_note, tags_json, tier_order,
      sort_title, custom_cover_url, custom_backdrop_url, language, visibility, allow_comments, reconsume_count, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) RETURNING *`,
    [`st-${randomUUID().slice(0, 12)}`, workRow.id, primaryRef.id, systemList, rating, statusText, summaryNote, JSON.stringify(tags), tierOrder, sortTitle, customCoverUrl, customBackdropUrl, language, visibility, allowComments, reconsumeCount, now],
  )).rows[0];
}
