import { randomUUID } from 'node:crypto';
import {
  checkWorkEquivalenceCompatibility, collectTitleEntriesFromSource, getWorkEquivalenceErrorMessage, isAdultNamespace,
  mergeTitlesI18n, REVIEW_NOTE_MAX_WEIGHT, weightedTextLength,
  type WorkMergeAction, type WorkMergeContext, type WorkMergeRepository, type WorkMergeResult,
} from '@touched/web';
import type { PersonalNodeDb, QueryRunner } from './db.js';
import { generateUniqueWorkPublicId, loadOwnerConfig } from './repo-loader.js';
import {
  findSecondaryStateForSplit, insertSnapshotRows, readMergeSnapshot, recordMergeRevision, restoreMergeSnapshot, type MergeRevision,
} from './repo-work-merge-snapshot.js';
import { safeJsonParse, type OwnerConfig, type WorkRow } from './repo-types.js';
import { upsertWorkState } from './repo-work-upsert.js';

type ErrorStatus = Extract<WorkMergeResult, { ok: false }>['status'];
type PairAction = Extract<WorkMergeAction, { kind: 'merge' }>;
const fail = (status: ErrorStatus, error: string, message?: string): WorkMergeResult =>
  message ? { ok: false, status, error, message } : { ok: false, status, error };
const emptyContext = (): WorkMergeContext => ({ duplicateDismissedWorkIds: [], lockedWorkIds: [], hasMergeSnapshot: false });
const activeWork = (tx: QueryRunner, id: string) => tx.queryOne<WorkRow>(`SELECT * FROM works WHERE public_id = $1`, [id]);
const sourcePairJoins = `source_refs a, source_refs b`;
const sourcePairMatch = `a.id = p.source_a_id AND b.id = p.source_b_id`;
const sourceOppositionSql = `
  SELECT CASE WHEN a.work_id = $1 THEN b.work_id ELSE a.work_id END AS other_id
    FROM work_source_merge_blocks p, ${sourcePairJoins}
   WHERE ${sourcePairMatch} AND a.work_id <> b.work_id AND $1 IN (a.work_id, b.work_id)`;
const exactPairSql = `p.work_a_id = LEAST($1::text,$2::text) AND p.work_b_id = GREATEST($1::text,$2::text)`;
// Old splits wrote a hard pair row AND source blocks. Match that signature
// against the current owner's exact split revision before bypassing either lock.
const legacySplitSql = `EXISTS (
  SELECT 1 FROM work_revisions rev
   WHERE rev.action = 'split' AND rev.actor_handle = $3 AND rev.reverted_at IS NULL
     AND LEAST(rev.primary_work_id, rev.secondary_work_id) = p.work_a_id
     AND GREATEST(rev.primary_work_id, rev.secondary_work_id) = p.work_b_id
     AND EXISTS (
       SELECT 1 FROM work_source_merge_blocks block,
         jsonb_array_elements(rev.after_json->'source_refs') AS a(ref),
         jsonb_array_elements(rev.after_json->'source_refs') AS b(ref)
       WHERE a.ref->>'id' = block.source_a_id AND b.ref->>'id' = block.source_b_id
         AND a.ref->>'work_id' <> b.ref->>'work_id'
     )
)`;

async function dismissPair(tx: QueryRunner, left: string, right: string) {
  await tx.query(
    `INSERT INTO work_merge_pairs (work_a_id, work_b_id, decision)
     VALUES (LEAST($1::text,$2::text), GREATEST($1::text,$2::text), 'dismissed')
     ON CONFLICT DO NOTHING`,
    [left, right],
  );
}

async function mergePair(tx: QueryRunner, handle: string, requestId: string, primary: WorkRow, secondary: WorkRow, action: PairAction) {
  const ids: [string, string] = [primary.id, secondary.id];
  const before = await readMergeSnapshot(tx, ids);
  const p = before.work_states.find(st => st.work_id === primary.id);
  const s = before.work_states.find(st => st.work_id === secondary.id);
  if (!p || !s) return fail(403, 'work_merge_requires_ownership');
  const eqCompat = checkWorkEquivalenceCompatibility(
    {
      category: primary.category,
      subtype: primary.subtype,
      sourceRefs: before.source_refs
        .filter(r => r.work_id === primary.id)
        .map(r => ({ namespace: r.namespace, externalId: r.external_id, canonicalUrl: r.canonical_url })),
    },
    {
      category: secondary.category,
      subtype: secondary.subtype,
      sourceRefs: before.source_refs
        .filter(r => r.work_id === secondary.id)
        .map(r => ({ namespace: r.namespace, externalId: r.external_id, canonicalUrl: r.canonical_url })),
    },
  );
  if (!eqCompat.compatible) return fail(409, eqCompat.code, getWorkEquivalenceErrorMessage(eqCompat.code));
  const blocked = await tx.queryOne(
    `SELECT 1 FROM work_merge_pairs p WHERE ${exactPairSql}
       AND decision = 'do_not_merge' AND NOT ${legacySplitSql}`, [...ids, handle],
  );
  if (blocked) return fail(409, 'work_merge_blocked');

  const pText = p.summary_note || '';
  const sText = s.summary_note || '';
  let summary = pText.trim() ? pText : sText;
  if (pText.trim() && sText.trim() && pText.trim() !== sText.trim()) {
    if (!action.reviewChoice) return fail(422, 'work_merge_review_choice_required');
    if (action.reviewChoice === 'secondary') summary = sText;
    if (action.reviewChoice === 'concat') {
      summary = `${pText}\n\n${sText}`;
      if (weightedTextLength(summary) > REVIEW_NOTE_MAX_WEIGHT) return fail(422, 'work_merge_review_too_long');
    }
  }
  const primaryTags = new Set(safeJsonParse<string[]>(p.tags_json, []));
  const secondaryTags = safeJsonParse<string[]>(s.tags_json, []);
  const tags = [...new Set([...primaryTags, ...secondaryTags])];
  if (tags.length > 50) return fail(422, 'work_merge_too_many_tags');
  const secondaryWasHidden = s.visibility === 'private' || s.system_list === 'archive';
  const retainsHiddenReview = secondaryWasHidden && sText.trim() && summary !== pText;
  const retainsHiddenTag = secondaryWasHidden && secondaryTags.some(tag => !primaryTags.has(tag));
  // Public or unlisted topics can surface a formerly hidden topic item.
  const hiddenContext = secondaryWasHidden && await tx.queryOne(
    `SELECT 1 FROM topic_items si JOIN topics t ON t.id = si.topic_id
        WHERE si.work_id = $2 AND t.visibility <> 'private'
          AND NOT EXISTS (SELECT 1 FROM topic_items pi WHERE pi.topic_id = si.topic_id AND pi.work_id = $1)
     LIMIT 1`, ids,
  );

  const now = new Date().toISOString();
  const titles = mergeTitlesI18n(safeJsonParse(primary.titles_i18n_json, {}), [
    ...collectTitleEntriesFromSource({
      title: secondary.primary_title, localizedTitles: safeJsonParse(secondary.titles_i18n_json, {}),
      namespace: before.source_refs.find(ref => ref.work_id === secondary.id)?.namespace,
    }),
    ...before.source_refs.flatMap(ref => collectTitleEntriesFromSource({
      title: ref.extracted_title, namespace: ref.namespace, externalId: ref.external_id,
    })),
  ]);
  const isNsfw = primary.is_nsfw || secondary.is_nsfw || before.source_refs.some(ref => isAdultNamespace(ref.namespace));
  await tx.query(`UPDATE works SET titles_i18n_json = $2, is_nsfw = $3, updated_at = $4 WHERE id = $1`,
    [primary.id, JSON.stringify(titles), isNsfw, now]);
  // The transaction established that this exact row is soft or a legacy split.
  await tx.query(`DELETE FROM work_merge_pairs p WHERE ${exactPairSql}`, ids);
  await tx.query(`DELETE FROM work_source_merge_blocks p USING ${sourcePairJoins}
    WHERE ${sourcePairMatch}
      AND ((a.work_id = $1 AND b.work_id = $2) OR (a.work_id = $2 AND b.work_id = $1))`, ids);
  await tx.query(`UPDATE source_refs SET work_id = $1 WHERE work_id = $2`, ids);
  await tx.query(`UPDATE work_states SET summary_note = $2, visibility = $3, tags_json = $4, updated_at = $5 WHERE id = $1`,
    [p.id, summary, retainsHiddenReview || retainsHiddenTag || hiddenContext ? 'private' : p.visibility, JSON.stringify(tags), now]);
  await tx.query(`DELETE FROM work_states WHERE work_id = $1`, [secondary.id]);
  await tx.query(`DELETE FROM topic_items s USING topic_items p WHERE p.work_id = $1 AND s.work_id = $2 AND p.topic_id = s.topic_id`, ids);
  await tx.query(`UPDATE topic_items SET work_id = $1 WHERE work_id = $2`, ids);
  await tx.query(
    `INSERT INTO article_works (article_id, work_id, position)
     SELECT article_id, $1, position FROM article_works WHERE work_id = $2
     ON CONFLICT (article_id, work_id) DO UPDATE SET position = LEAST(article_works.position, EXCLUDED.position)`, ids,
  );
  await tx.query(`DELETE FROM article_works WHERE work_id = $1`, [secondary.id]);
  await tx.query(`UPDATE work_merge_redirects SET work_id = $1 WHERE work_id = $2`, ids);
  for (const alias of new Set([secondary.public_id, secondary.id])) {
    await tx.query(`INSERT INTO work_merge_redirects (alias_key, work_id) VALUES ($1, $2)`, [alias, primary.id]);
  }
  if (secondary.cloud_public_id && secondary.cloud_public_id !== primary.cloud_public_id) {
    await tx.query(`INSERT INTO work_merge_redirects (alias_key, work_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [secondary.cloud_public_id, primary.id]);
  }
  await tx.query(`DELETE FROM works WHERE id = $1`, [secondary.id]);
  const revisionId = await recordMergeRevision(tx, handle, requestId, ids, 'merge', before);
  return { ok: true as const, revisionId, mergedWorkId: primary.public_id, workId: primary.public_id };
}

async function undo(tx: QueryRunner, handle: string, workId: string, revisionId: string): Promise<WorkMergeResult> {
  const revision = await tx.queryOne<MergeRevision>(
    `SELECT * FROM work_revisions WHERE id = $1 AND actor_handle = $2 AND action = 'merge'`, [revisionId, handle],
  );
  const primary = revision?.after_json.works.find(w => w.id === revision.primary_work_id);
  if (!revision || !primary || ![revision.request_public_id, primary.public_id].includes(workId)) {
    return fail(404, 'work_merge_revision_not_found');
  }
  if (revision.reverted_at) return fail(409, 'work_merge_undo_stale');
  const current = await readMergeSnapshot(tx, [revision.primary_work_id, revision.secondary_work_id]);
  // JSONB disregards object key order; the snapshot queries fix array ordering.
  const same = await tx.queryOne<{ equal: boolean }>(`SELECT $1::jsonb = $2::jsonb AS equal`,
    [JSON.stringify(current), JSON.stringify(revision.after_json)]);
  if (!same?.equal) return fail(409, 'work_merge_undo_stale');
  await restoreMergeSnapshot(tx, revision);
  await tx.query(`UPDATE work_revisions SET reverted_at = $2 WHERE id = $1`, [revisionId, new Date().toISOString()]);
  return { ok: true, workId: revision.request_public_id };
}

async function splitSource(tx: QueryRunner, owner: OwnerConfig, work: WorkRow, sourceId: string): Promise<WorkMergeResult> {
  const before = await readMergeSnapshot(tx, [work.id]);
  const state = before.work_states[0];
  if (!state) return fail(403, 'work_merge_requires_ownership');
  const ref = before.source_refs.find(r => r.id === sourceId);
  if (!ref) return fail(404, 'work_merge_source_not_found');
  const fallback = before.source_refs.find(r => r.id !== sourceId && r.namespace !== 'web')
    ?? before.source_refs.find(r => r.id !== sourceId);
  if (!fallback) return fail(400, 'work_merge_last_source');
  const secondaryState = await findSecondaryStateForSplit(tx, owner.handle, work.id, ref.id);
  const id = await generateUniqueWorkPublicId(tx);
  const now = new Date().toISOString();
  const title = ref.extracted_title || work.primary_title;
  const separated: WorkRow = {
    id, public_id: id, primary_title: title,
    titles_i18n_json: JSON.stringify(mergeTitlesI18n({}, collectTitleEntriesFromSource({
      title, namespace: ref.namespace, externalId: ref.external_id,
    }))),
    category: work.category, subtype: work.subtype, creator: null, release_year: null,
    cover_url: null, backdrop_url: null, is_nsfw: work.is_nsfw || isAdultNamespace(ref.namespace),
    cloud_public_id: null, created_at: now, updated_at: now,
  };
  await insertSnapshotRows(tx, 'works', [separated]);
  await tx.query(`UPDATE source_refs SET work_id = $1 WHERE id = $2`, [id, ref.id]);
  await tx.query(`UPDATE works SET updated_at = $2 WHERE id = $1`, [work.id, now]);

  // Collection and post links have no source anchor in the node schema. Keep
  // them on the original work instead of guessing a new destination.
  if (state.primary_source_ref_id === ref.id) {
    await tx.query(`UPDATE work_states SET primary_source_ref_id = $2 WHERE id = $1`, [state.id, fallback.id]);
  }
  if (secondaryState) {
    await insertSnapshotRows(tx, 'work_states', [{
      ...secondaryState, id: `st-${randomUUID().slice(0, 12)}`, work_id: id, primary_source_ref_id: ref.id,
    }]);
  } else {
    await upsertWorkState(tx, separated, ref, {
      defaultVisibility: owner.defaultWorkVisibility, language: owner.preferredLanguage, updatedAt: now,
    });
  }
  await dismissPair(tx, work.id, id);
  await recordMergeRevision(tx, owner.handle, work.public_id, [work.id, id], 'split', before);
  return { ok: true, workId: id, stateMoved: false };
}

export function createWorkMergeOperations(db: PersonalNodeDb): WorkMergeRepository {
  return {
    async getWorkMergeContext(handle, workId, candidates) {
      const out = emptyContext();
      if (handle !== (await loadOwnerConfig(db)).handle) return out;
      const work = await activeWork(db, workId);
      if (!work) return out;
      const rows = candidates.length ? await db.queryAll<{ public_id: string; decision: string }>(
        `SELECT w.public_id, CASE WHEN p.decision = 'do_not_merge' AND ${legacySplitSql}
            THEN 'dismissed' ELSE p.decision END AS decision
           FROM work_merge_pairs p JOIN works w
          ON (p.work_a_id = $1 AND p.work_b_id = w.id) OR (p.work_b_id = $1 AND p.work_a_id = w.id)
         WHERE w.public_id = ANY($2::text[])
         UNION SELECT w.public_id, 'dismissed' FROM (${sourceOppositionSql}) source_blocks
          JOIN works w ON w.id = source_blocks.other_id WHERE w.public_id = ANY($2::text[])`, [work.id, candidates, handle],
      ) : [];
      out.duplicateDismissedWorkIds = rows.filter(r => r.decision === 'dismissed').map(r => r.public_id);
      out.lockedWorkIds = rows.filter(r => r.decision === 'do_not_merge').map(r => r.public_id);
      // Only passive users see the preserved-secondary notice. The node has no passive users.
      return out;
    },
    async mutateWorkMerge(handle, workId, action) {
      return db.transaction<WorkMergeResult>(async tx => {
        const owner = await loadOwnerConfig(tx);
        if (handle !== owner.handle) return fail(403, 'work_merge_requires_ownership');
        // PostgreSQL permits concurrent node writers; serialize against all
        // snapshot tables while checking/restoring, including child inserts.
        // PGlite already serializes transactions on its single connection.
        if (tx.kind === 'postgres') await tx.query(
          `LOCK TABLE articles, topics, works, source_refs, work_states, topic_items, article_works,
           work_merge_redirects, work_merge_pairs, work_source_merge_blocks, work_revisions IN SHARE ROW EXCLUSIVE MODE NOWAIT`,
        );
        if (action.kind === 'consensus_vote') return fail(404, 'consensus_proposal_not_found');
        if (action.kind === 'undo') return undo(tx, handle, workId, action.revisionId);
        const work = await activeWork(tx, workId);
        if (!work) return fail(404, 'work_merge_not_found');
        if (action.kind === 'split') return splitSource(tx, owner, work, action.sourceRefId);
        if (workId === action.otherWorkId) return fail(400, 'work_merge_same_work');
        const other = await activeWork(tx, action.otherWorkId);
        if (!other) return fail(404, 'work_merge_not_found');
        if (action.kind === 'dismiss') {
          const owned = await tx.queryAll(`SELECT id FROM work_states WHERE work_id = ANY($1::text[])`, [[work.id, other.id]]);
          if (owned.length !== 2) return fail(403, 'work_merge_requires_ownership');
          await dismissPair(tx, work.id, other.id);
          return { ok: true, workId };
        }
        if (action.primaryWorkId !== workId && action.primaryWorkId !== other.public_id) return fail(400, 'work_merge_invalid_primary');
        return action.primaryWorkId === workId
          ? mergePair(tx, handle, workId, work, other, action)
          : mergePair(tx, handle, workId, other, work, action);
      }).catch((error: unknown) => {
        if (typeof error === 'object' && error && 'code' in error && error.code === '55P03') {
          return fail(409, 'work_merge_busy');
        }
        throw error;
      });
    },
  };
}
