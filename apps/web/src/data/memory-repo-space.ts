import { parseLangFilter, t } from '../i18n.js';
import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { isArticleNsfw, isWorkNsfw, shouldHideNsfwOnDiscover, shouldHideNsfwOnSpace } from '../utils/nsfw.js';
import { buildPublicBinding } from '../utils/public-bindings.js';
import { sanitizeFollowedDirectNodes } from '../utils/direct-node-dedup.js';
import { hasVerifiedWorkSource } from '../utils/verified-sources.js';
import { getSystemList, type DemoArticle, type DemoFootprint, type DemoUserState, type DemoUserStudy, type DiscoverFollowingPerson, type DiscoverViewerWorkState, type PublicBinding } from './types.js';
import { isQualifyingReviewState, resolveStateLanguage, resolveStateRating, stateToReview } from './review-mapper.js';
import { collectAvatars, visibleStudyFor, type WebStoreInstance } from './memory-repository.js';
import {
  createMemoryMutesFeedMethods,
  getMemoryNsfwMode,
  getMemoryPersonalizationEnabled,
  getMemoryViewerMuteSummary,
} from './memory-repo-mutes-feed.js';
import type {
  DiscoverPageData,
  PosterStudioData,
  RssFeedData,
  RssMarkItem,
  SpacePageData,
  WebRepository,
} from './repository.js';

type SpaceMethods = Pick<
  WebRepository,
  | 'getSpacePageData'
  | 'getDiscoverPageData'
  | 'getRssFeedData'
  | 'getCheckinCount'
  | 'toggleFollow'
  | 'getPosterStudioData'
>;

export function createMemorySpaceMethods(store: WebStoreInstance): SpaceMethods {
  const studies = store.state.studiesByHandle;
  const works = store.state.works;
  const nsfwViewer = (handle: string | null) => handle ? { nsfwMode: getMemoryNsfwMode(store, handle) } : null;
  const articleIsNsfw = (a: DemoArticle) => isArticleNsfw(a);
  const filterVisibleWorks = (hideNsfw: boolean): typeof works =>
    hideNsfw
      ? Object.fromEntries(Object.entries(works).filter(([, w]) => !isWorkNsfw(w)))
      : { ...works };
  const attachReviewLikes = (fp: DemoFootprint, viewerHandle: string | null): DemoFootprint => {
    const likers = store.state.reviewLikes?.[fp.id] ?? [];
    fp.likeCount = likers.length;
    fp.viewerLiked = Boolean(viewerHandle && likers.includes(viewerHandle));
    return fp;
  };
  const attachArticleLikes = (art: DemoArticle, viewerHandle: string | null): DemoArticle => {
    const likers = store.state.articleLikes?.[art.id] ?? [];
    return {
      ...art,
      likeCount: likers.length,
      likedByViewer: Boolean(viewerHandle && likers.includes(viewerHandle)),
    };
  };

  return {
    async getSpacePageData(targetHandle: string, viewerHandle: string | null): Promise<SpacePageData | null> {
      if (!targetHandle || !Object.hasOwn(studies, targetHandle)) return null;
      const target = studies[targetHandle];
      const isOwner = viewerHandle === targetHandle;
      const hideNsfw = shouldHideNsfwOnSpace(nsfwViewer(viewerHandle), isOwner);
      const showWork = (id: string) => !hideNsfw || !isWorkNsfw(works[id]);
      const rawStudy = visibleStudyFor(target, viewerHandle);
      const privateWorkIds = isOwner
        ? new Set<string>()
        : new Set(target.states.filter(st => st.visibility === 'private').map(st => st.workId));

      const filteredStates = rawStudy.states.filter(st => (isOwner || st.visibility !== 'private') && showWork(st.workId));
      const filteredArticles = rawStudy.articles
        .filter(a => (isOwner || a.visibility !== 'private') && !privateWorkIds.has(a.workId) && (!hideNsfw || !articleIsNsfw(a)))
        .map(a => attachArticleLikes(a, viewerHandle));
      const filteredTopics = rawStudy.topics.map(tp => ({
        ...tp,
        items: tp.items.filter(i => !privateWorkIds.has(i.workId) && showWork(i.workId)),
      }));

      const archiveStates = filteredStates.filter(
        st => getSystemList(st) === 'archive' && (isOwner || st.visibility !== 'private'),
      );
      const archiveIds = new Set(
        target.states.filter(st => getSystemList(st) === 'archive').map(st => st.workId),
      );
      const blogArticles = filteredArticles;

      const targetProfile = store.profileFor(target.handle);
      const publicBindings: PublicBinding[] = (targetProfile?.oauthAccounts ?? [])
        .map(acc => buildPublicBinding({ provider: acc.provider, username: acc.username, isPublic: acc.isPublic }))
        .filter((item): item is PublicBinding => Boolean(item));
      const blogUrlPublic = Boolean(target.blogUrlPublic);
      const nodeUrlPublic = Boolean(target.nodeUrlPublic);

      const activeStates = filteredStates.filter(st => !archiveIds.has(st.workId));
      const derivedReviews = activeStates
        .filter(st => isQualifyingReviewState(st))
        .map(st => attachReviewLikes(stateToReview(st, target, works[st.workId]), viewerHandle))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      const study: DemoUserStudy = {
        ...rawStudy,
        blogUrl: blogUrlPublic ? rawStudy.blogUrl : '',
        blogUrlPublic,
        nodeUrl: nodeUrlPublic ? (rawStudy.nodeUrl || '') : '',
        nodeUrlPublic,
        publicBindings,
        states: activeStates,
        footprints: derivedReviews,
        articles: filteredArticles.filter(a => !archiveIds.has(a.workId)),
        topics: filteredTopics.map(tp => ({
          ...tp,
          items: tp.items.filter(i => !archiveIds.has(i.workId)),
        })),
      };

      const sanitizeRelatedStudy = (u: DemoUserStudy): DemoUserStudy => ({
        ...u,
        blogUrl: u.blogUrlPublic ? u.blogUrl : '',
        blogUrlPublic: Boolean(u.blogUrlPublic),
        nodeUrl: u.nodeUrlPublic ? (u.nodeUrl || '') : '',
        nodeUrlPublic: Boolean(u.nodeUrlPublic),
        publicBindings: [],
      });
      const followingUsers = study.followingHandles
        .map(h => (Object.hasOwn(studies, h) ? sanitizeRelatedStudy(studies[h]) : undefined))
        .filter((u): u is DemoUserStudy => Boolean(u));
      const followerUsers = Object.values(studies)
        .filter(s => s.followingHandles.includes(study.handle))
        .map(sanitizeRelatedStudy);

      const rawViewerStudy = viewerHandle && Object.hasOwn(studies, viewerHandle) ? studies[viewerHandle] : null;
      const viewerStudy = rawViewerStudy ? visibleStudyFor(rawViewerStudy, viewerHandle) : null;
      const viewerFollowingHandles = rawViewerStudy ? [...rawViewerStudy.followingHandles] : [];

      const checkinDays = targetProfile?.checkinDays ?? [];
      const activeDays = checkinDays.length;

      return {
        study,
        archiveStates,
        blogArticles,
        works: filterVisibleWorks(hideNsfw),
        followingUsers,
        followerUsers,
        viewerStudy,
        viewerFollowingHandles,
        activeDays,
        checkinDays: [...checkinDays],
        tierLabels: target.tierLabels,
        avatars: collectAvatars(studies),
      };
    },

    async getDiscoverPageData(viewerHandle: string | null, opts: { lang: string }): Promise<DiscoverPageData> {
      const allowedLangs = parseLangFilter(opts.lang);
      const hideNsfw = shouldHideNsfwOnDiscover(nsfwViewer(viewerHandle));
      const showWork = (id: string) => !hideNsfw || !isWorkNsfw(works[id]);
      const isHiddenByOwnerState = (userHandle: string, workId: string, includeArchive: boolean) => {
        if (!workId || !Object.hasOwn(studies, userHandle)) return false;
        const st = studies[userHandle].states.find(s => s.workId === workId);
        if (!st) return false;
        if (st.visibility === 'private') return true;
        return includeArchive && getSystemList(st) === 'archive';
      };

      // Single source of truth for Reviews: 1 user × 1 work = 1 public non-archived qualifying state.
      const seenReviewPairs = new Set<string>();
      const allImpressions: DemoFootprint[] = [];
      for (const study of Object.values(studies)) {
        for (const st of study.states) {
          const pairKey = `${study.handle}:${st.workId}`;
          if (seenReviewPairs.has(pairKey) || !showWork(st.workId)) continue;
          if (st.visibility === 'private' || getSystemList(st) === 'archive' || !isQualifyingReviewState(st)) continue;
          if (!allowedLangs.includes(resolveStateLanguage(st, study))) continue;
          seenReviewPairs.add(pairKey);
          allImpressions.push(attachReviewLikes(stateToReview(st, study, works[st.workId]), viewerHandle));
        }
      }
      allImpressions.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      const impressions = allImpressions.filter(fp => hasVerifiedWorkSource(works[fp.workId]?.sourceRefs));

      const allArticles = [
        ...new Map(
          [
            ...Object.values(studies).flatMap(study => study.articles),
            ...Object.values(works).flatMap(work => work.articles),
          ].map(article => [article.id, article]),
        ).values(),
      ];
      const articles = allArticles
        .filter(
          a =>
            a.visibility !== 'private' &&
            (!hideNsfw || !articleIsNsfw(a)) &&
            !isHiddenByOwnerState(a.userHandle, a.workId, false) &&
            allowedLangs.includes(a.language),
        )
        .map(a => attachArticleLikes(a, viewerHandle));

      const viewerStudy = viewerHandle && Object.hasOwn(studies, viewerHandle) ? studies[viewerHandle] : null;
      const followingHandles = viewerStudy ? viewerStudy.followingHandles : [];
      const followingCount = followingHandles.length;
      const followingSet = followingCount > 0 ? new Set(followingHandles) : null;
      const hasFollowingStream = Boolean(viewerHandle);
      const followingImpressions =
        viewerHandle && followingSet && followingSet.size > 0
          ? allImpressions.filter(fp => followingSet.has(fp.userHandle) || fp.userHandle === viewerHandle)
          : [];
      const followingArticles =
        viewerHandle && followingSet && followingSet.size > 0
          ? articles.filter(a => followingSet.has(a.userHandle) || a.userHandle === viewerHandle)
          : [];
      const viewerStatesByWorkId: Record<string, DiscoverViewerWorkState> = {};
      if (viewerStudy) {
        for (const st of viewerStudy.states) {
          const sys = getSystemList(st);
          if (sys === 'archive' || !showWork(st.workId) || Object.hasOwn(viewerStatesByWorkId, st.workId)) continue;
          viewerStatesByWorkId[st.workId] = { systemList: sys, rating: st.rating };
        }
      }
      const followingPeople: DiscoverFollowingPerson[] = viewerStudy
        ? followingHandles
            .flatMap<DiscoverFollowingPerson>(handle => {
              if (!Object.hasOwn(studies, handle)) return [];
              const person = studies[handle];
              const latestRev = followingImpressions.find(fp => fp.userHandle === person.handle);
              const latestArt = followingArticles.find(a => a.userHandle === person.handle);
              const revAt = latestRev?.createdAt || '';
              const artAt = latestArt?.publishedAt || '';
              if (latestRev && (!latestArt || revAt.localeCompare(artAt) >= 0)) {
                return [{
                  handle: person.handle,
                  displayName: person.displayName,
                  avatarUrl: person.avatarUrl,
                  bio: person.bio,
                  latestKind: 'review' as const,
                  latestWorkId: latestRev.workId,
                  latestWorkTitle: latestRev.workTitle,
                  latestRating: latestRev.ratingAtLog,
                  latestActivityAt: revAt,
                }];
              }
              if (latestArt) {
                return [{
                  handle: person.handle,
                  displayName: person.displayName,
                  avatarUrl: person.avatarUrl,
                  bio: person.bio,
                  latestKind: 'article' as const,
                  latestArticleId: latestArt.id,
                  latestArticleTitle: latestArt.title,
                  latestActivityAt: artAt,
                }];
              }
              return [{
                handle: person.handle,
                displayName: person.displayName,
                avatarUrl: person.avatarUrl,
                bio: person.bio,
              }];
            })
            .sort((a, b) => (b.latestActivityAt || '').localeCompare(a.latestActivityAt || ''))
            .slice(0, 200)
        : [];

      // Site-wide public works aggregation across all public user records (never reading single-user study).
      const byWork = new Map<
        string,
        { count: number; ratingSum: number; ratingCount: number; bestState: DemoUserState }
      >();
      for (const study of Object.values(studies)) {
        for (const st of study.states) {
          const sys = getSystemList(st);
          const hasRating = typeof st.rating === 'number' && st.rating >= 1 && st.rating <= 5;
          if (st.visibility === 'private' || sys === 'archive' || sys === 'ready' || !hasRating || !showWork(st.workId)) continue;
          if (!hasVerifiedWorkSource(works[st.workId]?.sourceRefs)) continue;
          const existing = byWork.get(st.workId);
          if (!existing) {
            byWork.set(st.workId, {
              count: 1,
              ratingSum: hasRating ? st.rating! : 0,
              ratingCount: hasRating ? 1 : 0,
              bestState: st,
            });
          } else {
            existing.count += 1;
            if (hasRating) {
              existing.ratingSum += st.rating!;
              existing.ratingCount += 1;
            }
            const curRating = existing.bestState.rating ?? 0;
            const nextRating = st.rating ?? 0;
            const better =
              nextRating > curRating ||
              (nextRating === curRating && Boolean(st.summaryNote) && !existing.bestState.summaryNote) ||
              (nextRating === curRating &&
                Boolean(st.summaryNote) === Boolean(existing.bestState.summaryNote) &&
                (st.updatedAt || '').localeCompare(existing.bestState.updatedAt || '') > 0);
            if (better) existing.bestState = st;
          }
        }
      }

      const aggregatedStates = [...byWork.values()]
        .map(entry => {
          const aggRating =
            entry.ratingCount > 0 ? Math.round(entry.ratingSum / entry.ratingCount) : entry.bestState.rating;
          return {
            count: entry.count,
            rating: aggRating,
            state: { ...entry.bestState, rating: aggRating },
          };
        })
        .sort(
          (a, b) =>
            b.count - a.count ||
            (b.rating ?? 3) - (a.rating ?? 3) ||
            (b.state.updatedAt || '').localeCompare(a.state.updatedAt || ''),
        )
        .map(item => item.state);

      const { workIds: mutedWorkIds, summary: viewerMuted } = getMemoryViewerMuteSummary(store, viewerHandle);
      const feedApi = createMemoryMutesFeedMethods(store);
      const [recommendedFeed, followingFeed] = await Promise.all([
        feedApi.getDiscoverFeedPage(viewerHandle, { tab: 'recommended', kind: 'all', lang: opts.lang, limit: 20 }),
        viewerHandle
          ? feedApi.getDiscoverFeedPage(viewerHandle, { tab: 'following', kind: 'all', lang: opts.lang, limit: 20 })
          : Promise.resolve(undefined),
      ]);
      const viewerRatedCount = viewerStudy
        ? viewerStudy.states.filter(
            st => getSystemList(st) !== 'archive' && typeof st.rating === 'number' && st.rating >= 1 && st.rating <= 5,
          ).length
        : 0;

      const wallPosters = aggregatedStates
        .filter(st => !mutedWorkIds.has(st.workId) && (st.rating === undefined || st.rating >= 3))
        .slice(0, 14);
      const tier5Featured = aggregatedStates.filter(st => !mutedWorkIds.has(st.workId) && st.rating === 5);
      const tier4Featured = aggregatedStates.filter(st => !mutedWorkIds.has(st.workId) && st.rating === 4);

      const mutedHandleSet = new Set(viewerMuted.handles.map(h => h.toLowerCase()));
      const followedDirectNodes = viewerStudy
        ? sanitizeFollowedDirectNodes(
            viewerStudy.followingHandles
              .filter(h => Object.hasOwn(studies, h) && !mutedHandleSet.has(h.toLowerCase()))
              .map(h => studies[h])
              .filter(u => Boolean(u.nodeUrlPublic && u.nodeUrl))
              .map(u => ({ handle: u.handle, displayName: u.displayName, nodeUrl: u.nodeUrl })),
          )
        : [];

      return {
        impressions,
        articles,
        hasFollowingStream,
        followingCount,
        followingImpressions,
        followingArticles,
        followingPeople,
        followedDirectNodes,
        viewerStatesByWorkId,
        recommendedFeed,
        followingFeed,
        personalizationEnabled: getMemoryPersonalizationEnabled(store, viewerHandle),
        viewerRatedCount,
        viewerMuted: viewerHandle ? viewerMuted : undefined,
        wallPosters,
        tier5Featured,
        tier4Featured,
        works: filterVisibleWorks(hideNsfw),
        avatars: collectAvatars(studies),
      };
    },

    async getRssFeedData(handle: string): Promise<RssFeedData | null> {
      const study = Object.hasOwn(studies, handle) ? studies[handle] : undefined;
      const privateWorkIds = new Set(
        (study?.states ?? []).filter(st => st.visibility === 'private').map(st => st.workId),
      );
      const articles = [
        ...new Map(
          [...(study?.articles ?? []), ...Object.values(works).flatMap(work => work.articles)]
            .filter(
              article =>
                article.userHandle === handle &&
                article.visibility !== 'private' &&
                (!article.workId || !privateWorkIds.has(article.workId)),
            )
            .map(article => [article.id, article]),
        ).values(),
      ];

      const marks: RssMarkItem[] = [];
      for (const st of study?.states ?? []) {
        if (st.visibility === 'private' || !isQualifyingReviewState(st)) continue;
        const note = (st.summaryNote || '').trim();
        const rating = resolveStateRating(st);
        marks.push({
          id: st.id || st.workId,
          workId: st.workId,
          workTitle: works[st.workId]?.primaryTitle || st.workTitle,
          rating,
          statusText:
            sanitizeEditorialStatus(st.statusText) ||
            sanitizeEditorialStatus(st.partContext) ||
            sanitizeEditorialStatus(st.status),
          note,
          createdAt: st.updatedAt,
          kind: 'state',
        });
      }

      if (!study && !articles.length && !marks.length) return null;
      return {
        handle,
        displayName: study?.displayName || articles[0]?.userName || handle,
        bio: study?.bio || '',
        preferredLanguage: study?.preferredLanguages[0] || articles[0]?.language || 'zh',
        tierLabels: study?.tierLabels,
        articles,
        marks,
      };
    },

    async getCheckinCount(handle: string): Promise<number> {
      return store.profileFor(handle)?.checkinDays.length ?? 0;
    },

    async toggleFollow(viewerHandle: string, targetHandle: string) {
      if (!Object.hasOwn(studies, targetHandle)) {
        return { ok: false as const, status: 404 as const, error: 'Not Found' };
      }
      if (targetHandle === viewerHandle) {
        return { ok: false as const, status: 400 as const, error: t('cannotFollowSelf') };
      }
      const viewerStudy = store.studyFor(viewerHandle);
      const list = viewerStudy.followingHandles;
      if (list.includes(targetHandle)) list.splice(list.indexOf(targetHandle), 1);
      else list.push(targetHandle);
      store.save();
      return { ok: true as const, following: list.includes(targetHandle) };
    },

    async getPosterStudioData(handle: string, viewerHandle: string | null): Promise<PosterStudioData | null> {
      if (!handle || !Object.hasOwn(studies, handle)) return null;
      const raw = store.studyFor(handle);
      const visible = visibleStudyFor(raw, viewerHandle);
      const study: DemoUserStudy = {
        ...visible,
        blogUrl: raw.blogUrlPublic ? visible.blogUrl : '',
        blogUrlPublic: Boolean(raw.blogUrlPublic),
        publicBindings: [],
      };
      return {
        study,
        works: { ...works },
        tierLabels: raw.tierLabels,
        avatars: collectAvatars(studies),
      };
    },
  };
}
