import { randomUUID } from 'node:crypto';
import { parseLangFilter } from '../i18n.js';
import { pairRatingAffinity } from '../utils/taste-affinity.js';
import {
  articleToFeedEntry,
  buildWhiteBoxReason,
  clampDiscoverFeedLimit,
  collapseSameDayBatchRatings,
  compareChronoEntriesDesc,
  decodeFeedCursor,
  encodeFeedCursor,
  interleaveByAuthorDiversity,
  parseDiscoverFeedKind,
  parseDiscoverFeedTab,
  scoreRecommendedCandidate,
  workSourceKeys,
  type TastePeerProfile,
} from '../utils/discover-feed-helpers.js';
import { normalizeIsoTimestamp } from '../utils/touched-protocol.js';
import { isArticleNsfw, isWorkNsfw, parseNsfwModeStrict, shouldHideNsfwOnDiscover, type NsfwDisplayMode } from '../utils/nsfw.js';
import { hasVerifiedWorkSource } from '../utils/verified-sources.js';
import {
  getSystemList,
  type DemoArticle,
  type DemoFootprint,
  type DiscoverFeedEntry,
  type DiscoverFeedPageResult,
  type DiscoverViewerWorkState,
  type UserMuteItem,
  type UserMutesResult,
  type ViewerMuteClientSummary,
} from './types.js';
import { isQualifyingReviewState, resolveStateLanguage, stateToReview } from './review-mapper.js';
import { collectAvatars, type WebStoreInstance } from './memory-repository.js';
import type { AddUserMuteInput, DiscoverFeedQueryInput, WebRepository } from './repository.js';

type MutesFeedMethods = Pick<
  WebRepository,
  | 'getDiscoverFeedPage'
  | 'getUserMutes'
  | 'addUserMute'
  | 'deleteUserMute'
  | 'setPersonalizationEnabled'
  | 'updateUserPreferences'
>;

export function getMemoryViewerMuteSummary(
  store: WebStoreInstance,
  viewerHandle: string | null,
): { workIds: Set<string>; handles: Set<string>; summary: ViewerMuteClientSummary } {
  const workIds = new Set<string>();
  const handles = new Set<string>();
  const sourceKeys = new Set<string>();
  if (viewerHandle) {
    const list = store.state.mutesByHandle?.[viewerHandle] ?? [];
    for (const item of list) {
      if (item.targetType === 'work' && item.targetWorkId) workIds.add(item.targetWorkId);
      if (item.targetType === 'work' && item.workPublicId) workIds.add(item.workPublicId);
      if (item.targetType === 'user' && item.targetHandle) handles.add(item.targetHandle.toLowerCase());
      for (const key of item.sourceKeys ?? []) sourceKeys.add(key);
    }
  }
  return {
    workIds,
    handles,
    summary: {
      workIds: [...workIds],
      handles: [...handles],
      sourceKeys: [...sourceKeys],
    },
  };
}

export function getMemoryPersonalizationEnabled(store: WebStoreInstance, viewerHandle: string | null): boolean {
  if (!viewerHandle) return false;
  const map = store.state.personalizationByHandle;
  return !map || !Object.hasOwn(map, viewerHandle) ? true : map[viewerHandle] !== false;
}
export function getMemoryNsfwMode(store: WebStoreInstance, handle: string): NsfwDisplayMode {
  const modes = store.state.nsfwModeByHandle;
  return modes && Object.hasOwn(modes, handle) ? modes[handle] ?? 'blur' : 'blur';
}
export function getMemoryDefaultWorkVisibility(store: WebStoreInstance, handle: string): 'public' | 'private' {
  const map = store.state.defaultWorkVisibilityByHandle;
  return map && Object.hasOwn(map, handle) && map[handle] === 'private' ? 'private' : 'public';
}

export function createMemoryMutesFeedMethods(store: WebStoreInstance): MutesFeedMethods {
  const studies = store.state.studiesByHandle;
  const works = store.state.works;
  const ensureMuteList = (handle: string): UserMuteItem[] => ((store.state.mutesByHandle ??= {})[handle] ??= []);
  const attachReviewLikes = (fp: DemoFootprint, viewerHandle: string | null): DemoFootprint => {
    const likers = store.state.reviewLikes?.[fp.id] ?? [];
    fp.likeCount = likers.length;
    fp.viewerLiked = Boolean(viewerHandle && likers.includes(viewerHandle));
    return fp;
  };
  const attachArticleLikes = (art: DemoArticle, viewerHandle: string | null): DemoArticle => {
    const likers = store.state.articleLikes?.[art.id] ?? [];
    return { ...art, likeCount: likers.length, likedByViewer: Boolean(viewerHandle && likers.includes(viewerHandle)) };
  };
  const updateUserPreferences: MutesFeedMethods['updateUserPreferences'] = async (handle, input) => {
    if (!Object.hasOwn(studies, handle)) return { ok: false, status: 404, error: 'user_not_found' };
    const { personalizationEnabled, nsfwMode: rawMode, defaultWorkVisibility: rawVis } = input;
    const nsfwMode = parseNsfwModeStrict(rawMode);
    if (typeof personalizationEnabled === 'boolean') (store.state.personalizationByHandle ??= {})[handle] = personalizationEnabled;
    if (nsfwMode) (store.state.nsfwModeByHandle ??= {})[handle] = nsfwMode;
    if (rawVis === 'public' || rawVis === 'private') (store.state.defaultWorkVisibilityByHandle ??= {})[handle] = rawVis;
    store.save();
    return { ok: true, personalizationEnabled: getMemoryPersonalizationEnabled(store, handle), nsfwMode: getMemoryNsfwMode(store, handle), defaultWorkVisibility: getMemoryDefaultWorkVisibility(store, handle) };
  };
  return {
    updateUserPreferences,
    async getUserMutes(handle: string): Promise<UserMutesResult> {
      const list = store.state.mutesByHandle?.[handle] ?? [];
      return {
        mutedWorks: list.filter(m => m.targetType === 'work'),
        mutedUsers: list.filter(m => m.targetType === 'user'),
      };
    },

    async addUserMute(handle: string, input: AddUserMuteInput) {
      if (!Object.hasOwn(studies, handle)) {
        return { ok: false as const, status: 404 as const, error: 'user_not_found' };
      }
      const list = ensureMuteList(handle);
      if (input.targetType === 'work') {
        const work = Object.hasOwn(works, input.workId) ? works[input.workId] : undefined;
        if (!work) return { ok: false as const, status: 404 as const, error: 'work_not_found' };
        const existing = list.find(m => m.targetType === 'work' && m.targetWorkId === work.id);
        if (existing) return { ok: true as const, mute: existing };
        const mute: UserMuteItem = {
          id: randomUUID(),
          targetType: 'work',
          targetWorkId: work.id,
          workPublicId: work.id,
          sourceKeys: workSourceKeys(work),
          label: work.primaryTitle,
          createdAt: new Date().toISOString(),
        };
        list.unshift(mute);
        store.save();
        return { ok: true as const, mute };
      }
      const cleanHandle = input.handle.replace(/^@/, '').trim();
      if (!cleanHandle || !Object.hasOwn(studies, cleanHandle)) {
        return { ok: false as const, status: 404 as const, error: 'user_not_found' };
      }
      if (cleanHandle.toLowerCase() === handle.toLowerCase()) {
        return { ok: false as const, status: 400 as const, error: 'cannot_mute_self' };
      }
      const existing = list.find(
        m => m.targetType === 'user' && (m.targetHandle || '').toLowerCase() === cleanHandle.toLowerCase(),
      );
      if (existing) return { ok: true as const, mute: existing };
      const targetStudy = studies[cleanHandle];
      const mute: UserMuteItem = {
        id: randomUUID(),
        targetType: 'user',
        targetHandle: targetStudy.handle,
        sourceKeys: [`@${targetStudy.handle}`],
        label: targetStudy.displayName || `@${targetStudy.handle}`,
        createdAt: new Date().toISOString(),
      };
      list.unshift(mute);
      store.save();
      return { ok: true as const, mute };
    },

    async deleteUserMute(handle: string, muteId: string) {
      const list = store.state.mutesByHandle?.[handle];
      if (!list) return { ok: false as const, status: 404 as const, error: 'mute_not_found' };
      const idx = list.findIndex(m => m.id === muteId);
      if (idx === -1) return { ok: false as const, status: 404 as const, error: 'mute_not_found' };
      list.splice(idx, 1);
      store.save();
      return { ok: true as const, id: muteId };
    },

    async setPersonalizationEnabled(handle: string, enabled: boolean) {
      const result = await updateUserPreferences(handle, { personalizationEnabled: Boolean(enabled) });
      return result.ok ? { ok: true, personalizationEnabled: result.personalizationEnabled } : { ...result, status: 404 };
    },

    async getDiscoverFeedPage(
      viewerHandle: string | null,
      opts: DiscoverFeedQueryInput,
    ): Promise<DiscoverFeedPageResult> {
      const tab = parseDiscoverFeedTab(opts.tab);
      const kind = parseDiscoverFeedKind(opts.kind);
      const limit = clampDiscoverFeedLimit(opts.limit);
      const allowedLangs = parseLangFilter(opts.lang || 'all');
      const decodedCursor = decodeFeedCursor(opts.cursor);
      const excludeSet = new Set(opts.exclude ?? []);
      const avatars = collectAvatars(studies);
      const viewerStudy = viewerHandle && Object.hasOwn(studies, viewerHandle) ? studies[viewerHandle] : null;
      const { workIds: mutedWorkIds, handles: mutedHandles } = getMemoryViewerMuteSummary(store, viewerHandle);
      const hideNsfw = shouldHideNsfwOnDiscover(viewerHandle ? { nsfwMode: getMemoryNsfwMode(store, viewerHandle) } : null);
      const requireVerifiedWorks = tab !== 'following';
      const visibleWorks = Object.fromEntries(
        Object.entries(works).filter(([, w]) => !(hideNsfw && isWorkNsfw(w)) && (!requireVerifiedWorks || hasVerifiedWorkSource(w.sourceRefs))),
      );
      const viewerStatesByWorkId: Record<string, DiscoverViewerWorkState> = {};
      const viewerRatedByWork = new Map<string, number>();
      const viewerSeenWorkIds = new Set<string>();
      if (viewerStudy) {
        for (const st of viewerStudy.states) {
          if (hideNsfw && isWorkNsfw(works[st.workId])) continue;
          const sys = getSystemList(st);
          viewerSeenWorkIds.add(st.workId);
          if (sys === 'archive') continue;
          if (!Object.hasOwn(viewerStatesByWorkId, st.workId)) viewerStatesByWorkId[st.workId] = { systemList: sys, rating: st.rating };
          if (typeof st.rating === 'number' && st.rating >= 1 && st.rating <= 5) viewerRatedByWork.set(st.workId, st.rating);
        }
      }

      const isHiddenByOwnerState = (userHandle: string, workId: string) => {
        if (!workId || !Object.hasOwn(studies, userHandle)) return false;
        const st = studies[userHandle].states.find(s => s.workId === workId);
        return Boolean(st && st.visibility === 'private');
      };

      const isArticleMuted = (art: DemoArticle) => {
        if (mutedHandles.has(art.userHandle.toLowerCase())) return true;
        const ids = [art.workId, ...(art.workIds ?? [])].filter(Boolean);
        return ids.some(id => mutedWorkIds.has(id));
      };

      const collectReviews = (authorFilter?: Set<string>, requireVerified = false): DemoFootprint[] => {
        const seen = new Set<string>();
        const out: DemoFootprint[] = [];
        for (const study of Object.values(studies)) {
          if (mutedHandles.has(study.handle.toLowerCase())) continue;
          if (authorFilter && !authorFilter.has(study.handle)) continue;
          for (const st of study.states) {
            if (mutedWorkIds.has(st.workId) || (hideNsfw && isWorkNsfw(works[st.workId]))) continue;
            if (requireVerified && !hasVerifiedWorkSource(works[st.workId]?.sourceRefs)) continue;
            const pairKey = `${study.handle}:${st.workId}`;
            if (seen.has(pairKey)) continue;
            if (st.visibility === 'private' || getSystemList(st) === 'archive' || !isQualifyingReviewState(st)) continue;
            if (!allowedLangs.includes(resolveStateLanguage(st, study))) continue;
            seen.add(pairKey);
            out.push(attachReviewLikes(stateToReview(st, study, works[st.workId]), viewerHandle));
          }
        }
        return out;
      };

      const collectArticles = (authorFilter?: Set<string>, requireVerified = false): DemoArticle[] => {
        const all = [
          ...new Map(
            [
              ...Object.values(studies).flatMap(study => study.articles),
              ...Object.values(works).flatMap(work => work.articles),
            ].map(article => [article.id, article]),
          ).values(),
        ];
        return all
          .filter(
            a =>
              a.visibility !== 'private' &&
              !(hideNsfw && isArticleNsfw(a)) &&
              !isHiddenByOwnerState(a.userHandle, a.workId) &&
              !isArticleMuted(a) &&
              (!authorFilter || authorFilter.has(a.userHandle)) &&
              allowedLangs.includes(a.language),
          )
          .map(a => {
            const liked = attachArticleLikes(a, viewerHandle);
            if (!requireVerified) return liked;
            const allowedIds = Array.from(new Set([a.workId, ...(a.workIds ?? [])].filter(Boolean))).filter(
              id => Boolean(works[id]) && !(hideNsfw && isWorkNsfw(works[id])) && hasVerifiedWorkSource(works[id].sourceRefs),
            );
            const primaryId = allowedIds[0] ?? '';
            return { ...liked, workId: primaryId, workIds: allowedIds, workTitle: primaryId ? works[primaryId].primaryTitle : '' };
          });
      };

      const paginateChrono = (entries: DiscoverFeedEntry[], feedMode: DiscoverFeedPageResult['feedMode']) => {
        const sorted = [...entries].sort(compareChronoEntriesDesc);
        let filtered = sorted.filter(e => !excludeSet.has(e.id));
        if (decodedCursor?.mode === 'chrono' && decodedCursor.ts && decodedCursor.id) {
          const skipSet = new Set(decodedCursor.skip ?? []);
          const cursorRef = { timestamp: decodedCursor.ts, id: decodedCursor.id };
          filtered = filtered.filter(e => {
            if (e.kind === 'batch_ratings' && skipSet.has(`${e.userHandle.toLowerCase()}:${e.dateKey}`)) return false;
            return compareChronoEntriesDesc(e, cursorRef) > 0;
          });
        }
        const page = filtered.slice(0, limit);
        const hasMore = filtered.length > limit;
        const last = page[page.length - 1];
        const boundaryDay = last?.dayKey || '';
        const skipBatches = page
          .filter((e): e is Extract<DiscoverFeedEntry, { kind: 'batch_ratings' }> =>
            e.kind === 'batch_ratings' && e.dateKey === boundaryDay,
          )
          .map(e => `${e.userHandle.toLowerCase()}:${e.dateKey}`);
        const nextCursor =
          hasMore && last
            ? encodeFeedCursor({
                mode: 'chrono',
                ts: last.timestamp,
                id: last.id,
                ...(skipBatches.length ? { skip: skipBatches } : {}),
              })
            : null;
        return { items: page, works: visibleWorks, avatars, viewerStatesByWorkId, nextCursor, hasMore, feedMode, personalized: false };
      };

      if (tab === 'following') {
        if (!viewerStudy || viewerStudy.followingHandles.length === 0) {
          return { items: [], works: visibleWorks, avatars, viewerStatesByWorkId, nextCursor: null, hasMore: false, feedMode: 'following', personalized: false };
        }
        const authorFilter = new Set(viewerStudy.followingHandles);
        const entries: DiscoverFeedEntry[] = [];
        if (kind !== 'posts') {
          entries.push(
            ...collapseSameDayBatchRatings({
              reviews: collectReviews(authorFilter),
              works,
              avatars,
              viewerStatesByWorkId,
            }),
          );
        }
        if (kind !== 'reviews') {
          entries.push(...collectArticles(authorFilter).map(a => articleToFeedEntry(a, works)));
        }
        return paginateChrono(entries, 'following');
      }

      const prefEnabled =
        typeof opts.personalized === 'boolean'
          ? opts.personalized
          : getMemoryPersonalizationEnabled(store, viewerHandle);
      const usePersonalized = Boolean(viewerStudy && prefEnabled && viewerRatedByWork.size >= 1);

      if (!usePersonalized) {
        const entries: DiscoverFeedEntry[] = [];
        if (kind !== 'posts') {
          entries.push(
            ...collapseSameDayBatchRatings({
              reviews: collectReviews(undefined, true),
              works,
              avatars,
              viewerStatesByWorkId,
            }),
          );
        }
        if (kind !== 'reviews') {
          entries.push(...collectArticles(undefined, true).map(a => articleToFeedEntry(a, visibleWorks)));
        }
        return paginateChrono(entries, 'recommended_public');
      }

      // Compute white-box peer affinity profiles in memory
      const peerProfiles = new Map<string, TastePeerProfile>();
      for (const study of Object.values(studies)) {
        if (study.handle === viewerHandle) continue;
        let sharedCount = 0;
        let sharedTier5Count = 0;
        let pairSum = 0;
        let topSharedWorkTitle: string | undefined;
        for (const st of study.states) {
          if (st.visibility === 'private' || getSystemList(st) === 'archive') continue;
          const r = st.rating;
          const vr = viewerRatedByWork.get(st.workId);
          if (typeof r !== 'number' || r < 1 || r > 5 || vr === undefined) continue;
          sharedCount += 1;
          pairSum += pairRatingAffinity(vr, r);
          if (vr === 5 && r === 5) {
            sharedTier5Count += 1;
            if (!topSharedWorkTitle) topSharedWorkTitle = works[st.workId]?.primaryTitle || st.workTitle;
          } else if (vr >= 4 && r >= 4 && !topSharedWorkTitle) {
            topSharedWorkTitle = works[st.workId]?.primaryTitle || st.workTitle;
          }
        }
        if (sharedCount > 0) {
          peerProfiles.set(study.handle, {
            score: pairSum / (Math.sqrt(sharedCount) + 2),
            sharedCount,
            sharedTier5Count,
            topSharedWorkTitle,
          });
        }
      }

      const nowMs = Date.now();
      const scored: Array<{ entry: DiscoverFeedEntry; score: number; author: string }> = [];

      if (kind !== 'posts') {
        for (const rev of collectReviews(undefined, true)) {
          const text = (rev.content || '').trim();
          if (!text) continue; // exclude zero-text noise in personalized mode
          const peer = peerProfiles.get(rev.userHandle);
          const isSelf = rev.userHandle === viewerHandle;
          const ts = normalizeIsoTimestamp(rev.createdAt);
          const tsMs = Date.parse(ts) || nowMs;
          const score = scoreRecommendedCandidate({
            kind: 'review',
            peer,
            isSelf,
            rating: rev.ratingAtLog,
            textLength: text.length,
            viewerHasSeenWork: viewerSeenWorkIds.has(rev.workId),
            timestampMs: tsMs,
            nowMs,
          });
          const reason = buildWhiteBoxReason({ peer, isSelf, kind: 'review', rating: rev.ratingAtLog });
          scored.push({
            author: rev.userHandle,
            score,
            entry: {
              id: `review:${rev.id}`,
              kind: 'review',
              timestamp: ts,
              dayKey: ts.slice(0, 10),
              review: rev,
              sourceKeys: workSourceKeys(works[rev.workId]),
              ...(reason ? { reason } : {}),
            },
          });
        }
      }

      if (kind !== 'reviews') {
        for (const art of collectArticles(undefined, true)) {
          const peer = peerProfiles.get(art.userHandle);
          const isSelf = art.userHandle === viewerHandle;
          const ts = normalizeIsoTimestamp(art.publishedAt);
          const tsMs = Date.parse(ts) || nowMs;
          const score = scoreRecommendedCandidate({
            kind: 'post',
            peer,
            isSelf,
            textLength: (art.summary || art.title || '').length,
            viewerHasSeenWork: Boolean(art.workId && viewerSeenWorkIds.has(art.workId)),
            timestampMs: tsMs,
            nowMs,
          });
          const reason = buildWhiteBoxReason({ peer, isSelf, kind: 'post' });
          const base = articleToFeedEntry(art, visibleWorks);
          scored.push({
            author: art.userHandle,
            score,
            entry: reason && base.kind === 'post' ? { ...base, reason } : base,
          });
        }
      }

      scored.sort((a, b) => b.score - a.score || compareChronoEntriesDesc(a.entry, b.entry));
      const diverse = interleaveByAuthorDiversity(scored, item => item.author).map(item => item.entry);

      let page: DiscoverFeedEntry[];
      let hasMore: boolean;
      let nextOffset: number;
      if (excludeSet.size > 0) {
        const remaining = diverse.filter(e => !excludeSet.has(e.id));
        page = remaining.slice(0, limit);
        hasMore = remaining.length > limit;
        nextOffset = excludeSet.size + page.length;
      } else {
        const offset = decodedCursor?.mode === 'rec' ? (decodedCursor.offset ?? 0) : 0;
        page = diverse.slice(offset, offset + limit);
        hasMore = offset + limit < diverse.length;
        nextOffset = offset + page.length;
      }

      return {
        items: page,
        works: visibleWorks,
        avatars,
        viewerStatesByWorkId,
        nextCursor: hasMore ? encodeFeedCursor({ mode: 'rec', offset: nextOffset }) : null,
        hasMore,
        feedMode: 'recommended_personalized',
        personalized: true,
      };
    },
  };
}
