import { randomUUID } from 'node:crypto';
import {
  codePointLength,
  filterPublicSourceRefs,
  getSystemList,
  isWorkNsfw,
  normalizeRating,
  normalizeTopicVisibility,
  parseTopicVisibilityStrict,
  parseValidatedTierLabelsInput,
  REVIEW_NOTE_MAX_WEIGHT,
  shouldHideNsfwOnSpace,
  t,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_DESC_MAX,
  TOPIC_MAX_COUNT,
  TOPIC_TITLE_MAX,
  weightedTextLength,
  type DemoTopic,
  type PosterStudioData,
  type SaveTopicInput,
  type SaveTopicResult,
  type TierBatchResult,
  type TierMoveResult,
  type TopicEditPageData,
  type TopicPageData,
  type TopicPageItemData,
} from '@touched/web';
import type { PersonalNodeDb } from './db.js';
import { generateUniqueSlug, loadFullSnapshot, loadOwnerConfig } from './repo-loader.js';
import { safeJsonParse, type TopicRow } from './repo-types.js';

export function createTopicsOperations(db: PersonalNodeDb) {
  return {
    async getPosterStudioData(handle: string, viewerHandle: string | null): Promise<PosterStudioData | null> {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return null;
      const isOwner = viewerHandle === snap.owner.handle;
      const visibleStates = isOwner ? snap.study.states : snap.study.states.filter(st => st.visibility !== 'private');
      const visibleTopics = isOwner ? snap.topics : snap.topics.filter(tp => normalizeTopicVisibility(tp.visibility) === 'public');
      const avatars: Record<string, string> = snap.owner.avatarUrl ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl } : {};
      return { study: { ...snap.study, states: visibleStates, topics: visibleTopics }, works: snap.worksMap, tierLabels: snap.owner.tierLabels, avatars };
    },

    async getTopicPageData(
      topicId: string,
      viewerHandle: string | null,
      opts?: { expectedHandle?: string },
    ): Promise<TopicPageData | null> {
      const cleanId = (topicId || '').trim();
      if (!cleanId || cleanId === 'global' || cleanId === 'new') return null;
      const snap = await loadFullSnapshot(db);
      if (opts?.expectedHandle && opts.expectedHandle !== snap.owner.handle) return null;
      const topicRow = snap.topicRows.find(r => r.slug === cleanId || r.id === cleanId);
      if (!topicRow) return null;
      const isOwner = Boolean(viewerHandle && viewerHandle === snap.owner.handle);
      const vis = normalizeTopicVisibility(topicRow.visibility);
      if (vis === 'private' && !isOwner) return null;

      const hideNsfw = shouldHideNsfwOnSpace(isOwner ? { nsfwMode: snap.owner.nsfwMode } : null, isOwner);
      const rawItems = snap.topicItemRows
        .filter(i => i.topic_id === topicRow.id)
        .slice()
        .sort((a, b) => a.position - b.position);

      let hiddenPrivateCount = 0;
      const items: TopicPageItemData[] = [];
      const seenWorkIds = new Set<string>();
      for (const item of rawItems) {
        if (seenWorkIds.has(item.work_id)) continue;
        seenWorkIds.add(item.work_id);
        const work = snap.workByInternalId.get(item.work_id);
        if (!work) continue;
        const st = snap.stateByInternalWorkId.get(item.work_id);
        if (st && getSystemList(st) === 'archive') continue;
        const isPrivate = st?.visibility === 'private';
        if (isPrivate) {
          if (!isOwner) continue;
          hiddenPrivateCount += 1;
        }
        const scopedWork = isOwner ? work : { ...work, sourceRefs: filterPublicSourceRefs(work.sourceRefs) };
        if (hideNsfw && isWorkNsfw(scopedWork)) continue;
        const validScore = typeof item.topic_score === 'number' && item.topic_score >= 1 && item.topic_score <= 5 ? item.topic_score : 0;
        items.push({
          workId: scopedWork.id,
          work: scopedWork,
          topicScore: validScore,
          contextNote: item.context_note || '',
          sortOrder: item.position ?? 0,
          ownerState: st
            ? {
                rating: st.rating,
                systemList: getSystemList(st),
                statusText: st.statusText || st.status || '',
                summaryNote: st.summaryNote || '',
                customTitle: st.customTitle,
                customCategory: st.customCategory,
                customSubtype: st.customSubtype,
                customCreator: st.customCreator,
                customReleaseYear: st.customReleaseYear ?? null,
                customNsfw: st.customNsfw ?? null,
                customCoverUrl: st.customCoverUrl,
                sortTitle: st.sortTitle,
                visibility: st.visibility === 'private' ? 'private' : 'public',
                updatedAt: st.updatedAt,
              }
            : null,
        });
      }
      items.sort((a, b) => (b.topicScore || 0) - (a.topicScore || 0) || a.sortOrder - b.sortOrder);

      const baseTopic = snap.topics.find(tp => tp.id === (topicRow.slug || topicRow.id));
      const avatars: Record<string, string> = snap.owner.avatarUrl ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl } : {};
      return {
        topic: {
          id: topicRow.slug || topicRow.id,
          title: topicRow.title,
          description: topicRow.description || '',
          tierLabels: baseTopic?.tierLabels,
          visibility: vis,
          items: items.map(it => ({
            workId: it.workId,
            workTitle: it.work.primaryTitle,
            category: it.work.category,
            globalRating: it.ownerState?.rating ?? 0,
            topicScore: it.topicScore,
            contextNote: it.contextNote,
            sortOrder: it.sortOrder,
          })),
        },
        owner: {
          handle: snap.owner.handle,
          displayName: snap.owner.displayName,
          bio: snap.owner.bio,
          avatarUrl: snap.owner.avatarUrl || undefined,
          tierLabels: snap.owner.tierLabels,
        },
        items,
        hiddenPrivateCount,
        isOwner,
        viewerFollowingOwner: false,
        viewerLibraryWorkIds: isOwner ? items.map(it => it.workId) : [],
        avatars,
      };
    },

    async getTopicEditPageData(handle: string, topicId: string | undefined, globalTitle: string): Promise<TopicEditPageData | null> {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return null;
      let topic: DemoTopic | undefined;
      if (topicId === 'global') {
        topic = {
          id: 'global',
          title: globalTitle,
          description: '',
          isSystem: true,
          tierLabels: snap.owner.tierLabels,
          items: snap.study.states
            .filter(st => getSystemList(st) !== 'archive')
            .map(st => ({
              workId: st.workId,
              workTitle: st.workTitle,
              category: st.category,
              globalRating: st.rating ?? 0,
              topicScore: st.rating ?? 0,
              contextNote: st.summaryNote || '',
            })),
        };
      } else if (topicId) {
        topic = snap.topics.find(tp => tp.id === topicId || tp.title === topicId);
        if (!topic) return null;
      }
      const avatars: Record<string, string> = snap.owner.avatarUrl ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl } : {};
      return { handle: snap.owner.handle, study: snap.study, works: snap.worksMap, topic, tierLabels: snap.owner.tierLabels, avatars };
    },

    async saveTopic(handle: string, topicIdParam: string | undefined, input: SaveTopicInput): Promise<SaveTopicResult> {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return { kind: 'not_found' };
      const body = input.body as Record<string, any>;
      const now = new Date().toISOString();

      if (topicIdParam === 'global') {
        const parsedLabels = parseValidatedTierLabelsInput(snap.owner.tierLabels, body);
        if (!parsedLabels.ok) return { kind: 'error', status: 400, error: t('limits.tierLabelInvalid') };
        for (const st of snap.study.states) {
          if (body[`topicNote_${st.workId}`] !== undefined && weightedTextLength(String(body[`topicNote_${st.workId}`])) > REVIEW_NOTE_MAX_WEIGHT) {
            return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
          }
        }
        await db.transaction(async tx => {
          if (parsedLabels.hasInput) {
            await tx.query(
              `UPDATE node_config SET tier_labels_json = $1, updated_at = $2 WHERE id = 'owner'`,
              [parsedLabels.next ? JSON.stringify(parsedLabels.next) : null, now],
            );
          }
          const rawWorkIds = body.workIds;
          const hasWorkIds = !input.isJson || rawWorkIds !== undefined;
          const checked = new Set(Array.isArray(rawWorkIds) ? rawWorkIds.map(String) : rawWorkIds ? [String(rawWorkIds)] : []);
          for (const st of snap.study.states) {
            const wRow = snap.workRowByPublicId.get(st.workId);
            if (!wRow) continue;
            const nextNote = body[`topicNote_${st.workId}`] !== undefined ? String(body[`topicNote_${st.workId}`]).trim() : st.summaryNote;
            let nextSys = getSystemList(st);
            if (hasWorkIds) {
              if (checked.has(st.workId)) {
                if (nextSys === 'archive') nextSys = st.rating ? (String(st.rating) as typeof nextSys) : 'ready';
              } else {
                nextSys = 'archive';
                await tx.query(`DELETE FROM topic_items WHERE work_id = $1`, [wRow.id]);
              }
            }
            await tx.query(`UPDATE work_states SET summary_note = $1, system_list = $2, updated_at = $3 WHERE work_id = $4`, [nextNote, nextSys, now, wRow.id]);
          }
        });
        const refreshed = await loadOwnerConfig(db);
        return { kind: 'saved_global', tierLabels: refreshed.tierLabels };
      }

      const title = String(body.title ?? '').trim();
      const description = String(body.description ?? '').trim();
      if (!title || codePointLength(title) > TOPIC_TITLE_MAX) return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
      if (codePointLength(description) > TOPIC_DESC_MAX) return { kind: 'error', status: 400, error: t('limits.topicDescTooLong') };
      const rawVisibility = body.visibility !== undefined ? String(body.visibility).trim() : '';
      const requestedVisibility = rawVisibility ? parseTopicVisibilityStrict(rawVisibility) : null;
      if (rawVisibility && !requestedVisibility) return { kind: 'error', status: 400, error: t('topicPage.invalidVisibility') };
      const existingRow = topicIdParam
        ? snap.topicRows.find(row => row.id === topicIdParam || row.slug === topicIdParam || row.title === topicIdParam)
        : snap.topicRows.find(row => row.title === title);
      if (topicIdParam && !existingRow) return { kind: 'not_found' };
      if (!existingRow && snap.topicRows.length >= TOPIC_MAX_COUNT) return { kind: 'error', status: 400, error: t('library.themeListLimit') };
      const prevLabels = existingRow ? safeJsonParse(existingRow.tier_labels_json, undefined) : undefined;
      const parsedLabels = parseValidatedTierLabelsInput(prevLabels, body);
      if (!parsedLabels.ok) return { kind: 'error', status: 400, error: t('limits.tierLabelInvalid') };

      const topicRow = await db.transaction(async tx => {
        let row: TopicRow;
        if (existingRow) {
          const nextLabels = parsedLabels.hasInput ? (parsedLabels.next ? JSON.stringify(parsedLabels.next) : null) : existingRow.tier_labels_json;
          const nextVisibility = requestedVisibility ?? normalizeTopicVisibility(existingRow.visibility);
          row = (await tx.query<TopicRow>(
            `UPDATE topics SET title = $1, description = $2, tier_labels_json = $3, visibility = $4, updated_at = $5 WHERE id = $6 RETURNING *`,
            [title, body.description !== undefined ? description || title : existingRow.description, nextLabels, nextVisibility, now, existingRow.id],
          )).rows[0];
        } else {
          const slug = await generateUniqueSlug(tx, 'topics');
          const nextVisibility = requestedVisibility ?? 'public';
          row = (await tx.query<TopicRow>(
            `INSERT INTO topics (id, slug, title, description, tier_labels_json, visibility, sort_order, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8) RETURNING *`,
            [slug, slug, title, description || title, parsedLabels.next ? JSON.stringify(parsedLabels.next) : null, nextVisibility, snap.topicRows.length, now],
          )).rows[0];
        }
        if (body.returnTo !== undefined || body.workIds !== undefined) {
          const rawWorkIds = body.workIds;
          const checkedWorkIds = Array.isArray(rawWorkIds) ? rawWorkIds.map(String) : rawWorkIds ? [String(rawWorkIds)] : [];
          const prevItems = new Map(snap.topicItemRows.filter(i => i.topic_id === row.id).map(i => [i.work_id, i]));
          await tx.query(`DELETE FROM topic_items WHERE topic_id = $1`, [row.id]);
          for (let idx = 0; idx < checkedWorkIds.length; idx++) {
            const wRow = snap.workRowByPublicId.get(checkedWorkIds[idx]);
            if (!wRow) continue;
            const rawScore = body[`topicScore_${wRow.public_id}`];
            const score = rawScore === '0' || rawScore === '' ? null : (normalizeRating(rawScore) ?? prevItems.get(wRow.id)?.topic_score ?? null);
            const note = body[`topicNote_${wRow.public_id}`] !== undefined ? String(body[`topicNote_${wRow.public_id}`]).trim().slice(0, TOPIC_CONTEXT_NOTE_MAX) : (prevItems.get(wRow.id)?.context_note ?? '');
            await tx.query(
              `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
              [`ti-${randomUUID().slice(0, 12)}`, row.id, wRow.id, note, score, idx, now],
            );
          }
        }
        return row;
      });
      const afterSnap = await loadFullSnapshot(db);
      return { kind: 'saved_topic', topic: afterSnap.topics.find(tp => tp.id === (topicRow.slug || topicRow.id))! };
    },

    async deleteTopic(handle: string, topicId: string): Promise<boolean> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return false;
      const res = await db.query<{ id: string }>(`DELETE FROM topics WHERE id = $1 OR slug = $1 OR title = $1 RETURNING id`, [topicId]);
      return res.rows.length > 0;
    },

    async resetTiers(handle: string, input: { topicId?: string; category?: string; tag?: string }) {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return { count: 0 };
      const rawTopicId = (input.topicId ?? '').trim();
      if (rawTopicId) {
        const tpRow = snap.topicRows.find(r => r.id === rawTopicId || r.slug === rawTopicId || r.title === rawTopicId);
        if (!tpRow) return { count: 0 };
        const count = snap.topicItemRows.filter(i => i.topic_id === tpRow.id).length;
        await db.query(`UPDATE topic_items SET topic_score = NULL WHERE topic_id = $1`, [tpRow.id]);
        const after = await loadFullSnapshot(db);
        return { count, topic: after.topics.find(tp => tp.id === (tpRow.slug || tpRow.id)) };
      }
      const selected = snap.study.states.filter(
        st => getSystemList(st) !== 'archive' && (!input.category || input.category === 'all' || st.category === input.category) && (!input.tag || st.tags?.includes(String(input.tag))),
      );
      const now = new Date().toISOString();
      let resetCount = 0;
      await db.transaction(async tx => {
        for (let i = 0; i < selected.length; i++) {
          const st = selected[i];
          const wRow = snap.workRowByPublicId.get(st.workId);
          if (!wRow) continue;
          const alreadyReady = getSystemList(st) === 'ready' && (st.rating ?? null) === null;
          if (alreadyReady) {
            if ((st.tierOrder ?? 0) !== i) {
              await tx.query(`UPDATE work_states SET tier_order = $1 WHERE work_id = $2`, [i, wRow.id]);
            }
            continue;
          }
          await tx.query(`UPDATE work_states SET system_list = 'ready', rating = NULL, tier_order = $1, updated_at = $2 WHERE work_id = $3`, [i, now, wRow.id]);
          resetCount += 1;
        }
      });
      return { count: resetCount };
    },

    async saveTierBatch(handle: string, input: { topicId?: string; tiers: unknown }): Promise<TierBatchResult> {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return { ok: false, status: 404, error: t('library.themeListNotFound') };
      const rawTopicId = (input.topicId ?? '').trim();
      const tpRow = rawTopicId ? snap.topicRows.find(r => r.id === rawTopicId || r.slug === rawTopicId || r.title === rawTopicId) : undefined;
      if (rawTopicId && !tpRow) return { ok: false, status: 404, error: t('library.themeListNotFound') };
      const tiers = input.tiers as Record<string, string[]>;
      if (!tiers || typeof tiers !== 'object' || Array.isArray(tiers)) return { ok: false, status: 400, error: t('invalidBoard') };
      const seen = new Set<string>();
      for (const [tier, ids] of Object.entries(tiers)) {
        if (!['ready', 'archive', '5', '4', '3', '2', '1'].includes(tier) || !Array.isArray(ids) || ids.some(id => seen.has(id) || !snap.stateByPublicWorkId.has(id) || !seen.add(id))) {
          return { ok: false, status: 400, error: t('invalidBoard') };
        }
      }
      const now = new Date().toISOString();
      if (tpRow) {
        const prevByWork = new Map(snap.topicItemRows.filter(i => i.topic_id === tpRow.id).map(i => [i.work_id, i]));
        await db.transaction(async tx => {
          await tx.query(`DELETE FROM topic_items WHERE topic_id = $1`, [tpRow.id]);
          let pos = 0;
          for (const tier of ['5', '4', '3', '2', '1', 'ready']) {
            for (const pubId of tiers[tier] || []) {
              const wRow = snap.workRowByPublicId.get(pubId);
              if (!wRow) continue;
              const prev = prevByWork.get(wRow.id);
              await tx.query(
                `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [`ti-${randomUUID().slice(0, 12)}`, tpRow.id, wRow.id, prev?.context_note ?? '', tier === 'ready' ? null : Number(tier), pos++, now],
              );
            }
          }
          await tx.query(`UPDATE topics SET updated_at = $1 WHERE id = $2`, [now, tpRow.id]);
        });
        const after = await loadFullSnapshot(db);
        return { ok: true, topic: after.topics.find(tp => tp.id === (tpRow.slug || tpRow.id)) };
      }
      await db.transaction(async tx => {
        for (const [tier, ids] of Object.entries(tiers)) {
          const rating = tier === 'ready' || tier === 'archive' ? null : Number(tier);
          for (let i = 0; i < ids.length; i++) {
            const wRow = snap.workRowByPublicId.get(ids[i]);
            const prev = snap.stateByPublicWorkId.get(ids[i]);
            if (!wRow || !prev) continue;
            const tierChanged = getSystemList(prev) !== tier || (prev.rating ?? null) !== rating;
            const orderChanged = (prev.tierOrder ?? 0) !== i;
            if (!tierChanged && !orderChanged) continue;
            if (tierChanged) {
              await tx.query(`UPDATE work_states SET system_list = $1, rating = $2, tier_order = $3, updated_at = $4 WHERE work_id = $5`, [tier, rating, i, now, wRow.id]);
            } else {
              await tx.query(`UPDATE work_states SET tier_order = $1 WHERE work_id = $2`, [i, wRow.id]);
            }
          }
        }
      });
      return { ok: true };
    },

    async moveTierItem(handle: string, input: { workId: string; targetTier: string; topicId?: string; targetIndex?: unknown }): Promise<TierMoveResult> {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return { ok: false, status: 404, error: t('missingWorkRecord') };
      const st = snap.stateByPublicWorkId.get(input.workId);
      const wRow = snap.workRowByPublicId.get(input.workId);
      if (!st || !wRow) return { ok: false, status: 404, error: t('missingWorkRecord') };
      const targetTier = input.targetTier === 'restore' ? (st.rating ? String(st.rating) : 'ready') : input.targetTier;
      if (!['ready', 'archive', '5', '4', '3', '2', '1'].includes(targetTier)) return { ok: false, status: 400, error: t('invalidRating') };
      const now = new Date().toISOString();
      const rawTopicId = (input.topicId ?? '').trim();
      const tpRow = rawTopicId ? snap.topicRows.find(r => r.id === rawTopicId || r.slug === rawTopicId || r.title === rawTopicId) : undefined;
      if (tpRow) {
        const score = targetTier === 'ready' || targetTier === 'archive' ? null : Number(targetTier);
        await db.query(
          `INSERT INTO topic_items (id, topic_id, work_id, context_note, topic_score, position, created_at)
           VALUES ($1, $2, $3, '', $4, 0, $5) ON CONFLICT (topic_id, work_id) DO UPDATE SET topic_score = EXCLUDED.topic_score`,
          [`ti-${randomUUID().slice(0, 12)}`, tpRow.id, wRow.id, score, now],
        );
        return { ok: true, workId: input.workId, targetTier, topicId: tpRow.slug || tpRow.id };
      }
      const rating = targetTier === 'ready' || targetTier === 'archive' ? null : Number(targetTier);
      const targetIdx = Number.isInteger(input.targetIndex) ? Math.max(0, input.targetIndex as number) : 0;
      const tierChanged = getSystemList(st) !== targetTier || (st.rating ?? null) !== rating;
      const orderChanged = (st.tierOrder ?? 0) !== targetIdx;
      if (tierChanged) {
        await db.query(`UPDATE work_states SET system_list = $1, rating = $2, tier_order = $3, updated_at = $4 WHERE work_id = $5`, [targetTier, rating, targetIdx, now, wRow.id]);
      } else if (orderChanged) {
        await db.query(`UPDATE work_states SET tier_order = $1 WHERE work_id = $2`, [targetIdx, wRow.id]);
      }
      return { ok: true, workId: input.workId, targetTier };
    },
  };
}
