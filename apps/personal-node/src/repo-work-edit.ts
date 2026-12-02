import { randomUUID } from 'node:crypto';
import {
  cleanWorkTitle,
  codePointLength,
  collectTitleEntriesFromSource,
  extractFromHtmlAndUrl,
  httpUrl,
  isAdultNamespace,
  localizedWorkTitle,
  mergeTitlesI18n,
  normalizeRating,
  parseSourceShorthand,
  removeWorkTitleAlias,
  resolveSourceBadge,
  REVIEW_NOTE_MAX_WEIGHT,
  SORT_TITLE_MAX,
  STATUS_TEXT_MAX,
  t,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_MAX_COUNT,
  TOPIC_TITLE_MAX,
  truncateCodePoints,
  URL_MAX,
  weightedTextLength,
  WORK_TITLE_MAX,
  type DeleteWorkAliasResult,
  type LinkWorkSourceInput,
  type LinkWorkSourceResult,
  type UnlinkWorkSourceResult,
  type WorkEditMutationInput,
  type WorkEditMutationResult,
  type WorkEditPageData,
} from '@touched/web';
import type { PersonalNodeDb } from './db.js';
import {
  ensurePrimarySourceRef,
  findWorkRowByAnyKey,
  loadFullSnapshot,
  loadOwnerConfig,
} from './repo-loader.js';
import {
  canonicalUrlForSource,
  mapSourceRef,
  mapUserState,
  mapWork,
  safeJsonParse,
  type SourceRefRow,
  type WorkRow,
  type WorkStateRow,
} from './repo-types.js';
import { upsertWorkState } from './repo-works.js';

export function createWorkEditOperations(db: PersonalNodeDb) {
  return {
    async getWorkEditPageData(handle: string, workId: string): Promise<WorkEditPageData | null> {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return null;
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return null;
      const work = snap.workByInternalId.get(found.row.id);
      if (!work) return null;
      const avatars: Record<string, string> = snap.owner.avatarUrl
        ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl }
        : {};
      return {
        handle: snap.owner.handle,
        study: snap.study,
        work,
        tierLabels: snap.owner.tierLabels,
        avatars,
        workEditGuard: { isSharedWork: false, canManageGlobalMeta: true },
      };
    },

    async saveWorkEdit(handle: string, workId: string, input: WorkEditMutationInput): Promise<WorkEditMutationResult> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return { kind: 'not_found' };
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return { kind: 'not_found' };
      const workRow = found.row;
      const refRow = await ensurePrimarySourceRef(db, workRow);
      const body = input.body as Record<string, any>;
      const activeTab = String(body.activeTab ?? '').trim();
      const isScopedTab = ['general', 'curation', 'media'].includes(activeTab);

      const prevState = await db.queryOne<WorkStateRow>(`SELECT * FROM work_states WHERE work_id = $1 LIMIT 1`, [workRow.id]);
      const patch: Parameters<typeof upsertWorkState>[3] = {};

      if (!isScopedTab || activeTab === 'general') {
        const rawPlacement = String(body.placement ?? '').trim();
        const rawTier = String(body.rating ?? body.systemList ?? 'ready').trim();
        const parsedRating = normalizeRating(rawTier) ?? null;
        const isArchive = rawPlacement === 'inbox' || body.systemList === 'archive' || rawTier === 'archive';
        const statusText = String(body.statusText ?? body.partContext ?? '').trim();
        const summaryNote = String(body.note ?? body.summaryNote ?? '').trim();
        if (codePointLength(statusText) > STATUS_TEXT_MAX) return { kind: 'error', status: 400, error: t('limits.statusTooLong') };
        if (weightedTextLength(summaryNote) > REVIEW_NOTE_MAX_WEIGHT) return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
        patch.systemList = isArchive ? 'archive' : parsedRating ? String(parsedRating) : 'ready';
        patch.rating = isArchive ? null : parsedRating;
        patch.statusText = statusText;
        patch.summaryNote = summaryNote;
        patch.visibility = body.visibility === 'private' ? 'private' : 'public';
      }

      if (!isScopedTab || activeTab === 'curation') {
        const rawTags = Array.isArray(body.tags) ? body.tags : String(body.tags ?? '').split(/[,，]/);
        const tags = [...new Set(rawTags.map((tg: unknown) => String(tg).trim().replace(/^#+/, '').trim()).filter(Boolean))];
        const topicTitle = String(body.topicTitle ?? '').trim();
        if (topicTitle && codePointLength(topicTitle) > TOPIC_TITLE_MAX) return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
        if (body.topicNote !== undefined && codePointLength(String(body.topicNote).trim()) > TOPIC_CONTEXT_NOTE_MAX) {
          return { kind: 'error', status: 400, error: t('limits.topicNoteTooLong') };
        }
        if (activeTab === 'curation' || body.topicIds !== undefined) {
          const rawIds = body.topicIds;
          const submitted = [...new Set((Array.isArray(rawIds) ? rawIds.map(String) : rawIds ? [String(rawIds)] : []).map(s => s.trim()).filter(Boolean))];
          const allTopics = await db.queryAll<{ id: string; slug: string | null; title: string }>(`SELECT id, slug, title FROM topics`);
          const attachedIds = new Set<string>();
          const attachedTitles: string[] = [];
          const now = new Date().toISOString();
          for (const key of submitted) {
            let tp = key.startsWith('tag:')
              ? allTopics.find(row => row.title === key.slice(4).trim())
              : allTopics.find(row => row.id === key || row.slug === key);
            if (!tp && allTopics.length < TOPIC_MAX_COUNT) {
              const nextTitle = (key.startsWith('tag:') ? key.slice(4) : key).trim();
              if (nextTitle && codePointLength(nextTitle) <= TOPIC_TITLE_MAX) {
                const inserted = await db.queryOne<{ id: string; slug: string | null; title: string }>(
                  `INSERT INTO topics (id, slug, title, description, created_at, updated_at) VALUES ($1, $1, $2, $2, $3, $3) RETURNING id, slug, title`,
                  [`tp-${randomUUID().slice(0, 10)}`, nextTitle, now],
                );
                if (inserted) {
                  tp = inserted;
                  allTopics.push(tp);
                }
              }
            }
            if (tp) {
              attachedIds.add(tp.id);
              attachedTitles.push(tp.title);
              const score = normalizeRating(body[`topicScore_${key}`] ?? body[`topicScore_${tp.id}`]) ?? null;
              const note = String(body[`topicNote_${key}`] ?? body[`topicNote_${tp.id}`] ?? '').trim();
              await db.query(
                `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at)
                 VALUES ($1, $2, $3, $4, $5, 0, $6)
                 ON CONFLICT (topic_id, work_id) DO UPDATE SET context_note = EXCLUDED.context_note, topic_score = EXCLUDED.topic_score`,
                [`ti-${randomUUID().slice(0, 12)}`, tp.id, workRow.id, truncateCodePoints(note, TOPIC_CONTEXT_NOTE_MAX), score, now],
              );
            }
          }
          for (const tp of allTopics) {
            if (!attachedIds.has(tp.id)) {
              await db.query(`DELETE FROM topic_items WHERE topic_id = $1 AND work_id = $2`, [tp.id, workRow.id]);
            }
          }
          patch.tags = [...new Set(attachedTitles)].slice(0, 50);
        } else {
          patch.tags = tags.slice(0, 50);
        }
      }

      if (!isScopedTab || activeTab === 'media') {
        const rawSort = body.sortTitle !== undefined ? String(body.sortTitle ?? '').trim() : (prevState?.sort_title ?? '');
        const rawAlias = body.aliasTitle !== undefined ? String(body.aliasTitle ?? '').trim() : '';
        const rawCover = body.customCoverUrl !== undefined ? String(body.customCoverUrl ?? '').trim() : (prevState?.custom_cover_url ?? '');
        const rawBackdrop = body.customBackdropUrl !== undefined ? String(body.customBackdropUrl ?? '').trim() : (prevState?.custom_backdrop_url ?? '');
        if (codePointLength(rawSort) > SORT_TITLE_MAX) return { kind: 'error', status: 400, error: t('limits.sortTitleTooLong') };
        if (rawAlias && codePointLength(rawAlias) > WORK_TITLE_MAX) return { kind: 'error', status: 400, error: t('limits.workTitleTooLong') };
        if (rawCover.length > URL_MAX || rawBackdrop.length > URL_MAX) return { kind: 'error', status: 400, error: t('limits.urlTooLong') };

        let nextNsfw = Boolean(workRow.is_nsfw);
        const rawNsfw = body.isNsfw;
        if (input.isJson && rawNsfw !== undefined) nextNsfw = Boolean(rawNsfw);
        else if (!input.isJson && (body.isNsfwPresent === '1' || rawNsfw !== undefined)) {
          nextNsfw = rawNsfw === true || rawNsfw === 'true' || rawNsfw === 'on' || rawNsfw === '1';
        }
        let nextTitles = safeJsonParse<Record<string, string[]>>(workRow.titles_i18n_json, {});
        if (rawAlias) nextTitles = mergeTitlesI18n(nextTitles, [{ title: rawAlias }]);
        await db.query(
          `UPDATE works SET is_nsfw = $1, titles_i18n_json = $2, updated_at = $3 WHERE id = $4`,
          [nextNsfw, JSON.stringify(nextTitles), new Date().toISOString(), workRow.id],
        );
        const defaultTitle = cleanWorkTitle(localizedWorkTitle(mapWork(workRow, [])) || workRow.primary_title);
        patch.sortTitle = rawSort && rawSort !== defaultTitle ? rawSort : null;
        patch.customCoverUrl = rawCover && rawCover !== (workRow.cover_url || '') ? (httpUrl(rawCover) ?? null) : null;
        patch.customBackdropUrl = rawBackdrop && rawBackdrop !== (workRow.backdrop_url || '') ? (httpUrl(rawBackdrop) ?? null) : null;
        if (body.allowComments !== undefined) {
          patch.allowComments = input.isJson ? body.allowComments !== false : body.allowComments === 'on' || body.allowComments === 'true' || body.allowComments === '1';
        }
      }

      patch.defaultVisibility = owner.defaultWorkVisibility;
      const savedRow = await upsertWorkState(db, workRow, refRow, patch);
      const refs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [workRow.id]);
      const updatedWork = (await db.queryOne<WorkRow>(`SELECT * FROM works WHERE id = $1`, [workRow.id])) ?? workRow;
      return { kind: 'saved_state', state: mapUserState(savedRow, mapWork(updatedWork, refs, savedRow)) };
    },

    async deleteWorkAlias(
      handle: string,
      workId: string,
      input: { locale: string; title: string },
    ): Promise<DeleteWorkAliasResult> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return { ok: false, status: 404, error: t('sources.workNotFound') };
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return { ok: false, status: 404, error: t('sources.workNotFound') };
      const cur = safeJsonParse<Record<string, string[]>>(found.row.titles_i18n_json, {});
      const { next, removed } = removeWorkTitleAlias(cur, input.locale, input.title);
      if (!removed) return { ok: false, status: 404, error: t('workEdit.aliasRemoveFailed') };
      await db.query(`UPDATE works SET titles_i18n_json = $1, updated_at = $2 WHERE id = $3`, [
        JSON.stringify(next),
        new Date().toISOString(),
        found.row.id,
      ]);
      return { ok: true, titlesI18n: next, message: t('workEdit.aliasRemoved') };
    },

    async deleteWorkFromLibrary(handle: string, workId: string): Promise<void> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return;
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return;
      await db.transaction(async tx => {
        await tx.query(`DELETE FROM topic_items WHERE work_id = $1`, [found.row.id]);
        await tx.query(`DELETE FROM work_states WHERE work_id = $1`, [found.row.id]);
      });
    },

    async linkWorkSource(handle: string, workId: string, input: LinkWorkSourceInput): Promise<LinkWorkSourceResult> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return { ok: false, status: 404, error: t('sources.workNotFound') };
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return { ok: false, status: 404, error: t('sources.workNotFound') };

      let ns = (input.namespace ?? '').trim().toLowerCase();
      let extId = (input.externalId ?? '').trim();
      let canonical = httpUrl(input.canonicalUrl) ?? httpUrl(input.url);
      let extractedTitle = input.title?.trim();
      let originalTitle = input.originalTitle?.trim();
      let localizedTitles = input.localizedTitles;
      let isNsfw = input.isNsfw === true;

      if (!ns || !extId) {
        const raw = (input.url ?? input.sourceInput ?? '').trim();
        if (!raw) return { ok: false, status: 400, error: t('sources.emptyInput') };
        if (/^https?:\/\//i.test(raw)) {
          const safe = httpUrl(raw);
          if (!safe) return { ok: false, status: 400, error: t('sources.invalidInput') };
          const ext = await extractFromHtmlAndUrl({ url: safe, html: '' });
          ns = ext.namespace.toLowerCase();
          extId = ext.externalId;
          canonical = canonical || ext.canonicalUrl || safe;
          extractedTitle = extractedTitle || ext.extractedTitle;
          originalTitle = originalTitle || ext.originalTitle;
          localizedTitles = localizedTitles ?? ext.localizedTitles;
          isNsfw = isNsfw || ext.isNsfw === true;
        } else {
          const shorthand = parseSourceShorthand(raw);
          if (!shorthand) return { ok: false, status: 400, error: t('sources.invalidInput') };
          ns = shorthand.namespace.toLowerCase();
          extId = shorthand.externalId;
          canonical = canonical || shorthand.canonicalUrl;
        }
      }

      isNsfw = isNsfw || isAdultNamespace(ns);
      canonical = canonical || canonicalUrlForSource(ns, extId, found.row.public_id);
      const existing = await db.queryOne<SourceRefRow>(
        `SELECT * FROM source_refs WHERE LOWER(namespace) = LOWER($1) AND external_id = $2 LIMIT 1`,
        [ns, extId],
      );
      const entries = collectTitleEntriesFromSource({ title: extractedTitle, originalTitle, localizedTitles, namespace: ns, externalId: extId });
      const mergedTitles = mergeTitlesI18n(safeJsonParse(found.row.titles_i18n_json, {}), entries);

      if (existing) {
        if (existing.work_id === found.row.id) {
          await db.query(
            `UPDATE works SET is_nsfw = $1, titles_i18n_json = $2, updated_at = $3 WHERE id = $4`,
            [Boolean(found.row.is_nsfw) || isNsfw, JSON.stringify(mergedTitles), new Date().toISOString(), found.row.id],
          );
          const mappedExisting = mapSourceRef(existing, found.row.public_id);
          const badgeInfo = resolveSourceBadge(mappedExisting);
          return {
            ok: true,
            status: 'already_linked',
            workId: found.row.public_id,
            canonicalKey: found.row.public_id,
            sourceRef: mappedExisting,
            verified: badgeInfo.verified,
            badge: badgeInfo.badge,
            deduplicated: true,
            message: t('sources.alreadyLinked'),
          };
        }
        return { ok: false, status: 409, error: 'source_conflict' };
      }

      const inserted = (await db.queryOne<SourceRefRow>(
        `INSERT INTO source_refs (id, work_id, namespace, external_id, canonical_url, label, extracted_title, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [`sr-${randomUUID().slice(0, 12)}`, found.row.id, ns, extId, canonical, ns, extractedTitle || found.row.primary_title, new Date().toISOString()],
      ))!;
      await db.query(
        `UPDATE works SET is_nsfw = $1, titles_i18n_json = $2, updated_at = $3 WHERE id = $4`,
        [Boolean(found.row.is_nsfw) || isNsfw, JSON.stringify(mergedTitles), new Date().toISOString(), found.row.id],
      );
      const mappedInserted = mapSourceRef(inserted, found.row.public_id);
      const badgeInfo = resolveSourceBadge(mappedInserted);
      return {
        ok: true,
        status: 'linked',
        workId: found.row.public_id,
        canonicalKey: found.row.public_id,
        sourceRef: mappedInserted,
        verified: badgeInfo.verified,
        badge: badgeInfo.badge,
        message: t('sources.linkedSuccess'),
      };
    },

    async unlinkWorkSource(handle: string, workId: string, sourceRefId: string): Promise<UnlinkWorkSourceResult> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return { ok: false, status: 404, error: t('sources.workNotFound') };
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return { ok: false, status: 404, error: t('sources.workNotFound') };
      const refs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [found.row.id]);
      if (!refs.some(r => r.id === sourceRefId)) return { ok: false, status: 404, error: t('sources.sourceNotFound') };
      if (refs.length <= 1) return { ok: false, status: 400, error: t('sources.cannotUnlinkLast') };
      const nextPrimary = refs.find(r => r.id !== sourceRefId)!;
      await db.transaction(async tx => {
        await tx.query(`UPDATE work_states SET primary_source_ref_id = $1 WHERE primary_source_ref_id = $2`, [nextPrimary.id, sourceRefId]);
        await tx.query(`DELETE FROM source_refs WHERE id = $1`, [sourceRefId]);
      });
      return {
        ok: true,
        status: 'unlinked',
        workId: found.row.public_id,
        canonicalKey: found.row.public_id,
        removedSourceRefId: sourceRefId,
        message: t('sources.unlinkedSuccess'),
      };
    },
  };
}
