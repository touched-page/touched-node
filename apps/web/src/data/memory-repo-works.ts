import { extractFromHtmlAndUrl, parseSourceAlias } from '../site-rules/index.js';
import { parseLangFilter, t } from '../i18n.js';
import { fetchWorkHtml } from '../persistence.js';
import { generateShortId } from '../short-id.js';
import { resolveMediaTypeSelection } from '../utils/footprint-fold.js';
import { codePointLength, REVIEW_NOTE_MAX_WEIGHT, URL_MAX, weightedTextLength, WORK_TITLE_MAX } from '../utils/limits.js';
import { isAdultNamespace, isWorkNsfw } from '../utils/nsfw.js';
import { extractTouchedWorkKeyFromUrl, workMatchesSourceUrl } from '../utils/pwa-share-parse.js';
import { filterPublicSourceRefs, hasVerifiedWorkSource, passesPublicCatalogSourceGate } from '../utils/verified-sources.js';
import { getAllWorkTitleAliases, matchesWorkSearchQuery, mergeTitlesI18n, stripOuterBookQuotes } from '../utils/work-titles.js';
import { getSystemList, type DemoFootprint, type DemoUserState, type DemoWork } from './types.js';
import { isQualifyingReviewState, resolveStateLanguage, resolveStateRating, stateToReview } from './review-mapper.js';
import { computeTasteAffinityScore, pairRatingAffinity, resolveWorkSortParam, sortWorkArticles, sortWorkReviews } from '../utils/taste-affinity.js';
import { collectAvatars, type WebStoreInstance } from './memory-repository.js';
import { createMemoryMarkMethods } from './memory-repo-marks.js';
import { attachMemoryCreateWorkTopics, buildMemoryPovPageData, lookupMemoryCatalogOverlay } from './memory-repo-works-helpers.js';
import type {
  CatalogOverlayEntry,
  CommunityWorkTag,
  CreateWorkFromWebInput,
  CreateWorkFromWebResult,
  PovPageData,
  ReviewerSocialContext,
  WebRepository,
  WorkKeyResolution,
  WorkPageData,
} from './repository.js';

const COMMUNITY_TAG_NOISE_RE = /^(?:(?:19|20)\d{2}年?|第?\d+[话話集章卷期回季]|ep\.?\s*\d+|s\d+e\d+|\d+%|\d+\/\d+)$/i;
const COMMUNITY_TAG_URL_RE = /(?:https?:\/\/|www\.|\.[a-z]{2,}\/)/i;

function computeMemoryCommunityTags(
  studies: Record<string, { states: DemoUserState[] }>,
  workId: string,
): CommunityWorkTag[] {
  let taggerCount = 0;
  const tagCounts = new Map<string, { count: number; variants: Map<string, number> }>();
  for (const study of Object.values(studies)) {
    const st = study.states.find(item => item.workId === workId);
    if (!st || st.visibility === 'private' || getSystemList(st) === 'archive') continue;
    const perUser = new Map<string, string>();
    for (const raw of st.tags ?? []) {
      const cleaned = raw.trim().replace(/^#+/, '').trim();
      if (!cleaned || codePointLength(cleaned) > 24) continue;
      if (COMMUNITY_TAG_URL_RE.test(cleaned) || COMMUNITY_TAG_NOISE_RE.test(cleaned)) continue;
      const norm = cleaned.toLowerCase();
      if (!perUser.has(norm)) perUser.set(norm, cleaned);
    }
    if (perUser.size === 0) continue;
    taggerCount += 1;
    for (const [norm, label] of perUser) {
      const entry = tagCounts.get(norm) ?? { count: 0, variants: new Map<string, number>() };
      entry.count += 1;
      entry.variants.set(label, (entry.variants.get(label) ?? 0) + 1);
      tagCounts.set(norm, entry);
    }
  }
  if (taggerCount < 3) return [];
  const results: CommunityWorkTag[] = [];
  for (const { count, variants } of tagCounts.values()) {
    if (count * 2 <= taggerCount) continue;
    let bestLabel = '';
    let bestHits = -1;
    for (const [label, hits] of variants) {
      if (hits > bestHits || (hits === bestHits && label.localeCompare(bestLabel) < 0)) {
        bestLabel = label;
        bestHits = hits;
      }
    }
    if (bestLabel) results.push({ tag: bestLabel, count });
  }
  return results.sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, 5);
}

type WorksMethods = Pick<
  WebRepository,
  | 'resolveWorkKey'
  | 'findWorkBySourceUrl'
  | 'searchWorks'
  | 'lookupCatalogOverlay'
  | 'createOrResolveWorkAndMark'
  | 'resolveOrCreateWorkFromUrl'
  | 'getWorkPageData'
  | 'toggleReviewLike'
  | 'performQuickWorkAction'
  | 'getPovPageData'
>;

export function createMemoryWorksMethods(
  store: WebStoreInstance,
  defaultAllowLiveFetch: boolean,
  mergedAliases: Map<string, string> = new Map(),
): WorksMethods {
  const studies = store.state.studiesByHandle;
  const works = store.state.works;
  const markMethods = createMemoryMarkMethods(store);
  const todayIso = () => new Date().toISOString().slice(0, 10);

  return {
    async findWorkBySourceUrl(url: string): Promise<DemoWork | null> {
      const trimmed = (url || '').trim();
      if (!trimmed) return null;
      const internalKey = extractTouchedWorkKeyFromUrl(trimmed);
      if (internalKey && Object.hasOwn(works, internalKey)) return works[internalKey];
      const extraction = await extractFromHtmlAndUrl({ url: trimmed, html: '' });
      return Object.values(works).find(w => workMatchesSourceUrl(w, trimmed, extraction)) ?? null;
    },

    async searchWorks(
      query: string,
      opts?: { limit?: number; hideNsfw?: boolean; category?: string; viewerHandle?: string | null },
    ): Promise<DemoWork[]> {
      const q = (query || '').trim();
      const limit = Math.min(24, Math.max(1, opts?.limit ?? 12));
      const viewerStudy = opts?.viewerHandle && Object.hasOwn(studies, opts.viewerHandle) ? studies[opts.viewerHandle] : null;
      const viewerWorkIds = new Set((viewerStudy?.states ?? []).map(st => st.workId));
      const publicStateWorkIds = new Set<string>();
      for (const study of Object.values(studies)) {
        for (const st of study.states) {
          if (st.visibility !== 'private' && getSystemList(st) !== 'archive') publicStateWorkIds.add(st.workId);
        }
      }
      const all = Object.values(works).filter(w => {
        if ((opts?.hideNsfw && isWorkNsfw(w)) || (opts?.category && w.category !== opts.category)) return false;
        if (viewerWorkIds.has(w.id)) return true;
        const hasPublicActivity = publicStateWorkIds.has(w.id) || w.articles.some(art => art.visibility !== 'private');
        return hasPublicActivity && passesPublicCatalogSourceGate(w.sourceRefs);
      });
      const matches = q
        ? all.filter(w => {
            const refs = viewerWorkIds.has(w.id) ? w.sourceRefs : filterPublicSourceRefs(w.sourceRefs);
            const fields = [
              ...getAllWorkTitleAliases(w),
              w.creatorText,
              ...refs.flatMap(sr => [sr.canonicalUrl, `${sr.namespace}:${sr.externalId}`, sr.extractedTitle]),
            ];
            return matchesWorkSearchQuery(fields, q);
          })
        : all;
      return matches
        .sort((a, b) => (b.ratingCount || 0) - (a.ratingCount || 0) || a.primaryTitle.localeCompare(b.primaryTitle))
        .slice(0, limit);
    },

    async lookupCatalogOverlay(handle: string, keys: string[]): Promise<Record<string, CatalogOverlayEntry>> {
      return lookupMemoryCatalogOverlay(works, studies, handle, keys);
    },

    async createOrResolveWorkAndMark(handle: string, input: CreateWorkFromWebInput): Promise<CreateWorkFromWebResult> {
      const title = stripOuterBookQuotes(input.title);
      const sourceUrl = (input.sourceUrl || '').trim();
      if (!title && !sourceUrl) {
        return { kind: 'error', status: 400, error: t('wave2.titleRequired') };
      }
      if (codePointLength(title) > WORK_TITLE_MAX) {
        return { kind: 'error', status: 400, error: t('limits.workTitleTooLong') };
      }
      if (sourceUrl.length > URL_MAX) {
        return { kind: 'error', status: 400, error: t('limits.urlTooLong') };
      }
      if (weightedTextLength(input.note || '') > REVIEW_NOTE_MAX_WEIGHT) {
        return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
      }
      const resolvedMedia = resolveMediaTypeSelection(input.mediaType);
      const category = resolvedMedia.category;
      const subtype = input.subtype !== undefined ? input.subtype.trim() : resolvedMedia.subtype;
      let work: DemoWork | undefined;
      let created = false;
      let isNsfw = input.isNsfw === true;
      if (sourceUrl) {
        const html = input.allowLiveFetch === false ? '' : (await fetchWorkHtml(sourceUrl, input.allowLiveFetch ?? defaultAllowLiveFetch)).html;
        const extraction = await extractFromHtmlAndUrl({ url: sourceUrl, html });
        if (input.sourceNamespace?.trim()) extraction.namespace = input.sourceNamespace.trim().toLowerCase();
        if (input.sourceExternalId?.trim()) extraction.externalId = input.sourceExternalId.trim();
        if (input.localizedTitles) extraction.localizedTitles = input.localizedTitles;
        isNsfw ||= extraction.isNsfw === true || isAdultNamespace(extraction.namespace);
        const scrapedTitle = extraction.extractedTitle?.trim();
        if (title) {
          if (scrapedTitle && scrapedTitle.toLowerCase() !== title.toLowerCase() && !extraction.originalTitle) extraction.originalTitle = scrapedTitle;
          extraction.extractedTitle = title;
        }
        if (input.originalTitle?.trim()) extraction.originalTitle = input.originalTitle.trim();
        if (input.coverUrl?.trim()) extraction.extractedCoverUrl = input.coverUrl.trim();
        if (input.releaseYear && input.releaseYear > 0) extraction.releaseYear = input.releaseYear;
        if (input.creatorText?.trim()) extraction.creatorText = input.creatorText.trim();
        if (input.mediaType) { extraction.extractedCategory = category; extraction.extractedSubtype = subtype; }
        const resolved = store.resolveOrCreateWork(extraction, { title: title || undefined, category, coverUrl: input.coverUrl?.trim() || undefined });
        work = resolved.work;
        created = resolved.created;
        if (created && subtype && !work.subtype) work.subtype = subtype;
        if (input.backdropUrl?.trim() && !work.backdropUrl) work.backdropUrl = input.backdropUrl.trim();
      } else {
        const norm = (s: string) => s.normalize('NFKC').replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/[\p{P}\p{S}\s]/gu, '').toLowerCase();
        const normTitle = norm(title);
        const actorWorkIds = new Set(store.studyFor(handle).states.map(st => st.workId));
        work = Object.values(works).find(
          w => actorWorkIds.has(w.id) && w.category === category && getAllWorkTitleAliases(w).some(c => c && norm(c) === normTitle),
        );
        if (!work) {
          let id = generateShortId();
          while (Object.hasOwn(works, id)) id = generateShortId();
          const titleEntries = [{ title }, ...(input.originalTitle?.trim() ? [{ title: input.originalTitle.trim() }] : [])];
          work = works[id] = {
            id, primaryTitle: title, titlesI18n: mergeTitlesI18n({}, titleEntries), category, subtype,
            releaseYear: input.releaseYear ?? 0, creatorText: input.creatorText?.trim() ?? '', coverUrl: input.coverUrl?.trim() || undefined,
            backdropUrl: input.backdropUrl?.trim() || undefined,
            ratingAverage: '', ratingCount: 0,
            sourceRefs: [{ id: `sr-${id}`, workId: id, namespace: 'web', label: 'Web', externalId: id, canonicalUrl: `https://touched.page/works/${id}`, extractedTitle: title }],
            topicTags: [], impressions: [], articles: [],
          };
          created = true;
        }
      }
      const cleanTags = [...new Set((input.tags ?? []).map(tg => tg.trim().replace(/^#+/, '').trim()).filter(Boolean))].slice(0, 50);
      const markRes = await markMethods.markWorkFromWeb(handle, work.id, {
        status: (input.statusText || '').trim(),
        systemList: input.rating ? String(input.rating) : (input.systemList || 'ready'),
        rating: input.rating,
        note: (input.note || '').trim(),
        tags: cleanTags, topicTitle: '', topicScore: undefined, topicNote: '',
        visibility: input.visibility,
        allowComments: true, justNowLabel: input.justNowLabel,
      });
      if (markRes.kind === 'error') return markRes;
      if (markRes.kind === 'not_found') return { kind: 'error', status: 400, error: t('wave2.addWorkFailed') };
      const topicAttach = attachMemoryCreateWorkTopics(store.studyFor(handle), work, input.rating, input.topicEntries, input.topicIds);
      if (!topicAttach.ok) return { kind: 'error', status: 400, error: topicAttach.error };
      if (isNsfw) work.isNsfw = true;
      store.save();
      return { kind: 'ok', work, state: markRes.state, footprint: markRes.footprint, created };
    },
    async resolveWorkKey(key: string): Promise<WorkKeyResolution | null> {
      let decoded = (key || '').trim();
      if (!decoded) return null;
      if (decoded.includes('%')) {
        try {
          decoded = decodeURIComponent(decoded).trim();
        } catch (error) {
          console.warn('[touched.page] Malformed percent-encoding in work key:', error);
        }
      }
      if (!decoded) return null;
      if (Object.hasOwn(works, decoded)) {
        return { canonicalKey: works[decoded].id, matchedVia: 'canonical' };
      }
      if (mergedAliases.has(decoded)) {
        let cursor = decoded;
        for (let hop = 0; hop < 10 && mergedAliases.has(cursor); hop++) {
          cursor = mergedAliases.get(cursor)!;
        }
        if (Object.hasOwn(works, cursor)) {
          return { canonicalKey: works[cursor].id, matchedVia: 'merged' };
        }
      }
      const alias = parseSourceAlias(decoded);
      if (alias) {
        const targetNs = alias.namespace.toLowerCase();
        const match = Object.values(works).find(w =>
          w.sourceRefs.some(
            sr => sr.namespace.toLowerCase() === targetNs && sr.externalId === alias.externalId,
          ),
        );
        if (match) {
          return { canonicalKey: match.id, matchedVia: 'alias' };
        }
      }
      return null;
    },
    async resolveOrCreateWorkFromUrl(url: string, opts?: { html?: string; allowLiveFetch?: boolean }) {
      const html =
        opts?.html ?? (await fetchWorkHtml(url, opts?.allowLiveFetch ?? defaultAllowLiveFetch)).html;
      const extraction = await extractFromHtmlAndUrl({ url, html });
      const resolved = store.resolveOrCreateWork(extraction);
      store.save();
      return { ...resolved, extraction };
    },

    async getWorkPageData(
      workId: string,
      viewerHandle: string | null,
      opts: { lang: string; sort: string },
    ): Promise<WorkPageData | null> {
      if (!Object.hasOwn(works, workId)) return null;
      const work = works[workId];
      const allowedLangs = parseLangFilter(opts.lang);
      const viewerStudy = viewerHandle && Object.hasOwn(studies, viewerHandle) ? studies[viewerHandle] : null;
      const viewerWorkState = viewerStudy?.states.find(st => st.workId === work.id) ?? null;

      const impressions: DemoFootprint[] = [];
      for (const study of Object.values(studies)) {
        const st = study.states.find(item => item.workId === work.id);
        if (!st || st.visibility === 'private' || !isQualifyingReviewState(st)) continue;
        if (!allowedLangs.includes(resolveStateLanguage(st, study))) continue;
        const fp = stateToReview(st, study, work);
        const likers = store.state.reviewLikes?.[fp.id] ?? [];
        fp.likeCount = likers.length;
        fp.viewerLiked = Boolean(viewerHandle && likers.includes(viewerHandle));
        impressions.push(fp);
      }
      const articles = work.articles
        .filter(art => art.visibility !== 'private' && allowedLangs.includes(art.language))
        .map(art => {
          const likers = store.state.articleLikes?.[art.id] ?? [];
          return {
            ...art,
            likeCount: likers.length,
            likedByViewer: Boolean(viewerHandle && likers.includes(viewerHandle)),
          };
        });

      const reviewerContextByHandle: Record<string, ReviewerSocialContext> = {};
      let viewerRatedCount: number | undefined;
      if (viewerStudy && viewerHandle) {
        const viewerFollowing = new Set(viewerStudy.followingHandles);
        const viewerRatedByWork = new Map<string, number>();
        for (const st of viewerStudy.states) {
          if (getSystemList(st) === 'archive') continue;
          const rating = resolveStateRating(st);
          if (rating !== undefined && !viewerRatedByWork.has(st.workId)) {
            viewerRatedByWork.set(st.workId, rating);
          }
        }
        viewerRatedCount = viewerRatedByWork.size;
        const authorHandles = [
          ...new Set([...impressions.map(fp => fp.userHandle), ...articles.map(art => art.userHandle)]),
        ].filter(h => h && h !== viewerHandle);
        for (const authorHandle of authorHandles) {
          const authorStudy = Object.hasOwn(studies, authorHandle) ? studies[authorHandle] : undefined;
          let sharedRatedCount = 0;
          let sharedTier5Count = 0;
          let pairSum = 0;
          let sharedOtherCount = 0;
          if (authorStudy && viewerRatedByWork.size > 0) {
            const seenAuthorWorks = new Set<string>();
            for (const st of authorStudy.states) {
              if (st.visibility === 'private' || getSystemList(st) === 'archive') continue;
              const rating = resolveStateRating(st);
              if (rating === undefined) continue;
              if (seenAuthorWorks.has(st.workId)) continue;
              seenAuthorWorks.add(st.workId);
              const viewerRating = viewerRatedByWork.get(st.workId);
              if (viewerRating !== undefined) {
                sharedRatedCount += 1;
                if (rating === 5 && viewerRating === 5) sharedTier5Count += 1;
                if (st.workId !== work.id) {
                  pairSum += pairRatingAffinity(viewerRating, rating);
                  sharedOtherCount += 1;
                }
              }
            }
          }
          const isFollowing = viewerFollowing.has(authorHandle);
          reviewerContextByHandle[authorHandle] = {
            isFollowing,
            sharedRatedCount,
            sharedTier5Count,
            affinityScore: computeTasteAffinityScore({ isFollowing, pairSum, sharedOtherCount }),
          };
        }
      }
      const affinityByHandle: Record<string, number> = {};
      for (const [h, ctx] of Object.entries(reviewerContextByHandle)) {
        if (ctx.affinityScore !== undefined) affinityByHandle[h] = ctx.affinityScore;
      }
      const resolvedSort = resolveWorkSortParam(opts.sort, Boolean(viewerHandle));
      const sortedImpressions = sortWorkReviews(impressions, resolvedSort, affinityByHandle);
      const sortedArticles = sortWorkArticles(articles, resolvedSort, affinityByHandle);
      const relatedWorks = (work.relatedWorks ?? [])
        .map(rel => {
          const rw = works[rel.workId];
          return rw ? { work: rw, relationLabel: rel.relationLabel } : null;
        })
        .filter((item): item is { work: DemoWork; relationLabel: string } => Boolean(item));

      const fans = Object.values(studies).filter(s =>
        s.states.some(
          st =>
            st.workId === work.id &&
            getSystemList(st) !== 'archive' &&
            st.rating !== undefined &&
            st.rating >= 4 &&
            st.visibility !== 'private',
        ),
      );
      const scores = new Map<string, number>();
      for (const s of fans) {
        for (const st of s.states) {
          if (
            st.workId !== work.id &&
            getSystemList(st) !== 'archive' &&
            st.rating !== undefined &&
            st.rating >= 4 &&
            st.visibility !== 'private' &&
            hasVerifiedWorkSource(works[st.workId]?.sourceRefs)
          ) {
            scores.set(st.workId, (scores.get(st.workId) || 0) + 1);
          }
        }
      }
      const alsoLikedStates = [...scores.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([id]) => fans.flatMap(s => s.states).find(st => st.workId === id))
        .filter((st): st is DemoUserState => Boolean(st));

      const viewerMutes = viewerHandle ? (store.state.mutesByHandle?.[viewerHandle] ?? []) : [];
      const viewerMutedWorkId =
        viewerMutes.find(m => m.targetType === 'work' && (m.targetWorkId === work.id || m.workPublicId === work.id))?.id ??
        null;

      const communityTags = computeMemoryCommunityTags(studies, work.id);

      return {
        work,
        relatedWorks,
        impressions: sortedImpressions,
        articles: sortedArticles,
        alsoLikedStates,
        communityTags,
        worksMap: { ...works },
        viewerWorkState,
        viewerRatedCount,
        viewerMutedWorkId,
        reviewerContextByHandle,
        avatars: collectAvatars(studies),
      };
    },

    async toggleReviewLike(viewerHandle: string, stateId: string) {
      let targetState: DemoUserState | undefined;
      for (const study of Object.values(studies)) {
        const match = study.states.find(
          st => (st.id || `st-${study.handle}-${st.workId}`) === stateId || st.id === stateId,
        );
        if (match) {
          targetState = match;
          break;
        }
      }
      if (
        !targetState ||
        targetState.visibility === 'private' ||
        getSystemList(targetState) === 'archive' ||
        !isQualifyingReviewState(targetState)
      ) {
        return { ok: false as const, status: 404 as const, error: 'Review not found' };
      }
      store.state.reviewLikes ??= {};
      const prev = store.state.reviewLikes[stateId] ?? [];
      const hasLiked = prev.includes(viewerHandle);
      const next = hasLiked ? prev.filter(h => h !== viewerHandle) : [...prev, viewerHandle];
      store.state.reviewLikes[stateId] = next;
      store.save();
      return { ok: true as const, liked: !hasLiked, likeCount: next.length };
    },

    async performQuickWorkAction(handle: string, workId: string, action: 'done' | 'reconsume' | 'favorite') {
      if (!Object.hasOwn(works, workId)) return { ok: false as const, status: 404 as const };
      store.performDailyCheckin(handle, todayIso());
      store.performQuickWorkAction(handle, workId, action);
      return { ok: true as const, canPublishPublicly: store.canPublish(handle) };
    },

    async getPovPageData(rawTag: string): Promise<PovPageData> {
      return buildMemoryPovPageData(works, studies, rawTag);
    },
  };
}
