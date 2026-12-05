import { normalizeRating } from '@touched/widgets';
import { t } from '../i18n.js';
import {
  codePointLength,
  parseValidatedTierLabelsInput,
  REVIEW_NOTE_MAX_WEIGHT,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_DESC_MAX,
  TOPIC_MAX_COUNT,
  TOPIC_TITLE_MAX,
  weightedTextLength,
} from '../utils/limits.js';
import { isWorkNsfw, shouldHideNsfwOnSpace } from '../utils/nsfw.js';
import { filterPublicSourceRefs } from '../utils/verified-sources.js';
import {
  getSystemList,
  normalizeTopicVisibility,
  parseTopicVisibilityStrict,
  type DemoTopic,
  type DemoUserState,
} from './types.js';
import { collectAvatars, type WebStoreInstance } from './memory-repository.js';
import { getMemoryNsfwMode } from './memory-repo-mutes-feed.js';
import type {
  SaveTopicInput,
  SaveTopicResult,
  TierBatchResult,
  TierMoveResult,
  TopicEditPageData,
  TopicPageData,
  TopicPageItemData,
  WebRepository,
} from './repository.js';

type TopicTierMethods = Pick<
  WebRepository,
  'getTopicPageData' | 'getTopicEditPageData' | 'saveTopic' | 'deleteTopic' | 'resetTiers' | 'saveTierBatch' | 'moveTierItem'
>;

export function createMemoryTopicTierMethods(store: WebStoreInstance): TopicTierMethods {
  const studies = store.state.studiesByHandle;
  const works = store.state.works;
  const todayIso = () => new Date().toISOString().slice(0, 10);

  return {
    async getTopicPageData(
      topicId: string,
      viewerHandle: string | null,
      opts?: { expectedHandle?: string },
    ): Promise<TopicPageData | null> {
      const cleanId = (topicId || '').trim();
      if (!cleanId || cleanId === 'global' || cleanId === 'new') return null;

      let ownerStudy: (typeof studies)[string] | undefined;
      let foundTopic: DemoTopic | undefined;
      const candidates = opts?.expectedHandle
        ? (Object.hasOwn(studies, opts.expectedHandle) ? [studies[opts.expectedHandle]] : [])
        : Object.values(studies);
      for (const st of candidates) {
        const tp = st.topics.find(item => item.id === cleanId);
        if (tp) {
          ownerStudy = st;
          foundTopic = tp;
          break;
        }
      }
      if (!ownerStudy || !foundTopic) return null;

      const isOwner = Boolean(viewerHandle && viewerHandle === ownerStudy.handle);
      const vis = normalizeTopicVisibility(foundTopic.visibility);
      if (vis === 'private' && !isOwner) return null;

      const viewerStudy = viewerHandle && Object.hasOwn(studies, viewerHandle) ? studies[viewerHandle] : null;
      const hideNsfw = shouldHideNsfwOnSpace(
        viewerHandle ? { nsfwMode: getMemoryNsfwMode(store, viewerHandle) } : null,
        isOwner,
      );
      const ownerStateByWork = new Map(ownerStudy.states.map(st => [st.workId, st]));
      const viewerLibraryWorkIds = viewerStudy
        ? viewerStudy.states.filter(st => getSystemList(st) !== 'archive').map(st => st.workId)
        : [];

      let hiddenPrivateCount = 0;
      const items: TopicPageItemData[] = [];
      const seenWorkIds = new Set<string>();
      for (let idx = 0; idx < foundTopic.items.length; idx++) {
        const rawItem = foundTopic.items[idx];
        if (seenWorkIds.has(rawItem.workId)) continue;
        seenWorkIds.add(rawItem.workId);
        const rawWork = works[rawItem.workId];
        if (!rawWork) continue;

        const ownerSt = ownerStateByWork.get(rawItem.workId);
        if (ownerSt && getSystemList(ownerSt) === 'archive') continue;
        if (ownerSt?.visibility === 'private') {
          if (!isOwner) continue;
          hiddenPrivateCount += 1;
        }
        const scopedWork = isOwner ? rawWork : { ...rawWork, sourceRefs: filterPublicSourceRefs(rawWork.sourceRefs) };
        if (hideNsfw && isWorkNsfw(scopedWork)) continue;

        const score =
          typeof rawItem.topicScore === 'number' && rawItem.topicScore >= 1 && rawItem.topicScore <= 5
            ? rawItem.topicScore
            : 0;
        items.push({
          workId: scopedWork.id,
          work: scopedWork,
          topicScore: score,
          contextNote: rawItem.contextNote ?? '',
          sortOrder: rawItem.sortOrder ?? idx,
          ownerState: ownerSt
            ? {
                rating: ownerSt.rating,
                systemList: getSystemList(ownerSt),
                statusText: ownerSt.statusText || ownerSt.partContext || ownerSt.status || '',
                summaryNote: ownerSt.summaryNote || '',
                customCoverUrl: ownerSt.customCoverUrl,
                sortTitle: ownerSt.sortTitle,
                customTitle: ownerSt.customTitle,
                customCategory: ownerSt.customCategory,
                customSubtype: ownerSt.customSubtype,
                customCreator: ownerSt.customCreator,
                customReleaseYear: ownerSt.customReleaseYear ?? null,
                customNsfw: ownerSt.customNsfw ?? null,
                visibility: ownerSt.visibility === 'private' ? 'private' : 'public',
                updatedAt: ownerSt.updatedAt,
              }
            : null,
        });
      }
      items.sort((a, b) => (b.topicScore || 0) - (a.topicScore || 0) || a.sortOrder - b.sortOrder);

      return {
        topic: {
          ...foundTopic,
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
          handle: ownerStudy.handle,
          displayName: ownerStudy.displayName,
          bio: ownerStudy.bio,
          avatarUrl: ownerStudy.avatarUrl,
          tierLabels: ownerStudy.tierLabels,
        },
        items,
        hiddenPrivateCount,
        isOwner,
        viewerFollowingOwner: Boolean(viewerStudy && !isOwner && viewerStudy.followingHandles.includes(ownerStudy.handle)),
        viewerLibraryWorkIds,
        avatars: collectAvatars(studies),
      };
    },

    async getTopicEditPageData(
      handle: string,
      topicId: string | undefined,
      globalTitle: string,
    ): Promise<TopicEditPageData | null> {
      if (!Object.hasOwn(studies, handle)) return null;
      const study = store.studyFor(handle);
      let topic: DemoTopic | undefined;
      if (topicId === 'global') {
        topic = {
          id: 'global',
          title: globalTitle,
          description: '',
          isSystem: true,
          tierLabels: study.tierLabels,
          items: study.states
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
        topic = study.topics.find(tp => tp.id === topicId || tp.title === topicId);
        if (!topic) return null;
      }
      return {
        handle,
        study,
        works: { ...works },
        topic,
        tierLabels: study.tierLabels,
        avatars: collectAvatars(studies),
      };
    },

    async saveTopic(handle: string, topicIdParam: string | undefined, input: SaveTopicInput): Promise<SaveTopicResult> {
      const study = store.studyFor(handle);
      const body = input.body as Record<string, any>;
      const title = String(body.title ?? '').trim();
      const description = String(body.description ?? '').trim();
      if (topicIdParam === 'global') {
        const parsedLabels = parseValidatedTierLabelsInput(study.tierLabels, body);
        if (!parsedLabels.ok) {
          return { kind: 'error', status: 400, error: t('limits.tierLabelInvalid') };
        }
        for (const st of study.states) {
          if (body[`topicNote_${st.workId}`] !== undefined && weightedTextLength(String(body[`topicNote_${st.workId}`])) > REVIEW_NOTE_MAX_WEIGHT) {
            return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
          }
        }
        if (parsedLabels.hasInput) {
          study.tierLabels = parsedLabels.next ?? undefined;
        }
        for (const st of study.states) {
          if (body[`topicNote_${st.workId}`] !== undefined) {
            st.summaryNote = String(body[`topicNote_${st.workId}`]).trim();
          }
        }
        if (!input.isJson || body.workIds !== undefined) {
          const rawWorkIds = body.workIds;
          const checkedIds = new Set(
            Array.isArray(rawWorkIds) ? rawWorkIds.map(String) : rawWorkIds ? [String(rawWorkIds)] : [],
          );
          for (const st of study.states) {
            if (checkedIds.has(st.workId)) {
              if (getSystemList(st) === 'archive') {
                st.systemList = st.rating ? (String(st.rating) as NonNullable<DemoUserState['systemList']>) : 'ready';
              }
            } else {
              st.systemList = 'archive';
              for (const tp of study.topics) {
                tp.items = tp.items.filter(i => i.workId !== st.workId);
              }
            }
          }
        }
        store.save();
        return { kind: 'saved_global', tierLabels: study.tierLabels };
      }

      if (!title || codePointLength(title) > TOPIC_TITLE_MAX) {
        return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
      }
      if (codePointLength(description) > TOPIC_DESC_MAX) {
        return { kind: 'error', status: 400, error: t('limits.topicDescTooLong') };
      }
      const rawVisibility = body.visibility !== undefined ? String(body.visibility).trim() : '';
      const requestedVisibility = rawVisibility ? parseTopicVisibilityStrict(rawVisibility) : null;
      if (rawVisibility && !requestedVisibility) {
        return { kind: 'error', status: 400, error: t('topicPage.invalidVisibility') };
      }
      let topic = topicIdParam
        ? study.topics.find(tp => tp.id === topicIdParam || tp.title === topicIdParam)
        : study.topics.find(tp => tp.title === title);
      if (topicIdParam && !topic) return { kind: 'not_found' };
      if (!topic && study.topics.length >= TOPIC_MAX_COUNT) {
        return { kind: 'error', status: 400, error: t('library.themeListLimit') };
      }
      const parsedLabels = parseValidatedTierLabelsInput(topic?.tierLabels, body);
      if (!parsedLabels.ok) {
        return { kind: 'error', status: 400, error: t('limits.tierLabelInvalid') };
      }
      if (body.returnTo !== undefined || body.workIds !== undefined) {
        const rawWorkIds = body.workIds;
        const checkedWorkIds = Array.isArray(rawWorkIds) ? rawWorkIds.map(String) : rawWorkIds ? [String(rawWorkIds)] : [];
        for (const wId of checkedWorkIds) {
          if (body[`topicNote_${wId}`] !== undefined && codePointLength(String(body[`topicNote_${wId}`]).trim()) > TOPIC_CONTEXT_NOTE_MAX) {
            return { kind: 'error', status: 400, error: t('limits.topicNoteTooLong') };
          }
        }
      }
      if (topic) {
        topic.title = title;
        if (body.description !== undefined) topic.description = description || title;
        if (requestedVisibility) topic.visibility = requestedVisibility;
      } else {
        topic = {
          id: 'topic-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          title,
          description: description || title,
          visibility: requestedVisibility ?? 'public',
          items: [],
        };
        study.topics.push(topic);
      }
      if (parsedLabels.hasInput) {
        topic.tierLabels = parsedLabels.next ?? undefined;
      }
      if (body.returnTo !== undefined || body.workIds !== undefined) {
        const rawWorkIds = body.workIds;
        const checkedWorkIds = Array.isArray(rawWorkIds) ? rawWorkIds.map(String) : rawWorkIds ? [String(rawWorkIds)] : [];
        const prevMap = new Map(topic.items.map(i => [i.workId, i]));
        topic.items = checkedWorkIds.flatMap(wId => {
          const st = study.states.find(s => s.workId === wId);
          if (!st) return [];
          const rawScore = body[`topicScore_${wId}`];
          const parsedScore =
            rawScore === '0' || rawScore === '' ? 0 : (normalizeRating(rawScore) ?? prevMap.get(wId)?.topicScore ?? 0);
          const note =
            body[`topicNote_${wId}`] !== undefined
              ? String(body[`topicNote_${wId}`]).trim()
              : (prevMap.get(wId)?.contextNote ?? '');
          return [
            {
              workId: wId,
              workTitle: st.workTitle,
              category: st.category,
              globalRating: st.rating ?? 0,
              topicScore: parsedScore,
              contextNote: note,
            },
          ];
        });
      }
      store.performDailyCheckin(handle, todayIso());
      store.save();
      return { kind: 'saved_topic', topic };
    },

    async deleteTopic(handle: string, topicId: string): Promise<boolean> {
      const study = store.studyFor(handle);
      const idx = study.topics.findIndex(tp => tp.id === topicId || tp.title === topicId);
      if (idx === -1) return false;
      study.topics.splice(idx, 1);
      store.save();
      return true;
    },

    async resetTiers(handle: string, input: { topicId?: string; category?: string; tag?: string }) {
      const study = store.studyFor(handle);
      const rawTopicId = (input.topicId ?? '').trim();
      const matchedTopic = rawTopicId
        ? study.topics.find(tp => tp.id === rawTopicId || tp.title === rawTopicId)
        : undefined;
      if (matchedTopic) {
        matchedTopic.items.forEach(item => {
          item.topicScore = 0;
        });
        store.save();
        return { count: matchedTopic.items.length, topic: matchedTopic };
      }
      const selected = study.states.filter(
        st =>
          getSystemList(st) !== 'archive' &&
          (!input.category || input.category === 'all' || st.category === input.category) &&
          (!input.tag || st.tags?.includes(String(input.tag))),
      );
      let resetCount = 0;
      selected.forEach((st, i) => {
        const alreadyReady = getSystemList(st) === 'ready' && st.rating == null;
        if (alreadyReady) {
          if ((st.tierOrder ?? 0) !== i) st.tierOrder = i;
          return;
        }
        st.rating = undefined;
        st.systemList = 'ready';
        st.tierOrder = i;
        st.updatedAt = new Date().toISOString();
        resetCount += 1;
      });
      store.save();
      return { count: resetCount };
    },

    async saveTierBatch(handle: string, input: { topicId?: string; tiers: unknown }): Promise<TierBatchResult> {
      const study = store.studyFor(handle);
      const topicId = (input.topicId ?? '').trim();
      const topic = topicId ? study.topics.find(tp => tp.id === topicId || tp.title === topicId) : undefined;
      if (topicId && !topic) return { ok: false, status: 404, error: t('library.themeListNotFound') };
      const tiers = input.tiers as Record<string, string[]>;
      if (!tiers || typeof tiers !== 'object' || Array.isArray(tiers)) {
        return { ok: false, status: 400, error: t('invalidBoard') };
      }
      const seen = new Set<string>();
      for (const [tier, ids] of Object.entries(tiers)) {
        if (
          !['ready', 'archive', '5', '4', '3', '2', '1'].includes(tier) ||
          !Array.isArray(ids) ||
          ids.some(id => seen.has(id) || !study.states.some(st => st.workId === id) || !seen.add(id))
        ) {
          return { ok: false, status: 400, error: t('invalidBoard') };
        }
      }
      if (topic) {
        const previous = new Map(topic.items.map(item => [item.workId, item]));
        topic.items = ['5', '4', '3', '2', '1', 'ready'].flatMap(tier =>
          (tiers[tier] || []).map(workId => {
            const state = study.states.find(st => st.workId === workId)!;
            return {
              workId,
              workTitle: state.workTitle,
              category: state.category,
              topicScore: tier === 'ready' ? 0 : Number(tier),
              globalRating: state.rating ?? 5,
              contextNote: previous.get(workId)?.contextNote ?? state.summaryNote ?? '',
            };
          }),
        );
        store.performDailyCheckin(handle, todayIso());
        store.save();
        return { ok: true, topic };
      }
      let anyTierChanged = false;
      for (const [tier, ids] of Object.entries(tiers)) {
        const nextRating = ['ready', 'archive'].includes(tier) ? undefined : Number(tier);
        ids.forEach((id, i) => {
          const st = study.states.find(s => s.workId === id)!;
          const tierChanged = getSystemList(st) !== tier || (st.rating ?? undefined) !== nextRating;
          const orderChanged = (st.tierOrder ?? 0) !== i;
          if (!tierChanged && !orderChanged) return;
          if (tierChanged) {
            anyTierChanged = true;
            Object.assign(st, {
              systemList: tier,
              rating: nextRating,
              tierOrder: i,
              updatedAt: new Date().toISOString(),
            });
          } else {
            st.tierOrder = i;
          }
        });
      }
      if (anyTierChanged) store.performDailyCheckin(handle, todayIso());
      store.save();
      return { ok: true };
    },

    async moveTierItem(
      handle: string,
      input: { workId: string; targetTier: string; topicId?: string; targetIndex?: unknown },
    ): Promise<TierMoveResult> {
      const study = store.studyFor(handle);
      const state = study.states.find(s => s.workId === input.workId);
      if (!state) return { ok: false, status: 404, error: t('missingWorkRecord') };
      const targetTier =
        input.targetTier === 'restore' ? (state.rating ? String(state.rating) : 'ready') : input.targetTier;
      if (!['ready', 'archive', '5', '4', '3', '2', '1'].includes(targetTier)) {
        return { ok: false, status: 400, error: t('invalidRating') };
      }
      const rawTopicId = (input.topicId ?? '').trim();
      const topic = rawTopicId ? study.topics.find(tp => tp.id === rawTopicId || tp.title === rawTopicId) : undefined;
      if (topic) {
        const score = targetTier === 'ready' || targetTier === 'archive' ? 0 : (normalizeRating(targetTier) ?? 0);
        const existing = topic.items.find(i => i.workId === input.workId);
        const movedItem = existing
          ? { ...existing, topicScore: score }
          : {
              workId: input.workId,
              workTitle: state.workTitle,
              category: state.category,
              globalRating: state.rating ?? 0,
              topicScore: score,
              contextNote: state.summaryNote ?? '',
            };
        const otherTiers = topic.items.filter(
          i => i.workId !== input.workId && (score === 0 ? (i.topicScore ?? 0) !== 0 : (i.topicScore ?? 0) !== score),
        );
        const sameTierPeers = topic.items.filter(
          i => i.workId !== input.workId && (score === 0 ? (i.topicScore ?? 0) === 0 : (i.topicScore ?? 0) === score),
        );
        const idx = Number.isInteger(input.targetIndex)
          ? Math.max(0, Math.min(sameTierPeers.length, input.targetIndex as number))
          : sameTierPeers.length;
        sameTierPeers.splice(idx, 0, movedItem);
        topic.items = [...otherTiers, ...sameTierPeers];
        store.save();
        return { ok: true, workId: input.workId, targetTier, topicId: topic.id };
      }
      const prevTier = getSystemList(state);
      const nextRating = targetTier === 'ready' || targetTier === 'archive' ? undefined : (normalizeRating(targetTier) ?? 5);
      const tierChanged = prevTier !== targetTier || (state.rating ?? undefined) !== nextRating;
      state.systemList = targetTier as NonNullable<DemoUserState['systemList']>;
      const peers = study.states
        .filter(s => s !== state && getSystemList(s) === targetTier)
        .sort((a, b) => (a.tierOrder ?? 0) - (b.tierOrder ?? 0));
      const index = Number.isInteger(input.targetIndex) ? Math.max(0, Math.min(peers.length, input.targetIndex as number)) : peers.length;
      peers.splice(index, 0, state);
      peers.forEach((st, i) => { st.tierOrder = i; });
      state.rating = nextRating;
      if (tierChanged) state.updatedAt = new Date().toISOString();
      store.save();
      return { ok: true, workId: input.workId, targetTier };
    },
  };
}
