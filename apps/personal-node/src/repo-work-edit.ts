import { randomUUID } from 'node:crypto';
import {
  addWorkSearchAlias, checkWorkEquivalenceCompatibility, cleanWorkTitle, codePointLength, collectTitleEntriesFromSource, extractFromHtmlAndUrl,
  getWorkEquivalenceErrorMessage, httpUrl, isAdultNamespace, isVerifiedSourceRef, localizedWorkTitle, mergeTitlesI18n, normalizeRating,
  parseSourceShorthand, removeWorkTitleAlias, resolveSourceBadge, REVIEW_NOTE_MAX_WEIGHT,
  SORT_TITLE_MAX, STATUS_TEXT_MAX, t, titlesI18nEqual, TOPIC_CONTEXT_NOTE_MAX, TOPIC_MAX_COUNT, TOPIC_TITLE_MAX,
  truncateCodePoints, URL_MAX, weightedTextLength, WORK_SEARCH_ALIASES_KEY,
  type AddWorkAliasResult, type DeleteWorkAliasResult, type LinkWorkSourceInput, type LinkWorkSourceResult,
  type UnlinkWorkSourceResult, type WorkEditMutationInput, type WorkEditMutationResult, type WorkEditPageData,
} from '@touched/web';
import type { PersonalNodeDb } from './db.js';
import { ensurePrimarySourceRef, findWorkRowByAnyKey, loadFullSnapshot, loadOwnerConfig } from './repo-loader.js';
import {
  canonicalUrlForSource, mapSourceRef, mapUserState, mapWork, safeJsonParse,
  type SourceRefRow, type WorkRow, type WorkStateRow,
} from './repo-types.js';
import { applyWorkStateOverlayColumns, resolveWorkEditOverlayFields, type PersonalOverlayPatch } from './repo-work-edit-overlay.js';
import { upsertWorkState } from './repo-works.js';

function aliasErrorMessage(reason: 'empty' | 'too_long' | 'placeholder' | 'cap_exceeded'): string {
  if (reason === 'too_long') return t('limits.workTitleTooLong');
  if (reason === 'cap_exceeded') return t('workEdit.aliasCapReached');
  if (reason === 'placeholder') return t('workEdit.aliasInvalid');
  return t('workEdit.aliasEmpty');
}

const SUSPICIOUS_ALIAS_RE =
  /(?:https?:\/\/|www\.|\.(?:com|net|org|cn|jp|io|cc|tv|xyz|me)\b|t\.me\/|加微|(?:^|[^a-z])vx|qq群|免费看|在线观看|资源下载|破解版|官方网址|点此)/i;

const isDataImageUri = (u: string | null | undefined) => /^data:image\//i.test((u || '').trim());

function parsePersonalMediaUrl(
  rawInput: unknown,
  currentVal: string | null | undefined,
  defaultVal: string,
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (rawInput === undefined) return { ok: true, value: currentVal ?? null };
  const raw = String(rawInput ?? '').trim();
  if (!raw || isDataImageUri(raw) || raw === defaultVal) return { ok: true, value: null };
  if (raw.length > URL_MAX) return { ok: false, error: t('limits.urlTooLong') };
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return { ok: false, error: 'Image URL must use https://' };
    }
    return { ok: true, value: raw };
  } catch (error) {
    console.warn('[personal-node] Invalid custom media URL:', error);
    return { ok: false, error: 'Image URL must use https://' };
  }
}

export function createWorkEditOperations(db: PersonalNodeDb) {
  return {
    async getWorkEditPageData(handle: string, workId: string, options?: { media?: boolean }): Promise<WorkEditPageData | null> {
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
        mergeLibraryWorks: options?.media && snap.study.states.some(st => st.workId === work.id)
          ? snap.study.states
            .filter(st => st.workId !== work.id && Object.hasOwn(snap.worksMap, st.workId))
            .map(st => snap.worksMap[st.workId])
          : undefined,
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
      if (activeTab === 'media' && !prevState) {
        return { kind: 'error', status: 403, error: t('workEdit.mustOwnToEditMedia') };
      }
      const patch: Parameters<typeof upsertWorkState>[3] = {};
      let overlayPatch: PersonalOverlayPatch | null = null;
      let shouldBumpUpdatedAt = !prevState;

      if (!isScopedTab || activeTab === 'general') {
        const rawPlacement = String(body.placement ?? '').trim();
        const rawTier = String(body.rating ?? body.systemList ?? 'ready').trim();
        const parsedRating = normalizeRating(rawTier) ?? null;
        const isArchive = rawPlacement === 'inbox' || body.systemList === 'archive' || rawTier === 'archive';
        const statusText = String(body.statusText ?? body.partContext ?? '').trim();
        const summaryNote = String(body.note ?? body.summaryNote ?? '').trim();
        if (codePointLength(statusText) > STATUS_TEXT_MAX) return { kind: 'error', status: 400, error: t('limits.statusTooLong') };
        if (weightedTextLength(summaryNote) > REVIEW_NOTE_MAX_WEIGHT) return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
        const nextSysList = isArchive ? 'archive' : parsedRating ? String(parsedRating) : 'ready';
        const nextRating = isArchive ? null : parsedRating;
        const nextVisibility = body.visibility === 'private' ? 'private' : 'public';
        if (
          prevState &&
          (nextSysList !== prevState.system_list ||
            nextRating !== (prevState.rating ?? null) ||
            summaryNote !== (prevState.summary_note ?? '') ||
            statusText !== (prevState.status_text ?? '') ||
            (prevState.visibility === 'private' && nextVisibility === 'public'))
        ) {
          shouldBumpUpdatedAt = true;
        }
        patch.systemList = nextSysList;
        patch.rating = nextRating;
        patch.statusText = statusText;
        patch.summaryNote = summaryNote;
        patch.visibility = nextVisibility;
      }

      if (!isScopedTab || activeTab === 'curation') {
        const tagsProvided = body.tags !== undefined || body.tagsPresent === '1' || body.tagsPresent === true;
        const topicsProvided = body.topicsPresent === '1' || body.topicsPresent === true || body.topicIds !== undefined;
        const rawTagsList = Array.isArray(body.tags)
          ? body.tags.flatMap(tg => String(tg ?? '').split(/[,，]/))
          : String(body.tags ?? '').split(/[,，]/);
        const tags = tagsProvided
          ? [
              ...new Set(
                rawTagsList
                  .map(tg => truncateCodePoints(tg.trim().replace(/^#+/, '').trim(), 40).trim())
                  .filter(Boolean),
              ),
            ]
          : [];
        if (tagsProvided) {
          const otherRows = await db.queryAll<{ work_id: string; tags_json: string }>(
            `SELECT work_id, tags_json FROM work_states`,
          );
          const allTags = new Set([
            ...otherRows.filter(r => r.work_id !== workRow.id).flatMap(r => safeJsonParse<string[]>(r.tags_json, [])),
            ...tags,
          ]);
          if (tags.length > 50 || allTags.size > 50) return { kind: 'error', status: 400, error: t('organizationLimit') };
          patch.tags = tags.slice(0, 50);
        }
        const topicTitle = String(body.topicTitle ?? '').trim();
        if (topicTitle && codePointLength(topicTitle) > TOPIC_TITLE_MAX) return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
        if (body.topicNote !== undefined && codePointLength(String(body.topicNote).trim()) > TOPIC_CONTEXT_NOTE_MAX) {
          return { kind: 'error', status: 400, error: t('limits.topicNoteTooLong') };
        }
        if (topicsProvided || topicTitle) {
          const allTopics = await db.queryAll<{ id: string; slug: string | null; title: string }>(`SELECT id, slug, title FROM topics`);
          const now = new Date().toISOString();
          if (topicTitle && !allTopics.some(tp => tp.title === topicTitle) && allTopics.length >= TOPIC_MAX_COUNT) {
            return { kind: 'error', status: 400, error: t('organizationLimit') };
          }
          if (topicsProvided) {
            const rawIds = body.topicIds;
            const submitted = [...new Set((Array.isArray(rawIds) ? rawIds.map(String) : rawIds ? [String(rawIds)] : []).map(s => s.trim()).filter(Boolean))];
            const attachedIds = new Set<string>();
            for (const key of submitted) {
              const isPrefixedNew = key.startsWith('new:') || key.startsWith('tag:');
              const nextTitle = (isPrefixedNew ? key.slice(4) : key).trim();
              let tp = isPrefixedNew
                ? allTopics.find(row => row.title === nextTitle)
                : allTopics.find(row => row.id === key || row.slug === key || row.title === key);
              if (!tp && nextTitle) {
                if (codePointLength(nextTitle) > TOPIC_TITLE_MAX) return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
                if (allTopics.length >= TOPIC_MAX_COUNT) return { kind: 'error', status: 400, error: t('organizationLimit') };
                const inserted = await db.queryOne<{ id: string; slug: string | null; title: string }>(
                  `INSERT INTO topics (id, slug, title, description, created_at, updated_at) VALUES ($1, $1, $2, $2, $3, $3) RETURNING id, slug, title`,
                  [`tp-${randomUUID().slice(0, 10)}`, nextTitle, now],
                );
                if (inserted) {
                  tp = inserted;
                  allTopics.push(tp);
                }
              }
              if (tp) {
                attachedIds.add(tp.id);
                const score = normalizeRating(body[`topicScore_${key}`] ?? body[`topicScore_${tp.id}`]) ?? null;
                const note = String(body[`topicNote_${key}`] ?? body[`topicNote_${tp.id}`] ?? '').trim();
                if (codePointLength(note) > TOPIC_CONTEXT_NOTE_MAX) return { kind: 'error', status: 400, error: t('limits.topicNoteTooLong') };
                await db.query(
                  `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at)
                   VALUES ($1, $2, $3, $4, $5, 0, $6)
                   ON CONFLICT (topic_id, work_id) DO UPDATE SET context_note = EXCLUDED.context_note, topic_score = EXCLUDED.topic_score`,
                  [`ti-${randomUUID().slice(0, 12)}`, tp.id, workRow.id, note, score, now],
                );
              }
            }
            for (const tp of allTopics) {
              if (!attachedIds.has(tp.id)) {
                await db.query(`DELETE FROM topic_items WHERE topic_id = $1 AND work_id = $2`, [tp.id, workRow.id]);
              }
            }
          }
          if (topicTitle) {
            let tp = allTopics.find(row => row.title === topicTitle);
            if (!tp) {
              if (allTopics.length >= TOPIC_MAX_COUNT) return { kind: 'error', status: 400, error: t('organizationLimit') };
              tp = await db.queryOne<{ id: string; slug: string | null; title: string }>(
                `INSERT INTO topics (id, slug, title, description, created_at, updated_at) VALUES ($1, $1, $2, $2, $3, $3) RETURNING id, slug, title`,
                [`tp-${randomUUID().slice(0, 10)}`, topicTitle, now],
              ) ?? undefined;
            }
            if (tp) {
              const existingItem = await db.queryOne<{ topic_score: number | null }>(
                `SELECT topic_score FROM topic_items WHERE topic_id = $1 AND work_id = $2 LIMIT 1`,
                [tp.id, workRow.id],
              );
              const score = normalizeRating(body.topicScore) ?? existingItem?.topic_score ?? patch.rating ?? prevState?.rating ?? 5;
              const note = String(body.topicNote ?? '').trim();
              await db.query(
                `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at)
                 VALUES ($1, $2, $3, $4, $5, 0, $6)
                 ON CONFLICT (topic_id, work_id) DO UPDATE SET context_note = EXCLUDED.context_note, topic_score = EXCLUDED.topic_score`,
                [`ti-${randomUUID().slice(0, 12)}`, tp.id, workRow.id, truncateCodePoints(note, TOPIC_CONTEXT_NOTE_MAX), score, now],
              );
            }
          }
        }
      }

      if (!isScopedTab || activeTab === 'media') {
        const defaultTitle = cleanWorkTitle(localizedWorkTitle(mapWork(workRow, [])) || workRow.primary_title);
        const overlayRes = resolveWorkEditOverlayFields(body, prevState, defaultTitle);
        if (!overlayRes.ok) return { kind: 'error', status: 400, error: overlayRes.error };
        if (overlayRes.changed) overlayPatch = overlayRes.values;
        if (body.customTitle !== undefined) {
          patch.sortTitle = overlayRes.values.customTitle;
        } else if (body.sortTitle !== undefined) {
          const rawSort = String(body.sortTitle ?? '').trim();
          if (codePointLength(rawSort) > SORT_TITLE_MAX) return { kind: 'error', status: 400, error: t('limits.sortTitleTooLong') };
          patch.sortTitle = rawSort && rawSort !== defaultTitle ? rawSort : null;
        }

        const coverRes = parsePersonalMediaUrl(body.customCoverUrl, prevState?.custom_cover_url, workRow.cover_url || '');
        if (!coverRes.ok) return { kind: 'error', status: 400, error: coverRes.error };
        patch.customCoverUrl = coverRes.value;

        const backdropRes = parsePersonalMediaUrl(body.customBackdropUrl, prevState?.custom_backdrop_url, workRow.backdrop_url || '');
        if (!backdropRes.ok) return { kind: 'error', status: 400, error: backdropRes.error };
        patch.customBackdropUrl = backdropRes.value;

        const hasCustomNsfw = body.customNsfw !== undefined;
        const rawAlias = body.aliasTitle !== undefined ? String(body.aliasTitle ?? '').trim() : '';
        let nextNsfw = Boolean(workRow.is_nsfw);
        const rawNsfw = body.isNsfw;
        if (!hasCustomNsfw) {
          if (input.isJson && rawNsfw !== undefined) nextNsfw = Boolean(rawNsfw);
          else if (!input.isJson && (body.isNsfwPresent === '1' || rawNsfw !== undefined)) {
            nextNsfw = rawNsfw === true || rawNsfw === 'true' || rawNsfw === 'on' || rawNsfw === '1';
          }
          const workRefs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [workRow.id]);
          if (workRefs.some(r => isAdultNamespace(r.namespace))) nextNsfw = true;
        }
        let nextTitles = safeJsonParse<Record<string, string[]>>(workRow.titles_i18n_json, {});
        if (rawAlias) {
          if (SUSPICIOUS_ALIAS_RE.test(rawAlias)) {
            return { kind: 'error', status: 400, error: t('workEdit.aliasSuspiciousBlocked') };
          }
          const aliasRes = addWorkSearchAlias(nextTitles, {
            title: rawAlias,
            primaryTitle: workRow.primary_title,
          });
          if (!aliasRes.ok) return { kind: 'error', status: 400, error: aliasErrorMessage(aliasRes.reason) };
          nextTitles = aliasRes.next;
        }
        await db.query(
          `UPDATE works SET is_nsfw = $1, titles_i18n_json = $2, updated_at = $3 WHERE id = $4`,
          [nextNsfw, JSON.stringify(nextTitles), new Date().toISOString(), workRow.id],
        );
        if (body.allowComments !== undefined) {
          patch.allowComments = input.isJson ? body.allowComments !== false : body.allowComments === 'on' || body.allowComments === 'true' || body.allowComments === '1';
        }
      }

      patch.defaultVisibility = owner.defaultWorkVisibility;
      if (prevState && !shouldBumpUpdatedAt) patch.updatedAt = prevState.updated_at;
      let savedRow = await upsertWorkState(db, workRow, refRow, patch);
      if (overlayPatch) {
        savedRow = await applyWorkStateOverlayColumns(db, savedRow.id, overlayPatch, savedRow);
      }
      const refs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [workRow.id]);
      const updatedWork = (await db.queryOne<WorkRow>(`SELECT * FROM works WHERE id = $1`, [workRow.id])) ?? workRow;
      return { kind: 'saved_state', state: mapUserState(savedRow, mapWork(updatedWork, refs, savedRow)) };
    },

    async addWorkAlias(
      handle: string,
      workId: string,
      input: { title: string; locale?: string },
    ): Promise<AddWorkAliasResult> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return { ok: false, status: 403, error: t('ownStudyOnly') };
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return { ok: false, status: 404, error: t('sources.workNotFound') };
      const stateRow = await db.queryOne<{ id: string }>(`SELECT id FROM work_states WHERE work_id = $1 LIMIT 1`, [found.row.id]);
      if (!stateRow) return { ok: false, status: 403, error: t('ownStudyOnly') };
      const cur = safeJsonParse<Record<string, string[]>>(found.row.titles_i18n_json, {});
      if (SUSPICIOUS_ALIAS_RE.test(input.title)) {
        return { ok: false, status: 400, error: t('workEdit.aliasSuspiciousBlocked') };
      }
      const added = addWorkSearchAlias(cur, {
        title: input.title,
        primaryTitle: found.row.primary_title,
      });
      if (!added.ok) return { ok: false, status: 400, error: aliasErrorMessage(added.reason) };
      if (!titlesI18nEqual(cur, added.next)) {
        await db.query(`UPDATE works SET titles_i18n_json = $1, updated_at = $2 WHERE id = $3`, [
          JSON.stringify(added.next),
          new Date().toISOString(),
          found.row.id,
        ]);
      }
      return {
        ok: true, locale: added.locale, badge: added.badge, title: added.title, duplicate: added.duplicate,
        titlesI18n: added.next, message: added.duplicate ? t('workEdit.aliasDuplicate') : t('workEdit.aliasAdded'),
      };
    },

    async deleteWorkAlias(handle: string, workId: string, input: { locale?: string; title: string }): Promise<DeleteWorkAliasResult> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return { ok: false, status: 404, error: t('sources.workNotFound') };
      const found = await findWorkRowByAnyKey(db, workId);
      if (!found) return { ok: false, status: 404, error: t('sources.workNotFound') };
      const cur = safeJsonParse<Record<string, string[]>>(found.row.titles_i18n_json, {});
      const { next, removed } = removeWorkTitleAlias(cur, input.locale || WORK_SEARCH_ALIASES_KEY, input.title);
      if (!removed) return { ok: false, status: 404, error: t('workEdit.aliasRemoveFailed') };
      await db.query(`UPDATE works SET titles_i18n_json = $1, updated_at = $2 WHERE id = $3`, [JSON.stringify(next), new Date().toISOString(), found.row.id]);
      return { ok: true, titlesI18n: next, message: t('workEdit.aliasRemoved') };
    },

    async deleteWorkFromLibrary(handle: string, workId: string): Promise<void> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return;
      await db.transaction(async tx => {
        // Match the merge writer's table order before touching child tables.
        if (tx.kind === 'postgres') await tx.query(`LOCK TABLE works IN ROW EXCLUSIVE MODE`);
        const found = await findWorkRowByAnyKey(tx, workId);
        if (!found || found.matchedVia === 'merged') return;
        const id = found.row.id;
        // Hold the FK parent lock before checking whether any anchors remain.
        const locked = await tx.queryOne(`SELECT id FROM works WHERE id = $1 FOR UPDATE`, [id]);
        if (!locked) return;
        await tx.query(`DELETE FROM topic_items WHERE work_id = $1`, [id]);
        const removed = await tx.queryOne(`DELETE FROM work_states WHERE work_id = $1 RETURNING id`, [id]);
        if (!removed) return;
        const anchors = await tx.queryOne(`SELECT 1 FROM work_states WHERE work_id = $1
          UNION ALL SELECT 1 FROM article_works WHERE work_id = $1
          UNION ALL SELECT 1 FROM topic_items WHERE work_id = $1
          UNION ALL SELECT 1 FROM work_merge_redirects WHERE work_id = $1
          UNION ALL SELECT 1 FROM work_revisions WHERE action = 'merge' AND reverted_at IS NULL
            AND (primary_work_id = $1 OR secondary_work_id = $1)
          LIMIT 1`, [id]);
        if (anchors) return;
        const refs = await tx.queryAll<SourceRefRow>(
          `SELECT * FROM source_refs WHERE work_id = $1 ORDER BY id FOR UPDATE`, [id],
        );
        if (refs.some(ref => isVerifiedSourceRef({ namespace: ref.namespace, canonicalUrl: ref.canonical_url }))) return;
        // Legacy cross-work primary refs must not be silently nulled by the cascade.
        if (refs.length && await tx.queryOne(
          `SELECT 1 FROM work_states WHERE primary_source_ref_id = ANY($1::text[]) LIMIT 1`,
          [refs.map(ref => ref.id)],
        )) return;
        await tx.query(`DELETE FROM works WHERE id = $1`, [id]); // cascades orphan source_refs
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
      let incomingCategory = input.category;
      let incomingSubtype = input.subtype?.trim() || undefined;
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
          if (!incomingCategory && !(ns === 'bangumi' && !extId.toLowerCase().startsWith('ep'))) {
            incomingCategory = ext.extractedCategory;
          }
          incomingSubtype = incomingSubtype || ext.extractedSubtype;
          isNsfw = isNsfw || ext.isNsfw === true;
        } else {
          const shorthand = parseSourceShorthand(raw);
          if (!shorthand) return { ok: false, status: 400, error: t('sources.invalidInput') };
          ns = shorthand.namespace.toLowerCase();
          extId = shorthand.externalId;
          canonical = canonical || shorthand.canonicalUrl;
          if (!incomingCategory && !(ns === 'bangumi' && !extId.toLowerCase().startsWith('ep'))) {
            incomingCategory = shorthand.category;
          }
          incomingSubtype = incomingSubtype || shorthand.subtype;
        }
      }

      isNsfw = isNsfw || isAdultNamespace(ns);
      canonical = canonical || canonicalUrlForSource(ns, extId, found.row.public_id);
      const existingRefs = await db.queryAll<SourceRefRow>(`SELECT * FROM source_refs WHERE work_id = $1`, [found.row.id]);
      const eqCompat = checkWorkEquivalenceCompatibility(
        {
          category: found.row.category,
          subtype: found.row.subtype,
          sourceRefs: existingRefs.map(r => ({ namespace: r.namespace, externalId: r.external_id, canonicalUrl: r.canonical_url })),
        },
        {
          category: incomingCategory,
          subtype: incomingSubtype,
          sourceRefs: [{ namespace: ns, externalId: extId, canonicalUrl: canonical, extractedCategory: incomingCategory, extractedSubtype: incomingSubtype }],
        },
      );
      if (!eqCompat.compatible) {
        return { ok: false, status: 409, error: eqCompat.code, message: getWorkEquivalenceErrorMessage(eqCompat.code) };
      }
      const existing = await db.queryOne<SourceRefRow>(`SELECT * FROM source_refs WHERE LOWER(namespace) = LOWER($1) AND external_id = $2 LIMIT 1`, [ns, extId]);
      const entries = collectTitleEntriesFromSource({ title: extractedTitle, originalTitle, localizedTitles, namespace: ns, externalId: extId });
      const mergedTitles = mergeTitlesI18n(safeJsonParse(found.row.titles_i18n_json, {}), entries);

      if (existing) {
        if (existing.work_id !== found.row.id) return { ok: false, status: 409, error: 'source_conflict' };
        await db.query(`UPDATE works SET is_nsfw = $1, titles_i18n_json = $2, updated_at = $3 WHERE id = $4`, [Boolean(found.row.is_nsfw) || isNsfw, JSON.stringify(mergedTitles), new Date().toISOString(), found.row.id]);
        const mappedExisting = mapSourceRef(existing, found.row.public_id);
        const badgeInfo = resolveSourceBadge(mappedExisting);
        return {
          ok: true, status: 'already_linked', workId: found.row.public_id, canonicalKey: found.row.public_id,
          sourceRef: mappedExisting, verified: badgeInfo.verified, badge: badgeInfo.badge, deduplicated: true, message: t('sources.alreadyLinked'),
        };
      }

      const inserted = (await db.queryOne<SourceRefRow>(
        `INSERT INTO source_refs (id, work_id, namespace, external_id, canonical_url, label, extracted_title, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [`sr-${randomUUID().slice(0, 12)}`, found.row.id, ns, extId, canonical, ns, extractedTitle || found.row.primary_title, new Date().toISOString()],
      ))!;
      await db.query(`UPDATE works SET is_nsfw = $1, titles_i18n_json = $2, updated_at = $3 WHERE id = $4`, [Boolean(found.row.is_nsfw) || isNsfw, JSON.stringify(mergedTitles), new Date().toISOString(), found.row.id]);
      const mappedInserted = mapSourceRef(inserted, found.row.public_id);
      const badgeInfo = resolveSourceBadge(mappedInserted);
      return {
        ok: true, status: 'linked', workId: found.row.public_id, canonicalKey: found.row.public_id,
        sourceRef: mappedInserted, verified: badgeInfo.verified, badge: badgeInfo.badge, message: t('sources.linkedSuccess'),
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
        ok: true, status: 'unlinked', workId: found.row.public_id, canonicalKey: found.row.public_id,
        removedSourceRefId: sourceRefId, message: t('sources.unlinkedSuccess'),
      };
    },
  };
}
