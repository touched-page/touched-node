import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { checkWorkEquivalenceCompatibility } from '@touched/shared';
import { generateShortId } from '../short-id.js';
import { getWorkEquivalenceErrorMessage } from '../utils/work-equivalence-i18n.js';
import { REVIEW_NOTE_MAX_WEIGHT, weightedTextLength } from '../utils/limits.js';
import { isAdultNamespace, isWorkNsfw } from '../utils/nsfw.js';
import { isVerifiedSourceRef, isInternalManualSourceRef } from '../utils/verified-sources.js';
import { collectTitleEntriesFromSource, mergeTitlesI18n } from '../utils/work-titles.js';
import type { WebStoreInstance } from './memory-repository.js';
import {
  hasWorkReference, moveMemoryFootprint, planMemoryMerge, referencesWork, reviewConflicts, reviewHidden, selectedNote,
  type MemoryMergePlan,
} from './memory-repo-merge-plan.js';
import { getMemoryDefaultWorkVisibility } from './memory-repo-mutes-feed.js';
import { getSystemList, type DemoSourceRef, type DemoUserState, type DemoUserStudy, type DemoWork } from './types.js';
import type { WorkMergeRepository, WorkMergeResult } from './work-merge.js';

interface SplitSnapshot {
  sourceIds: Set<string>;
  states: Map<DemoUserStudy, DemoUserState>;
}

interface Revision {
  handle: string;
  requestId: string;
  primaryId: string;
  secondaryId: string;
  passive: Set<string>;
  splitSnapshot?: SplitSnapshot;
  undo: () => boolean;
}

type MemoryMergeState = {
  mergedAliases: Map<string, string>;
  revisions: Map<string, Revision>;
  dismissed: Set<string>;
  splitSources: Set<string>;
  proposals: Map<string, Map<string, { primaryId: string; eligible: boolean }>>;
};

const byStore = new WeakMap<WebStoreInstance, MemoryMergeState>();
const pairKey = (a: string, b: string) => JSON.stringify([a, b].sort());
const actorPairKey = (actor: string, a: string, b: string) => JSON.stringify([actor, pairKey(a, b)]);
const sourceKey = (ref: DemoSourceRef) => JSON.stringify([ref.namespace.toLowerCase(), ref.externalId]);
const sourcePairs = (actor: string, a: DemoWork, b: DemoWork) =>
  a.sourceRefs.flatMap(left => b.sourceRefs.map(right => actorPairKey(actor, sourceKey(left), sourceKey(right))));
const fail = (
  status: Extract<WorkMergeResult, { ok: false }>['status'],
  error: string,
  message?: string,
): WorkMergeResult => (message ? { ok: false, status, error, message } : { ok: false, status, error });

export function memoryMergedAliases(store: WebStoreInstance) {
  let data = byStore.get(store);
  if (!data) {
    data = { mergedAliases: new Map(), revisions: new Map(), dismissed: new Set(), splitSources: new Set(), proposals: new Map() };
    byStore.set(store, data);
  }
  return data.mergedAliases;
}

export function hasMemoryMergeAnchor(store: WebStoreInstance, workId: string) {
  const data = byStore.get(store);
  if (!data) return false;
  return [...data.mergedAliases.values()].includes(workId) ||
    [...data.revisions.values()].some(r => r.primaryId === workId || r.secondaryId === workId);
}

// Guard the implicit merge on source linking, not the explicit owner merge.
export function isMemorySplitPairBlocked(store: WebStoreInstance, handle: string, a: DemoWork, b: DemoWork) {
  const data = byStore.get(store);
  return Boolean(data && sourcePairs(handle, a, b).some(key => data.splitSources.has(key)));
}

function pairFingerprint(store: WebStoreInstance, ids: Set<string>) {
  const result = Object.values(store.state.studiesByHandle).flatMap(study => {
    const states = study.states.filter(st => ids.has(st.workId));
    const topics = study.topics.flatMap(tp => {
      const items = tp.items.filter(i => ids.has(i.workId));
      return items.length ? [[tp.id, items]] : [];
    });
    const footprints = study.footprints.filter(fp => ids.has(fp.workId));
    const articles = study.articles.filter(a => [...ids].some(id => referencesWork(a, id)));
    return states.length || topics.length || footprints.length || articles.length
      ? [{ handle: study.handle, states, topics, footprints, articles }] : [];
  });
  return structuredClone(result);
}

function isEligibleMemoryVoter(study?: DemoUserStudy): boolean {
  if (!study) return false;
  return new Set(study.states.filter(st => getSystemList(st) !== 'archive').map(st => st.workId)).size >= 3;
}

function recordMemoryProposal(
  store: WebStoreInstance, data: MemoryMergeState, actor: string, primary: DemoWork, secondary: DemoWork,
): { consensus: boolean; undoVote: () => void } {
  // An unverified personal link cannot open a community proposal.
  const verified = (work: DemoWork) => work.sourceRefs.some(r => !isInternalManualSourceRef(r) && isVerifiedSourceRef(r));
  if (!verified(primary) || !verified(secondary)) return { consensus: false, undoVote: () => {} };
  const studies = store.state.studiesByHandle;
  const pair = pairKey(primary.id, secondary.id);
  const votes = data.proposals.get(pair) ?? new Map<string, { primaryId: string; eligible: boolean }>();
  const previous = votes.get(actor);
  const proposal = { primaryId: primary.id, eligible: isEligibleMemoryVoter(studies[actor]) };
  votes.set(actor, proposal);
  data.proposals.set(pair, votes);

  let yesCount = 0;
  let noCount = 0;
  for (const [voter, vote] of votes.entries()) {
    if (!vote.eligible && !isEligibleMemoryVoter(studies[voter])) continue;
    if (vote.primaryId === primary.id) yesCount += 1;
    else noCount += 1;
  }
  for (const [otherHandle, otherStudy] of Object.entries(studies)) {
    if (votes.has(otherHandle) || !isEligibleMemoryVoter(otherStudy)) continue;
    if (data.dismissed.has(actorPairKey(otherHandle, primary.id, secondary.id)) ||
        isMemorySplitPairBlocked(store, otherHandle, primary, secondary)) {
      noCount += 1;
      continue;
    }
    const p = otherStudy.states.find(st => st.workId === primary.id && getSystemList(st) !== 'archive');
    const s = otherStudy.states.find(st => st.workId === secondary.id && getSystemList(st) !== 'archive');
    if (!p || !s) continue;
    const diffRating = p.rating != null && s.rating != null && p.rating !== s.rating;
    if (diffRating || reviewConflicts(p, s)) noCount += 1;
  }
  const total = yesCount + noCount;
  const consensus = total >= 3 && yesCount * 3 >= total * 2;
  const undoVote = () => {
    if (votes.get(actor) !== proposal) return;
    if (previous) votes.set(actor, previous);
    else votes.delete(actor);
    if (!votes.size) data.proposals.delete(pair);
  };
  return { consensus, undoVote };
}

function splitMemorySource(
  store: WebStoreInstance, data: MemoryMergeState, handle: string, work: DemoWork, ref: DemoSourceRef,
): WorkMergeResult {
  const study = store.studyFor(handle);
  const state = study.states.find(st => st.workId === work.id)!;
  const { works } = store.state;
  let id = generateShortId();
  while (Object.hasOwn(works, id) || data.mergedAliases.has(id)) id = generateShortId();
  const title = ref.extractedTitle || work.primaryTitle;
  const remaining = work.sourceRefs.filter(r => r.id !== ref.id);
  if (!remaining.length) return fail(400, 'work_merge_last_source');
  const fallback = remaining.find(r => r.canonicalUrl && !isInternalManualSourceRef(r)) ?? remaining.find(r => r.canonicalUrl);
  // Only active global revisions can own a source on this work. Use the newest
  // matching revision even after its secondary state has already been restored.
  const splitSnapshot = [...data.revisions.values()].reverse().find(revision =>
    revision.primaryId === work.id && data.mergedAliases.get(revision.secondaryId) === work.id &&
    revision.splitSnapshot?.sourceIds.has(ref.id),
  )?.splitSnapshot;
  const previous = splitSnapshot?.states.get(study);
  const detachedRef = {
    ...ref, workId: id,
    canonicalUrl: isInternalManualSourceRef(ref) || !ref.canonicalUrl ? `https://touched.page/works/${id}` : ref.canonicalUrl,
  };
  const detachedState: DemoUserState = {
    ...(previous ?? {
      systemList: 'ready', status: '', summaryNote: '', reconsumeCount: 0, updatedAt: new Date().toISOString(),
      visibility: store.canPublish(handle) ? getMemoryDefaultWorkVisibility(store, handle) : 'private',
    }),
    id: randomUUID(), workId: id, workTitle: title, category: work.category, subtype: work.subtype,
    workUrl: detachedRef.canonicalUrl, discussUrl: `/works/${id}`,
  };
  const movesTopicItem = (item: { workId: string; sourceRefId?: string }) =>
    item.workId === work.id && item.sourceRefId === ref.id;
  if (reviewHidden(state) && !reviewHidden(detachedState) &&
      study.topics.some(topic => topic.visibility !== 'private' && topic.items.some(movesTopicItem))) {
    return fail(409, 'split_topic_privacy_conflict');
  }
  const matchesSource = (fp: { workId: string; sourceRef: DemoSourceRef }) => fp.workId === work.id && fp.sourceRef.id === ref.id;
  const independent: DemoWork = {
    id, primaryTitle: title,
    titlesI18n: mergeTitlesI18n({}, collectTitleEntriesFromSource({ title, namespace: ref.namespace, externalId: ref.externalId })),
    category: work.category, subtype: work.subtype, releaseYear: 0, creatorText: '',
    isNsfw: isWorkNsfw(work) || isAdultNamespace(ref.namespace), ratingAverage: '', ratingCount: 0,
    sourceRefs: [detachedRef], topicTags: [], impressions: [], articles: [],
  };
  independent.impressions = work.impressions.filter(matchesSource).map(fp => moveMemoryFootprint(fp, independent));
  if (state.workUrl === ref.canonicalUrl && !remaining.some(r => r.canonicalUrl === state.workUrl)) {
    state.workUrl = fallback?.canonicalUrl || `https://touched.page/works/${work.id}`;
  }
  study.states.push(detachedState);
  study.footprints = study.footprints.map(fp => matchesSource(fp) ? moveMemoryFootprint(fp, independent) : fp);
  store.state.discoverImpressions = store.state.discoverImpressions.map(fp =>
    fp.userHandle === handle && matchesSource(fp) ? moveMemoryFootprint(fp, independent) : fp);
  for (const tp of study.topics) {
    tp.items = tp.items.map(i => movesTopicItem(i)
      ? { ...i, workId: id, workTitle: title, globalRating: detachedState.rating ?? 0 }
      : i);
  }
  work.sourceRefs = remaining;
  work.impressions = work.impressions.filter(fp => !matchesSource(fp));
  works[id] = independent;
  data.dismissed.add(actorPairKey(handle, work.id, id));
  for (const key of sourcePairs(handle, work, independent)) data.splitSources.add(key);
  store.save();
  if (previous) splitSnapshot?.states.delete(study);
  return { ok: true, workId: id, stateMoved: false };
}

export function createMemoryWorkMergeMethods(store: WebStoreInstance): WorkMergeRepository {
  const mergedAliases = memoryMergedAliases(store);
  const data = byStore.get(store)!;
  const { works, studiesByHandle: studies } = store.state;
  const isShared = (handle: string, ids: string[]) =>
    Object.entries(studies).some(([owner, study]) => owner !== handle && ids.some(id => hasWorkReference(study, id))) ||
    ids.some(id => works[id].articles.some(a => a.userHandle !== handle) || works[id].impressions.some(fp => fp.userHandle !== handle) ||
      store.state.discoverImpressions.some(fp => fp.workId === id && fp.userHandle !== handle));
  const remember = (handle: string, requestId: string, primary: DemoWork, secondary: DemoWork,
    plan: MemoryMergePlan, owners: DemoUserStudy[], passive: Set<string>, global: boolean,
    removeVote: () => void, splitSnapshot?: SplitSnapshot,
  ) => {
    const revisionId = randomUUID();
    const ids = new Set([primary.id, secondary.id]);
    const pairAfter = global ? pairFingerprint(store, ids) : undefined;
    data.revisions.set(revisionId, {
      handle, requestId, primaryId: primary.id, secondaryId: secondary.id, passive, splitSnapshot,
      undo() {
        if (owners.some(owner => studies[owner.handle] !== owner) || !plan.matches()) return false;
        if (global && (mergedAliases.get(secondary.id) !== primary.id || !isDeepStrictEqual(pairAfter, pairFingerprint(store, ids)))) return false;
        if (!global && [...ids].some(id => !Object.hasOwn(works, id) || mergedAliases.has(id))) return false;
        plan.undo();
        if (global) mergedAliases.delete(secondary.id);
        removeVote();
        return true;
      },
    });
    return revisionId;
  };

  return {
    async getWorkMergeContext(handle, workId, candidates) {
      const hasMergeSnapshot = [...data.revisions.values()].some(r => r.primaryId === workId && r.passive.has(handle));
      const out = { duplicateDismissedWorkIds: [] as string[], lockedWorkIds: [] as string[], hasMergeSnapshot, pendingProposals: [] };
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) return out;
      for (const candidate of candidates) {
        if (!Object.hasOwn(works, candidate) || candidate === workId) continue;
        if (data.dismissed.has(actorPairKey(handle, workId, candidate)) ||
            isMemorySplitPairBlocked(store, handle, works[workId], works[candidate])) {
          out.duplicateDismissedWorkIds.push(candidate);
        }
      }
      return out;
    },
    async mutateWorkMerge(handle, workId, action) {
      if (!Object.hasOwn(studies, handle)) return fail(403, 'work_merge_requires_ownership');
      if (action.kind === 'consensus_vote') return fail(404, 'consensus_proposal_not_found');
      if (action.kind === 'undo') {
        const revision = data.revisions.get(action.revisionId);
        if (!revision || revision.handle !== handle || ![revision.requestId, revision.primaryId].includes(workId)) {
          return fail(404, 'work_merge_revision_not_found');
        }
        if (!revision.undo()) return fail(409, 'work_merge_undo_stale');
        data.revisions.delete(action.revisionId);
        store.save();
        return { ok: true, workId: revision.requestId };
      }
      if (!Object.hasOwn(works, workId)) return fail(404, 'work_merge_not_found');
      const study = studies[handle];
      const work = works[workId];
      const current = study.states.find(st => st.workId === workId);
      if (!current) return fail(403, 'work_merge_requires_ownership');
      if (action.kind === 'split') {
        const ref = work.sourceRefs.find(r => r.id === action.sourceRefId);
        if (!ref) return fail(404, 'work_merge_source_not_found');
        if (isShared(handle, [workId])) return fail(409, 'work_merge_shared_split');
        return splitMemorySource(store, data, handle, work, ref);
      }
      const otherId = action.otherWorkId;
      if (workId === otherId) return fail(400, 'work_merge_same_work');
      if (!Object.hasOwn(works, otherId)) return fail(404, 'work_merge_not_found');
      const other = works[otherId];
      const otherState = study.states.find(st => st.workId === otherId);
      if (!otherState) return fail(403, 'work_merge_requires_ownership');
      if (action.kind === 'dismiss') {
        data.dismissed.add(actorPairKey(handle, workId, otherId));
        return { ok: true, workId };
      }
      if (action.primaryWorkId !== workId && action.primaryWorkId !== otherId) return fail(400, 'work_merge_invalid_primary');
      const [primary, secondary, p, s] = action.primaryWorkId === workId
        ? [work, other, current, otherState] : [other, work, otherState, current];
      const compat = checkWorkEquivalenceCompatibility(primary, secondary);
      if (!compat.compatible) return fail(409, compat.code, getWorkEquivalenceErrorMessage(compat.code));
      const conflict = reviewConflicts(p, s);
      if (conflict && !action.reviewChoice) return fail(422, 'work_merge_review_choice_required');
      const note = selectedNote(p, s, action.reviewChoice);
      if (conflict && action.reviewChoice === 'concat' && weightedTextLength(note) > REVIEW_NOTE_MAX_WEIGHT) {
        return fail(422, 'work_merge_review_too_long');
      }
      if (new Set([...(p.tags ?? []), ...(s.tags ?? [])]).size > 50) return fail(422, 'work_merge_too_many_tags');
      const shared = isShared(handle, [primary.id, secondary.id]);
      const vote = shared ? recordMemoryProposal(store, data, handle, primary, secondary) : { consensus: false, undoVote: () => {} };
      const global = !shared || vote.consensus;
      const merge = planMemoryMerge(store, handle, primary, secondary, global, note);
      const splitKeys = sourcePairs(handle, primary, secondary);
      const splitSnapshot = global ? {
        sourceIds: new Set(secondary.sourceRefs
          .filter(ref => !primary.sourceRefs.some(existing => sourceKey(existing) === sourceKey(ref)))
          .map(ref => ref.id)),
        states: new Map(merge.owners.flatMap(owner => {
          const previous = owner.states.find(st => st.workId === secondary.id);
          return previous ? [[owner, structuredClone(previous)] as const] : [];
        })),
      } : undefined;
      merge.plan.apply();
      data.dismissed.delete(actorPairKey(handle, primary.id, secondary.id));
      for (const key of splitKeys) data.splitSources.delete(key);
      if (global) mergedAliases.set(secondary.id, primary.id);
      const revisionId = remember(handle, workId, primary, secondary, merge.plan, merge.owners, merge.passive, global, vote.undoVote, splitSnapshot);
      store.save();
      return { ok: true, revisionId, workId: primary.id, ...(global ? { mergedWorkId: primary.id } : { pending: true }) };
    },
  };
}
