import { normalizeRating } from '@touched/widgets';
import { cleanWorkTitle, localizedWorkTitle, t } from '../i18n.js';
import {
  codePointLength,
  REVIEW_NOTE_MAX_WEIGHT,
  SORT_TITLE_MAX,
  STATUS_TEXT_MAX,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_TITLE_MAX,
  URL_MAX,
  weightedTextLength,
  WORK_TITLE_MAX,
} from '../utils/limits.js';
import { mergeTitlesI18n, removeWorkTitleAlias } from '../utils/work-titles.js';
import type { DemoUserState } from './types.js';
import { collectAvatars, type WebStoreInstance } from './memory-repository.js';
import { getMemoryDefaultWorkVisibility } from './memory-repo-mutes-feed.js';
import type {
  DeleteWorkAliasResult,
  WebRepository,
  WorkEditMutationInput,
  WorkEditMutationResult,
  WorkEditPageData,
} from './repository.js';

type WorkEditMethods = Pick<
  WebRepository,
  'getWorkEditPageData' | 'saveWorkEdit' | 'deleteWorkAlias' | 'deleteWorkFromLibrary'
>;

export function createMemoryWorkEditMethods(store: WebStoreInstance): WorkEditMethods {
  const studies = store.state.studiesByHandle;
  const works = store.state.works;
  const todayIso = () => new Date().toISOString().slice(0, 10);
  const countWorkUsers = (workId: string): number => {
    const handles = new Set<string>();
    for (const [h, st] of Object.entries(studies)) {
      if (
        st.states.some(s => s.workId === workId) ||
        st.topics.some(tp => tp.items.some(i => i.workId === workId)) ||
        st.articles.some(a => a.workId === workId || (a.workIds ?? []).includes(workId))
      ) {
        handles.add(h);
      }
    }
    return handles.size;
  };

  return {
    async getWorkEditPageData(handle: string, workId: string): Promise<WorkEditPageData | null> {
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) return null;
      const study = studies[handle];
      const isSharedWork = countWorkUsers(workId) >= 2;
      return {
        handle,
        study,
        work: works[workId],
        tierLabels: study.tierLabels,
        avatars: collectAvatars(studies),
        workEditGuard: { isSharedWork, canManageGlobalMeta: !isSharedWork },
      };
    },

    async saveWorkEdit(handle: string, workId: string, input: WorkEditMutationInput): Promise<WorkEditMutationResult> {
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) return { kind: 'not_found' };
      const work = works[workId];
      const study = store.studyFor(handle);
      const body = input.body as Record<string, any>;
      const activeTab = String(body.activeTab ?? '').trim();
      const isScopedTab = ['general', 'curation', 'media'].includes(activeTab);

      let userState = study.states.find(st => st.workId === workId);
      if (!userState) {
        const defaultVis = getMemoryDefaultWorkVisibility(store, handle);
        userState = {
          id: `st-${Date.now()}`,
          workId,
          workTitle: work.primaryTitle,
          category: work.category,
          subtype: work.subtype,
          status: '',
          summaryNote: '',
          visibility: defaultVis === 'private' || !store.canPublish(handle) ? 'private' : 'public',
          workUrl: work.sourceRefs[0]?.canonicalUrl || `https://touched.page/works/${workId}`,
          discussUrl: `/works/${workId}`,
          reconsumeCount: 0,
          updatedAt: todayIso(),
        };
        study.states.unshift(userState);
      }

      if (!isScopedTab || activeTab === 'general') {
        const rawPlacement = String(body.placement ?? '').trim();
        const rawTier = String(body.rating ?? body.systemList ?? 'ready').trim();
        const parsedRating = normalizeRating(rawTier) ?? undefined;
        const isInbox = rawPlacement === 'inbox' || body.systemList === 'archive' || rawTier === 'archive';
        const sysList: NonNullable<DemoUserState['systemList']> = isInbox
          ? 'archive'
          : parsedRating
            ? (String(parsedRating) as NonNullable<DemoUserState['systemList']>)
            : 'ready';
        const statusText = String(body.statusText ?? body.partContext ?? '').trim();
        const summaryNote = String(body.note ?? body.summaryNote ?? '').trim();
        const requestedVis =
          body.visibility === 'private' || body.visibility === 'public' ? body.visibility : userState.visibility;
        const visibility = requestedVis === 'private' || !store.canPublish(handle) ? 'private' : 'public';
        if (codePointLength(statusText) > STATUS_TEXT_MAX) {
          return { kind: 'error', status: 400, error: t('limits.statusTooLong') };
        }
        if (weightedTextLength(summaryNote) > REVIEW_NOTE_MAX_WEIGHT) {
          return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
        }
        Object.assign(userState, {
          systemList: sysList,
          rating: parsedRating,
          status: statusText,
          statusText,
          partContext: statusText,
          summaryNote,
          visibility,
          updatedAt: todayIso(),
        });
      }

      if (!isScopedTab || activeTab === 'curation') {
        const rawTags = Array.isArray(body.tags) ? body.tags : String(body.tags ?? '').split(/[,，]/);
        const tags = [
          ...new Set(rawTags.map((tg: unknown) => String(tg).trim().replace(/^#+/, '').trim()).filter(Boolean)),
        ] as string[];
        const allTags = new Set([
          ...study.states.filter(st => st.workId !== workId).flatMap(st => st.tags || []),
          ...tags,
        ]);
        const topicTitle = String(body.topicTitle ?? '').trim();
        if (topicTitle && codePointLength(topicTitle) > TOPIC_TITLE_MAX) {
          return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
        }
        if (body.topicNote !== undefined && codePointLength(String(body.topicNote).trim()) > TOPIC_CONTEXT_NOTE_MAX) {
          return { kind: 'error', status: 400, error: t('limits.topicNoteTooLong') };
        }
        if (
          allTags.size > 50 ||
          (topicTitle && !study.topics.some(tp => tp.title === topicTitle) && study.topics.length >= 50)
        ) {
          return { kind: 'error', status: 400, error: t('organizationLimit') };
        }
        userState.updatedAt = todayIso();
        const curRating = userState.rating;

        if (activeTab === 'curation' || body.topicIds !== undefined) {
          const rawTopicIds = body.topicIds;
          const submittedKeys = [
            ...new Set(
              (Array.isArray(rawTopicIds) ? rawTopicIds.map(String) : rawTopicIds ? [String(rawTopicIds)] : [])
                .map(s => s.trim())
                .filter(Boolean),
            ),
          ];
          const effectiveKeys =
            submittedKeys.length > 0
              ? submittedKeys
              : body.topicIds === undefined
                ? tags.map(tg => study.topics.find(tp => tp.title === tg)?.id ?? `tag:${tg}`)
                : [];
          const attachedTopicIds = new Set<string>();
          const attachedTitles: string[] = [];

          for (const key of effectiveKeys) {
            let tp = key.startsWith('tag:')
              ? study.topics.find(item => item.title === key.slice(4).trim())
              : study.topics.find(item => item.id === key);
            if (!tp) {
              const title = (key.startsWith('tag:') ? key.slice(4) : key).trim();
              if (title && codePointLength(title) > TOPIC_TITLE_MAX) {
                return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
              }
              if (title && study.topics.length < 50) {
                tp = {
                  id: `topic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                  title,
                  description: title,
                  items: [],
                };
                study.topics.push(tp);
              }
            }
            if (tp) {
              attachedTopicIds.add(tp.id);
              attachedTitles.push(tp.title);
              const rawScore = body[`topicScore_${key}`] ?? body[`topicScore_${tp.id}`];
              const score = normalizeRating(rawScore) ?? 0;
              const note = String(body[`topicNote_${key}`] ?? body[`topicNote_${tp.id}`] ?? '').trim();
              if (codePointLength(note) > TOPIC_CONTEXT_NOTE_MAX) {
                return { kind: 'error', status: 400, error: t('limits.topicNoteTooLong') };
              }
              const existing = tp.items.find(i => i.workId === workId);
              const item = {
                workId,
                workTitle: work.primaryTitle,
                category: work.category,
                globalRating: curRating || 0,
                topicScore: score,
                contextNote: note,
              };
              if (existing) Object.assign(existing, item);
              else tp.items.push(item);
            }
          }
          for (const tp of study.topics) {
            if (!attachedTopicIds.has(tp.id)) {
              tp.items = tp.items.filter(i => i.workId !== workId);
            }
          }
          userState.tags = [...new Set(attachedTitles)].slice(0, 50);
        } else {
          userState.tags = tags.slice(0, 50);
        }

        if (topicTitle) {
          let tp = study.topics.find(item => item.title === topicTitle);
          if (!tp) {
            tp = { id: `topic-${Date.now().toString(36)}`, title: topicTitle, description: topicTitle, items: [] };
            study.topics.push(tp);
          }
          const score =
            normalizeRating(body.topicScore) ?? tp.items.find(i => i.workId === workId)?.topicScore ?? (curRating || 5);
          const note = String(body.topicNote ?? '').trim();
          const existing = tp.items.find(i => i.workId === workId);
          const item = {
            workId,
            workTitle: work.primaryTitle,
            category: work.category,
            globalRating: curRating || 0,
            topicScore: score,
            contextNote: note,
          };
          if (existing) Object.assign(existing, item);
          else tp.items.push(item);
        }
      }

      if (!isScopedTab || activeTab === 'media') {
        const allowComments =
          body.allowComments !== undefined
            ? input.isJson
              ? body.allowComments !== false
              : body.allowComments === 'on' || body.allowComments === 'true' || body.allowComments === '1'
            : (userState.allowComments ?? true);
        const defaultTitle = cleanWorkTitle(localizedWorkTitle(work) || work.primaryTitle);
        const defaultCover = work.coverUrl || '';
        const rawSort = body.sortTitle !== undefined ? String(body.sortTitle ?? '').trim() : (userState.sortTitle ?? '');
        const rawAlias = body.aliasTitle !== undefined ? String(body.aliasTitle ?? '').trim() : '';
        const rawCover =
          body.customCoverUrl !== undefined ? String(body.customCoverUrl ?? '').trim() : (userState.customCoverUrl ?? '');
        const rawBackdrop =
          body.customBackdropUrl !== undefined
            ? String(body.customBackdropUrl ?? '').trim()
            : (userState.customBackdropUrl ?? '');
        if (codePointLength(rawSort) > SORT_TITLE_MAX) {
          return { kind: 'error', status: 400, error: t('limits.sortTitleTooLong') };
        }
        if (rawAlias && codePointLength(rawAlias) > WORK_TITLE_MAX) {
          return { kind: 'error', status: 400, error: t('limits.workTitleTooLong') };
        }
        if (rawCover.length > URL_MAX || rawBackdrop.length > URL_MAX) {
          return { kind: 'error', status: 400, error: t('limits.urlTooLong') };
        }
        const rawNsfw = body.isNsfw;
        const nsfwProvided = input.isJson ? rawNsfw !== undefined : (body.isNsfwPresent === '1' || rawNsfw !== undefined);
        if (nsfwProvided) {
          const nextNsfw = input.isJson
            ? Boolean(rawNsfw)
            : rawNsfw === true || rawNsfw === 'true' || rawNsfw === 'on' || rawNsfw === '1';
          if (work.isNsfw && !nextNsfw && countWorkUsers(workId) >= 2) {
            return { kind: 'error', status: 403, error: t('workEdit.sharedNsfwUnflagBlocked') };
          }
          work.isNsfw = nextNsfw;
        }
        if (rawAlias) {
          const seed = Object.keys(work.titlesI18n ?? {}).length === 0 && work.primaryTitle
            ? [{ title: work.primaryTitle, namespace: work.sourceRefs[0]?.namespace }, { title: rawAlias }]
            : [{ title: rawAlias }];
          work.titlesI18n = mergeTitlesI18n(work.titlesI18n, seed);
        }
        const defaultBackdrop = work.backdropUrl || '';
        const isDataImageUri = (u: string | null | undefined) => /^data:image\//i.test((u || '').trim());
        Object.assign(userState, {
          sortTitle: rawSort && rawSort !== defaultTitle ? rawSort : undefined,
          customCoverUrl: rawCover
            ? rawCover !== defaultCover && !isDataImageUri(rawCover)
              ? rawCover
              : undefined
            : isDataImageUri(userState.customCoverUrl)
              ? userState.customCoverUrl
              : undefined,
          customBackdropUrl: rawBackdrop
            ? rawBackdrop !== defaultBackdrop && !isDataImageUri(rawBackdrop)
              ? rawBackdrop
              : undefined
            : isDataImageUri(userState.customBackdropUrl)
              ? userState.customBackdropUrl
              : undefined,
          ...(input.isJson && body.visibility !== undefined
            ? { visibility: body.visibility === 'private' || !store.canPublish(handle) ? 'private' : 'public' }
            : {}),
          allowComments,
          updatedAt: todayIso(),
        });
      }

      store.performDailyCheckin(handle, todayIso());
      store.save();
      return { kind: 'saved_state', state: userState };
    },

    async deleteWorkAlias(
      handle: string,
      workId: string,
      input: { locale: string; title: string },
    ): Promise<DeleteWorkAliasResult> {
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) {
        return { ok: false, status: 404, error: t('sources.workNotFound') };
      }
      if (countWorkUsers(workId) >= 2) {
        return { ok: false, status: 403, error: t('workEdit.sharedAliasDeleteBlocked') };
      }
      const work = works[workId];
      const { next, removed } = removeWorkTitleAlias(work.titlesI18n, input.locale, input.title);
      if (!removed) return { ok: false, status: 404, error: t('workEdit.aliasRemoveFailed') };
      work.titlesI18n = next;
      store.save();
      return { ok: true, titlesI18n: next, message: t('workEdit.aliasRemoved') };
    },

    async deleteWorkFromLibrary(handle: string, workId: string): Promise<void> {
      const study = store.studyFor(handle);
      study.states = study.states.filter(st => st.workId !== workId);
      for (const tp of study.topics) {
        tp.items = tp.items.filter(i => i.workId !== workId);
      }
      study.footprints = study.footprints.filter(fp => fp.workId !== workId);
      const work = works[workId];
      if (work) {
        work.impressions = work.impressions.filter(fp => fp.userHandle !== handle);
      }
      store.state.discoverImpressions = store.state.discoverImpressions.filter(
        fp => !(fp.userHandle === handle && fp.workId === workId),
      );
      store.save();
    },
  };
}
