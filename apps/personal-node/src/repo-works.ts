import { randomUUID } from 'node:crypto';
import {
  codePointLength,
  extractFromHtmlAndUrl,
  fetchWorkHtml,
  filterPublicSourceRefs,
  getAllWorkTitleAliases,
  getSystemList,
  httpUrl,
  isAdultNamespace,
  isQualifyingReviewState,
  isWorkNsfw,
  matchesWorkSearchQuery,
  parseLangFilter,
  passesPublicCatalogSourceGate,
  resolveMediaTypeSelection,
  REVIEW_NOTE_MAX_WEIGHT,
  STATUS_TEXT_MAX,
  stripOuterBookQuotes,
  t,
  URL_MAX,
  weightedTextLength,
  WORK_TITLE_MAX,
  workMatchesSourceUrl,
  type CatalogOverlayEntry,
  type CreateWorkFromWebInput,
  type CreateWorkFromWebResult,
  type DemoUserState,
  type DemoWork,
  type PovPageData,
  type PovRankedItem,
  type WebMarkWorkInput,
  type WebMarkWorkResult,
  type WorkKeyResolution,
  type WorkPageData,
} from '@touched/web';
import type { PersonalNodeDb } from './db.js';
import {
  ensurePrimarySourceRef,
  findWorkRowByAnyKey,
  generateUniqueWorkPublicId,
  loadFullSnapshot,
  loadOwnerConfig,
} from './repo-loader.js';
import {
  mapSourceRef,
  mapUserState,
  mapWork,
  stateToFootprint,
  type SourceRefRow,
  type WorkRow,
  type WorkStateRow,
} from './repo-types.js';
import { applyWorkStateOverlayColumns, resolveCaptureOverlayFields } from './repo-work-edit-overlay.js';
import { attachPersonalNodeCreateTopics, upsertWorkAndSource, upsertWorkState } from './repo-work-upsert.js';

export { upsertWorkAndSource, upsertWorkState };

export interface ExtensionCaptureInput {
  url?: string;
  canonicalUrl?: string;
  html?: string;
  namespace?: string;
  externalId?: string;
  workId?: string;
  title?: string;
  originalTitle?: string;
  localizedTitles?: Record<string, string[]>;
  coverUrl?: string;
  backdropUrl?: string;
  category?: string;
  mediaType?: string;
  subtype?: string;
  creatorText?: string;
  releaseYear?: number;
  isNsfw?: boolean;
  systemList?: string;
  placement?: 'library' | 'inbox';
  rating?: number | null;
  status?: string;
  statusText?: string;
  partProgressText?: string;
  note?: string;
  impression?: string;
  tags?: string[];
  topicIds?: string[];
  visibility?: 'public' | 'private';
  allowComments?: boolean;
  language?: string;
  sortTitle?: string | null;
  customTitle?: string | null;
  customCategory?: string | null;
  customSubtype?: string | null;
  customCreator?: string | null;
  customReleaseYear?: number | null;
  customNsfw?: boolean | null;
  customCoverUrl?: string | null;
  customBackdropUrl?: string | null;
  source?: {
    namespace: string;
    externalId: string;
    canonicalUrl?: string;
    extractedTitle?: string;
    originalTitle?: string;
    localizedTitles?: Record<string, string[]>;
    extractedCoverUrl?: string;
    extractedCategory?: string;
    extractedSubtype?: string;
    creatorText?: string;
    releaseYear?: number;
    isNsfw?: boolean;
  };
}

export function createWorksOperations(db: PersonalNodeDb) {
  return {
    async resolveWorkKey(key: string): Promise<WorkKeyResolution | null> {
      const found = await findWorkRowByAnyKey(db, key);
      return found ? { canonicalKey: found.row.public_id, matchedVia: found.matchedVia } : null;
    },

    async findWorkBySourceUrl(url: string): Promise<DemoWork | null> {
      const trimmed = (url || '').trim();
      if (!trimmed) return null;
      const snap = await loadFullSnapshot(db);
      const extraction = await extractFromHtmlAndUrl({ url: trimmed, html: '' }).catch(error => {
        console.warn('[personal-node] URL extraction failed:', error);
        return null;
      });
      return Object.values(snap.worksMap).find(w =>
        extraction ? workMatchesSourceUrl(w, trimmed, extraction) : w.sourceRefs.some(sr => sr.canonicalUrl === trimmed),
      ) ?? null;
    },

    async searchWorks(
      query: string,
      opts?: { limit?: number; hideNsfw?: boolean; category?: string; viewerHandle?: string | null },
    ): Promise<DemoWork[]> {
      const q = (query || '').trim();
      const limit = Math.min(24, Math.max(1, opts?.limit ?? 12));
      const snap = await loadFullSnapshot(db);
      const isOwner = Boolean(opts?.viewerHandle && opts.viewerHandle === snap.owner.handle);
      const all = Object.values(snap.worksMap).filter(w => {
        if ((opts?.hideNsfw && isWorkNsfw(w)) || (opts?.category && w.category !== opts.category)) return false;
        const st = snap.stateByPublicWorkId.get(w.id);
        if (isOwner && st) return true;
        const hasPublicState = Boolean(st && st.visibility !== 'private' && getSystemList(st) !== 'archive');
        const hasPublicArticle = w.articles.some(art => art.visibility !== 'private');
        return (hasPublicState || hasPublicArticle) && passesPublicCatalogSourceGate(w.sourceRefs);
      });
      const matched = q
        ? all.filter(w => {
            const refs = isOwner ? w.sourceRefs : filterPublicSourceRefs(w.sourceRefs);
            return matchesWorkSearchQuery(
              [...getAllWorkTitleAliases(w), w.creatorText, ...refs.flatMap(sr => [sr.canonicalUrl, `${sr.namespace}:${sr.externalId}`, sr.extractedTitle])],
              q,
            );
          })
        : all;
      return matched.slice(0, limit);
    },

    async lookupCatalogOverlay(_handle: string, keys: string[]): Promise<Record<string, CatalogOverlayEntry>> {
      const overlay: Record<string, CatalogOverlayEntry> = {};
      if (!keys.length) return overlay;
      const wanted = new Set<string>();
      for (const raw of keys) {
        const trimmed = String(raw || '').trim();
        const idx = trimmed.indexOf(':');
        if (idx <= 0 || idx >= trimmed.length - 1) continue;
        const ns = trimmed.slice(0, idx).trim().toLowerCase();
        const ext = trimmed.slice(idx + 1).trim();
        if (!ns || !ext) continue;
        wanted.add(`${ns}:${ext}`);
        if (wanted.size >= 60) break;
      }
      if (wanted.size === 0) return overlay;
      const rows = await db.queryAll<{
        namespace: string;
        external_id: string;
        work_id: string;
        public_id: string;
        is_nsfw: boolean;
        system_list: string | null;
      }>(
        `SELECT sr.namespace, sr.external_id, w.id AS work_id, w.public_id, w.is_nsfw, ws.system_list
         FROM source_refs sr
         INNER JOIN works w ON w.id = sr.work_id
         LEFT JOIN work_states ws ON ws.work_id = w.id`,
      );
      for (const row of rows) {
        const key = `${row.namespace.toLowerCase()}:${row.external_id}`;
        if (wanted.has(key) && !overlay[key]) {
          overlay[key] = {
            existingWorkId: row.public_id,
            existingPublicId: row.public_id,
            inLibrary: Boolean(row.system_list && row.system_list !== 'archive'),
            isNsfw: Boolean(row.is_nsfw),
          };
        }
      }
      return overlay;
    },

    async resolveOrCreateWorkFromUrl(url: string, opts?: { html?: string; allowLiveFetch?: boolean }) {
      const html = opts?.html ?? (opts?.allowLiveFetch === false ? '' : (await fetchWorkHtml(url, true)).html);
      const extraction = await extractFromHtmlAndUrl({ url, html });
      const resolved = await upsertWorkAndSource(db, {
        namespace: extraction.namespace,
        externalId: extraction.externalId,
        canonicalUrl: extraction.canonicalUrl || url,
        title: extraction.extractedTitle || url,
        originalTitle: extraction.originalTitle,
        localizedTitles: extraction.localizedTitles,
        category: extraction.extractedCategory,
        subtype: extraction.extractedSubtype,
        creator: extraction.creatorText,
        releaseYear: extraction.releaseYear,
        coverUrl: extraction.extractedCoverUrl,
        isNsfw: extraction.isNsfw || isAdultNamespace(extraction.namespace),
      });
      const refs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [resolved.workRow.id]);
      return {
        work: mapWork(resolved.workRow, refs),
        sourceRef: mapSourceRef(resolved.sourceRefRow, resolved.workRow.public_id),
        created: resolved.created,
        extraction,
      };
    },

    async createOrResolveWorkAndMark(
      _handle: string,
      input: CreateWorkFromWebInput & { localizedTitles?: Record<string, string[]> },
    ): Promise<CreateWorkFromWebResult> {
      const title = stripOuterBookQuotes(input.title);
      const sourceUrl = (input.sourceUrl || '').trim();
      if (!title && !sourceUrl) return { kind: 'error', status: 400, error: t('wave2.titleRequired') };
      if (codePointLength(title) > WORK_TITLE_MAX) return { kind: 'error', status: 400, error: t('limits.workTitleTooLong') };
      if (sourceUrl.length > URL_MAX) return { kind: 'error', status: 400, error: t('limits.urlTooLong') };
      if (weightedTextLength(input.note || '') > REVIEW_NOTE_MAX_WEIGHT) return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
      const resolvedMedia = resolveMediaTypeSelection(input.mediaType);
      const category = resolvedMedia.category;
      const subtype = input.subtype !== undefined ? input.subtype.trim() : resolvedMedia.subtype;
      const owner = await loadOwnerConfig(db);

      let resolved: { workRow: WorkRow; sourceRefRow: SourceRefRow; created: boolean };
      if (sourceUrl) {
        const html = input.allowLiveFetch === false ? '' : (await fetchWorkHtml(sourceUrl, true)).html;
        const ext = await extractFromHtmlAndUrl({ url: sourceUrl, html });
        const ns = input.sourceNamespace?.trim().toLowerCase() || ext.namespace;
        const extId = input.sourceExternalId?.trim() || ext.externalId;
        resolved = await upsertWorkAndSource(db, {
          namespace: ns,
          externalId: extId,
          canonicalUrl: input.sourceNamespace && input.sourceExternalId ? sourceUrl : (ext.canonicalUrl || sourceUrl),
          title: title || ext.extractedTitle || sourceUrl,
          originalTitle: input.originalTitle?.trim() || ext.originalTitle,
          localizedTitles: input.localizedTitles ?? ext.localizedTitles,
          category: input.mediaType ? category : ext.extractedCategory,
          subtype: input.subtype !== undefined ? subtype : (input.mediaType ? subtype : ext.extractedSubtype),
          creator: input.creatorText?.trim() || ext.creatorText,
          releaseYear: input.releaseYear ?? ext.releaseYear,
          coverUrl: input.coverUrl?.trim() || ext.extractedCoverUrl,
          backdropUrl: input.backdropUrl?.trim(),
          isNsfw: input.isNsfw === true || ext.isNsfw === true || isAdultNamespace(ns),
        });
      } else {
        const pubId = await generateUniqueWorkPublicId(db);
        resolved = await upsertWorkAndSource(db, {
          namespace: 'web',
          externalId: pubId,
          title,
          originalTitle: input.originalTitle?.trim(),
          localizedTitles: input.localizedTitles,
          category,
          subtype,
          creator: input.creatorText?.trim(),
          releaseYear: input.releaseYear,
          coverUrl: input.coverUrl?.trim(),
          backdropUrl: input.backdropUrl?.trim(),
          isNsfw: input.isNsfw === true,
          preferredPublicId: pubId,
        });
      }

      const existingState = await db.queryOne<WorkStateRow>(
        `SELECT * FROM work_states WHERE work_id = $1 LIMIT 1`,
        [resolved.workRow.id],
      );
      const hasTags = Boolean(input.tags && input.tags.length > 0);
      const hasTopics = Boolean((input.topicIds && input.topicIds.length > 0) || (input.topicEntries && input.topicEntries.length > 0));
      const keepActiveState =
        Boolean(existingState && existingState.system_list !== 'archive') &&
        input.systemList === undefined &&
        input.rating === undefined &&
        !(input.statusText || '').trim() &&
        !(input.note || '').trim() &&
        input.visibility === undefined &&
        !hasTags &&
        !hasTopics;
      const stateRow = keepActiveState
        ? existingState!
        : await upsertWorkState(db, resolved.workRow, resolved.sourceRefRow, {
            systemList: input.rating ? String(input.rating) : (input.systemList || 'ready'),
            rating: input.rating ?? null,
            statusText: (input.statusText || '').trim(),
            summaryNote: (input.note || '').trim(),
            ...(input.tags !== undefined ? { tags: input.tags } : {}),
            visibility: input.visibility,
            defaultVisibility: owner.defaultWorkVisibility,
            language: owner.preferredLanguage,
          });
      const topicRes = await attachPersonalNodeCreateTopics(db, resolved.workRow.id, input.topicEntries, input.topicIds);
      if (!topicRes.ok) return { kind: 'error', status: 400, error: topicRes.error };
      const refs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [resolved.workRow.id]);
      const work = mapWork(resolved.workRow, refs, stateRow);
      const state = mapUserState(stateRow, work, mapSourceRef(resolved.sourceRefRow, resolved.workRow.public_id));
      return { kind: 'ok', work, state, footprint: isQualifyingReviewState(state) ? stateToFootprint(state, owner, work) : null, created: resolved.created };
    },

    async captureWorkFromExtension(input: ExtensionCaptureInput) {
      const owner = await loadOwnerConfig(db);
      const fromMedia = resolveMediaTypeSelection(input.mediaType || input.category);
      const rawUrl = httpUrl(input.url) ?? httpUrl(input.canonicalUrl) ?? httpUrl(input.source?.canonicalUrl);
      const explicitNs = (input.namespace ?? input.source?.namespace ?? '').trim().toLowerCase();
      const explicitExtId = (input.externalId ?? (input.namespace ? input.workId : undefined) ?? input.source?.externalId ?? '').trim();

      let resolved: { workRow: WorkRow; sourceRefRow: SourceRefRow; created: boolean };
      if (!rawUrl && !explicitNs && input.workId?.trim()) {
        const found = await findWorkRowByAnyKey(db, input.workId.trim());
        if (!found) return { ok: false as const, status: 404 as const, error: 'Work not found' };
        const primaryRef = await ensurePrimarySourceRef(db, found.row);
        resolved = { workRow: found.row, sourceRefRow: primaryRef, created: false };
      } else {
        const extracted = rawUrl && (!explicitNs || !explicitExtId) ? await extractFromHtmlAndUrl({ url: rawUrl, html: input.html ?? '' }) : null;
        const ns = explicitNs || extracted?.namespace || 'web';
        const extId = explicitExtId || extracted?.externalId || (await generateUniqueWorkPublicId(db));
        const title = (input.title ?? input.source?.extractedTitle ?? extracted?.extractedTitle ?? rawUrl ?? `${ns}:${extId}`).trim();
        const isNsfw = input.isNsfw === true || input.source?.isNsfw === true || extracted?.isNsfw === true || isAdultNamespace(ns);

        resolved = await upsertWorkAndSource(db, {
          namespace: ns,
          externalId: extId,
          canonicalUrl: rawUrl ?? extracted?.canonicalUrl,
          title,
          originalTitle: input.originalTitle ?? input.source?.originalTitle ?? extracted?.originalTitle,
          localizedTitles: input.localizedTitles ?? input.source?.localizedTitles ?? extracted?.localizedTitles,
          category: input.category ?? input.source?.extractedCategory ?? extracted?.extractedCategory ?? fromMedia.category,
          subtype: input.subtype ?? input.source?.extractedSubtype ?? extracted?.extractedSubtype ?? fromMedia.subtype,
          creator: input.creatorText ?? input.source?.creatorText ?? extracted?.creatorText,
          releaseYear: input.releaseYear ?? input.source?.releaseYear ?? extracted?.releaseYear,
          coverUrl: input.coverUrl ?? input.source?.extractedCoverUrl ?? extracted?.extractedCoverUrl,
          backdropUrl: input.backdropUrl,
          isNsfw,
        });
      }

      const sysList = input.placement === 'inbox' ? 'archive' : input.systemList ?? (input.rating != null ? String(input.rating) : undefined);
      const statusText = (input.statusText ?? input.partProgressText ?? input.status ?? '').trim();
      const note = (input.note ?? input.impression ?? '').trim();
      if (codePointLength(statusText) > STATUS_TEXT_MAX) return { ok: false as const, status: 400 as const, error: t('limits.statusTooLong') };
      if (weightedTextLength(note) > REVIEW_NOTE_MAX_WEIGHT) return { ok: false as const, status: 400 as const, error: t('limits.reviewNoteTooLong') };

      let stateRow = await upsertWorkState(db, resolved.workRow, resolved.sourceRefRow, {
        systemList: sysList,
        rating: sysList === 'archive' ? null : (input.rating ?? undefined),
        statusText: input.statusText !== undefined || input.partProgressText !== undefined || input.status !== undefined ? statusText : undefined,
        summaryNote: input.note !== undefined || input.impression !== undefined ? note : undefined,
        tags: input.tags,
        sortTitle: input.sortTitle,
        customCoverUrl: input.customCoverUrl !== undefined ? (httpUrl(input.customCoverUrl ?? undefined) ?? null) : undefined,
        customBackdropUrl: input.customBackdropUrl !== undefined ? (httpUrl(input.customBackdropUrl ?? undefined) ?? null) : undefined,
        visibility: input.visibility,
        defaultVisibility: owner.defaultWorkVisibility,
        allowComments: input.allowComments,
        language: input.language ?? owner.preferredLanguage,
      });
      const overlay = resolveCaptureOverlayFields(input as Record<string, unknown>, stateRow);
      if (overlay) {
        stateRow = await applyWorkStateOverlayColumns(db, stateRow.id, overlay, stateRow);
      }
      if (input.topicIds?.length) {
        const now = new Date().toISOString();
        for (const tid of input.topicIds.slice(0, 50)) {
          const tp = await db.queryOne<{ id: string }>(`SELECT id FROM topics WHERE id = $1 OR slug = $1 LIMIT 1`, [tid]);
          if (tp) {
            await db.query(
              `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at)
               VALUES ($1, $2, $3, '', NULL, 0, $4) ON CONFLICT (topic_id, work_id) DO NOTHING`,
              [`ti-${randomUUID().slice(0, 12)}`, tp.id, resolved.workRow.id, now],
            );
          }
        }
      }
      const refs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [resolved.workRow.id]);
      const work = mapWork(resolved.workRow, refs, stateRow);
      const sourceRef = mapSourceRef(resolved.sourceRefRow, resolved.workRow.public_id);
      return { ok: true as const, created: resolved.created, work, sourceRef, state: mapUserState(stateRow, work, sourceRef) };
    },

    async getWorkPageData(workId: string, viewerHandle: string | null, opts: { lang: string; sort: string }): Promise<WorkPageData | null> {
      const snap = await loadFullSnapshot(db);
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return null;
      const work = snap.workByInternalId.get(found.row.id);
      if (!work) return null;
      const isOwner = viewerHandle === snap.owner.handle;
      const state = snap.stateByInternalWorkId.get(found.row.id) ?? null;
      if (state && state.visibility === 'private' && !isOwner) return null;
      const allowedLangs = parseLangFilter(opts.lang);
      const avatars: Record<string, string> = snap.owner.avatarUrl ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl } : {};
      return {
        work,
        relatedWorks: [],
        impressions: work.impressions.filter(fp => allowedLangs.includes(fp.language)),
        articles: work.articles.filter(art => (isOwner || art.visibility !== 'private') && allowedLangs.includes(art.language)),
        alsoLikedStates: [],
        communityTags: [],
        worksMap: snap.worksMap,
        viewerWorkState: isOwner ? state : null,
        viewerRatedCount: isOwner ? snap.study.states.filter(st => st.rating && getSystemList(st) !== 'archive').length : undefined,
        viewerMutedWorkId: null,
        reviewerContextByHandle: {},
        avatars,
      };
    },

    async markWorkFromWeb(handle: string, workId: string, input: WebMarkWorkInput): Promise<WebMarkWorkResult> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return { kind: 'not_found' };
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return { kind: 'not_found' };
      if (weightedTextLength(input.note) > REVIEW_NOTE_MAX_WEIGHT) return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
      if (codePointLength(input.status.trim()) > STATUS_TEXT_MAX) return { kind: 'error', status: 400, error: t('limits.statusTooLong') };
      const refRow = await ensurePrimarySourceRef(db, found.row);
      const stateRow = await upsertWorkState(db, found.row, refRow, {
        systemList: input.systemList === 'archive' ? 'archive' : input.rating ? String(input.rating) : 'ready',
        rating: input.rating ?? null,
        statusText: input.status.trim(),
        summaryNote: input.note.trim(),
        tags: input.preserveTags ? undefined : input.tags,
        visibility: input.visibility,
        defaultVisibility: owner.defaultWorkVisibility,
        allowComments: input.allowComments,
      });
      const refs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [found.row.id]);
      const work = mapWork(found.row, refs, stateRow);
      const state = mapUserState(stateRow, work);
      return { kind: 'ok', state, footprint: isQualifyingReviewState(state) ? stateToFootprint(state, owner, work) : null };
    },

    async performQuickWorkAction(handle: string, workId: string, action: 'done' | 'reconsume' | 'favorite') {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return { ok: false as const, status: 404 as const };
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return { ok: false as const, status: 404 as const };
      const refRow = await ensurePrimarySourceRef(db, found.row);
      const prev = await db.queryOne<WorkStateRow>(`SELECT * FROM work_states WHERE work_id = $1 LIMIT 1`, [found.row.id]);
      await upsertWorkState(db, found.row, refRow, {
        systemList: action === 'favorite' ? '5' : prev?.system_list || 'ready',
        rating: action === 'favorite' ? 5 : prev?.rating,
        reconsumeCount: action === 'reconsume' ? (prev?.reconsume_count ?? 0) + 1 : prev?.reconsume_count,
        defaultVisibility: owner.defaultWorkVisibility,
      });
      return { ok: true as const, canPublishPublicly: true };
    },

    async getPovPageData(rawTag: string): Promise<PovPageData> {
      const tag = decodeURIComponent(rawTag || '').trim();
      const snap = await loadFullSnapshot(db);
      const rankedItems: PovRankedItem[] = [];
      let description = '';
      for (const topic of snap.topics) {
        if (topic.title !== tag) continue;
        if (!description && topic.description) description = topic.description;
        for (const item of topic.items) {
          const st = snap.stateByPublicWorkId.get(item.workId);
          if (st && (st.visibility === 'private' || getSystemList(st) === 'archive')) continue;
          rankedItems.push({ workId: item.workId, workTitle: item.workTitle, topicScore: item.topicScore, globalRating: item.globalRating, contextNote: item.contextNote });
        }
      }
      const posterStates: DemoUserState[] = snap.study.states.filter(
        st => st.visibility !== 'private' && getSystemList(st) !== 'archive' && Boolean(st.tags?.includes(tag)),
      );
      const avatars: Record<string, string> = snap.owner.avatarUrl ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl } : {};
      return { tag, description, rankedItems, posterStates, worksMap: snap.worksMap, avatars };
    },
  };
}
