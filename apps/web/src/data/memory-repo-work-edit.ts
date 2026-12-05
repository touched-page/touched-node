import { normalizeRating } from '@touched/widgets';
import { cleanWorkTitle, localizedWorkTitle, t } from '../i18n.js';
import {
  codePointLength,
  REVIEW_NOTE_MAX_WEIGHT,
  SORT_TITLE_MAX,
  STATUS_TEXT_MAX,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_TITLE_MAX,
  truncateCodePoints,
  URL_MAX,
  weightedTextLength,
} from '../utils/limits.js';
import { addWorkTitleAlias, removeWorkTitleAlias, stripOuterBookQuotes, titlesI18nEqual } from '../utils/work-titles.js';
import {
  parseCustomCategory,
  parseCustomNsfwMode,
  parseSubmittedCustomCreator,
  parseSubmittedCustomReleaseYear,
  parseSubmittedCustomSubtype,
} from '../utils/personal-overlay.js';
import { isVerifiedSourceRef } from '../utils/verified-sources.js';
import type { DemoUserState } from './types.js';
import { collectAvatars, type WebStoreInstance } from './memory-repository.js';
import { getMemoryDefaultWorkVisibility } from './memory-repo-mutes-feed.js';
import { hasMemoryMergeAnchor } from './memory-repo-work-merge.js';
import type {
  AddWorkAliasResult,
  DeleteWorkAliasResult,
  WebRepository,
  WorkEditMutationInput,
  WorkEditMutationResult,
  WorkEditPageData,
} from './repository.js';

type WorkEditMethods = Pick<
  WebRepository,
  'getWorkEditPageData' | 'saveWorkEdit' | 'addWorkAlias' | 'deleteWorkAlias' | 'deleteWorkFromLibrary'
>;

function aliasErrorMessage(reason: 'empty' | 'too_long' | 'placeholder' | 'cap_exceeded'): string {
  if (reason === 'too_long') return t('limits.workTitleTooLong');
  if (reason === 'cap_exceeded') return t('workEdit.aliasCapReached');
  if (reason === 'placeholder') return t('workEdit.aliasInvalid');
  return t('workEdit.aliasEmpty');
}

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
    async getWorkEditPageData(handle: string, workId: string, options): Promise<WorkEditPageData | null> {
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) return null;
      const study = studies[handle];
      const isSharedWork = countWorkUsers(workId) >= 2;
      return {
        handle,
        study,
        work: works[workId],
        tierLabels: study.tierLabels,
        avatars: collectAvatars(studies),
        mergeLibraryWorks: options?.media && study.states.some(st => st.workId === workId)
          ? [...new Set(study.states.map(st => st.workId))]
            .filter(id => id !== workId && Object.hasOwn(works, id))
            .map(id => works[id])
          : undefined,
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
        const reviewChanged =
          sysList !== (userState.systemList ?? (userState.rating ? String(userState.rating) : 'ready')) ||
          (parsedRating ?? undefined) !== (userState.rating ?? undefined) ||
          summaryNote !== (userState.summaryNote ?? '') ||
          statusText !== (userState.statusText ?? userState.status ?? '') ||
          (userState.visibility === 'private' && visibility === 'public');
        Object.assign(userState, {
          systemList: sysList,
          rating: parsedRating,
          status: statusText,
          statusText,
          partContext: statusText,
          summaryNote,
          visibility,
          ...(reviewChanged ? { updatedAt: todayIso() } : {}),
        });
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
          : (userState.tags || []);
        if (tagsProvided) {
          const allTags = new Set([
            ...study.states.filter(st => st.workId !== workId).flatMap(st => st.tags || []),
            ...tags,
          ]);
          if (tags.length > 50 || allTags.size > 50) {
            return { kind: 'error', status: 400, error: t('organizationLimit') };
          }
        }
        const topicTitle = String(body.topicTitle ?? '').trim();
        if (topicTitle && codePointLength(topicTitle) > TOPIC_TITLE_MAX) {
          return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
        }
        if (body.topicNote !== undefined && codePointLength(String(body.topicNote).trim()) > TOPIC_CONTEXT_NOTE_MAX) {
          return { kind: 'error', status: 400, error: t('limits.topicNoteTooLong') };
        }
        if (topicTitle && !study.topics.some(tp => tp.title === topicTitle) && study.topics.length >= 50) {
          return { kind: 'error', status: 400, error: t('organizationLimit') };
        }
        const curRating = userState.rating;
        if (tagsProvided) {
          userState.tags = tags.slice(0, 50);
        }

        if (topicsProvided) {
          const rawTopicIds = body.topicIds;
          const submittedKeys = [
            ...new Set(
              (Array.isArray(rawTopicIds) ? rawTopicIds.map(String) : rawTopicIds ? [String(rawTopicIds)] : [])
                .map(s => s.trim())
                .filter(Boolean),
            ),
          ];
          const attachedTopicIds = new Set<string>();

          for (const key of submittedKeys) {
            const isPrefixedNew = key.startsWith('new:') || key.startsWith('tag:');
            const titleCandidate = (isPrefixedNew ? key.slice(4) : key).trim();
            let tp = isPrefixedNew
              ? study.topics.find(item => item.title === titleCandidate)
              : study.topics.find(item => item.id === key || item.title === key);
            if (!tp && titleCandidate) {
              if (codePointLength(titleCandidate) > TOPIC_TITLE_MAX) {
                return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
              }
              if (study.topics.length >= 50) {
                return { kind: 'error', status: 400, error: t('organizationLimit') };
              }
              tp = {
                id: `topic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                title: titleCandidate,
                description: titleCandidate,
                items: [],
              };
              study.topics.push(tp);
            }
            if (tp) {
              attachedTopicIds.add(tp.id);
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
        }

        if (topicTitle) {
          let tp = study.topics.find(item => item.title === topicTitle);
          if (!tp) {
            if (study.topics.length >= 50) return { kind: 'error', status: 400, error: t('organizationLimit') };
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
        const hasTitleInput = body.customTitle !== undefined || body.sortTitle !== undefined;
        const rawCustomTitle = hasTitleInput
          ? stripOuterBookQuotes(String(body.customTitle ?? body.sortTitle ?? ''))
          : (userState.customTitle ?? userState.sortTitle ?? '');
        const nextCustomCategory =
          body.customCategory !== undefined
            ? (parseCustomCategory(body.customCategory) ?? undefined)
            : userState.customCategory;
        const subtypeRes = parseSubmittedCustomSubtype(body, t('limits.customSubtypeTooLong'));
        if (!subtypeRes.ok) return { kind: 'error', status: 400, error: subtypeRes.error };
        const nextCustomSubtype = subtypeRes.provided ? (subtypeRes.value ?? undefined) : userState.customSubtype;
        const creatorRes = parseSubmittedCustomCreator(body, t('limits.customCreatorTooLong'));
        if (!creatorRes.ok) return { kind: 'error', status: 400, error: creatorRes.error };
        const nextCustomCreator = creatorRes.provided ? (creatorRes.value ?? undefined) : userState.customCreator;
        const yearRes = parseSubmittedCustomReleaseYear(body, t('limits.customReleaseYearInvalid'));
        if (!yearRes.ok) return { kind: 'error', status: 400, error: yearRes.error };
        const nextCustomReleaseYear = yearRes.provided ? yearRes.value : (userState.customReleaseYear ?? null);
        const nextCustomNsfw =
          body.customNsfw !== undefined
            ? parseCustomNsfwMode(body.customNsfw)
            : userState.customNsfw;
        const rawAlias = body.aliasTitle !== undefined ? String(body.aliasTitle ?? '').trim() : '';
        const rawAliasLocale = String(body.aliasLocale ?? 'auto').trim();
        const rawCover =
          body.customCoverUrl !== undefined ? String(body.customCoverUrl ?? '').trim() : (userState.customCoverUrl ?? '');
        const rawBackdrop =
          body.customBackdropUrl !== undefined
            ? String(body.customBackdropUrl ?? '').trim()
            : (userState.customBackdropUrl ?? '');
        if (codePointLength(rawCustomTitle) > SORT_TITLE_MAX) {
          return { kind: 'error', status: 400, error: t('limits.sortTitleTooLong') };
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
          const aliasRes = addWorkTitleAlias(work.titlesI18n, {
            title: rawAlias,
            locale: rawAliasLocale,
            primaryTitle: work.primaryTitle,
            sourceNamespace: work.sourceRefs[0]?.namespace,
          });
          if (!aliasRes.ok) {
            return { kind: 'error', status: 400, error: aliasErrorMessage(aliasRes.reason) };
          }
          work.titlesI18n = aliasRes.next;
        }
        const defaultBackdrop = work.backdropUrl || '';
        const isDataImageUri = (u: string | null | undefined) => /^data:image\//i.test((u || '').trim());
        const resolvedCustomTitle = rawCustomTitle && rawCustomTitle !== defaultTitle ? rawCustomTitle : undefined;
        const nextVis =
          input.isJson && body.visibility !== undefined
            ? (body.visibility === 'private' || !store.canPublish(handle) ? 'private' : 'public')
            : undefined;
        const flippedToPublic = userState.visibility === 'private' && nextVis === 'public';
        Object.assign(userState, {
          customTitle: resolvedCustomTitle,
          sortTitle: resolvedCustomTitle,
          customCategory: nextCustomCategory,
          customSubtype: nextCustomSubtype,
          customCreator: nextCustomCreator,
          customReleaseYear: nextCustomReleaseYear,
          customNsfw: nextCustomNsfw ?? null,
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
          ...(nextVis ? { visibility: nextVis } : {}),
          allowComments,
          ...(flippedToPublic ? { updatedAt: todayIso() } : {}),
        });
      }

      store.performDailyCheckin(handle, todayIso());
      store.save();
      return { kind: 'saved_state', state: userState };
    },

    async addWorkAlias(
      handle: string,
      workId: string,
      input: { title: string; locale?: string },
    ): Promise<AddWorkAliasResult> {
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) {
        return { ok: false, status: 404, error: t('sources.workNotFound') };
      }
      const study = studies[handle];
      if (!study.states.some(st => st.workId === workId)) {
        return { ok: false, status: 403, error: t('ownStudyOnly') };
      }
      const work = works[workId];
      const added = addWorkTitleAlias(work.titlesI18n, {
        title: input.title,
        locale: input.locale,
        primaryTitle: work.primaryTitle,
        sourceNamespace: work.sourceRefs[0]?.namespace,
      });
      if (!added.ok) return { ok: false, status: 400, error: aliasErrorMessage(added.reason) };
      if (!titlesI18nEqual(work.titlesI18n, added.next)) {
        work.titlesI18n = added.next;
        store.save();
      }
      return {
        ok: true,
        locale: added.locale,
        badge: added.badge,
        title: added.title,
        duplicate: added.duplicate,
        titlesI18n: added.next,
        message: added.duplicate ? t('workEdit.aliasDuplicate') : t('workEdit.aliasAdded'),
      };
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
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) return;
      const study = studies[handle];
      const removedState = study.states.some(st => st.workId === workId);
      study.states = study.states.filter(st => st.workId !== workId);
      for (const tp of study.topics) {
        tp.items = tp.items.filter(i => i.workId !== workId);
      }
      study.footprints = study.footprints.filter(fp => fp.workId !== workId);
      const work = works[workId];
      work.impressions = work.impressions.filter(fp => fp.userHandle !== handle);
      store.state.discoverImpressions = store.state.discoverImpressions.filter(
        fp => !(fp.userHandle === handle && fp.workId === workId),
      );
      if (removedState && !work.sourceRefs.some(isVerifiedSourceRef) &&
          !work.articles.length && !countWorkUsers(workId) &&
          !hasMemoryMergeAnchor(store, workId) &&
          // Synthetic manual source keys include this ID; don't orphan a portable mute.
          !Object.values(store.state.mutesByHandle ?? {}).some(list => list.some(mute => mute.targetWorkId === workId))) {
        delete works[workId];
      }
      store.save();
    },
  };
}
