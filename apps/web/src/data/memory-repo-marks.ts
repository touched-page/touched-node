import { normalizeRating } from '@touched/widgets';
import { t } from '../i18n.js';
import {
  codePointLength,
  REVIEW_NOTE_MAX_WEIGHT,
  STATUS_TEXT_MAX,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_TITLE_MAX,
  weightedTextLength,
} from '../utils/limits.js';
import { isQualifyingReviewState, stateToReview } from './review-mapper.js';
import { getMemoryDefaultWorkVisibility } from './memory-repo-mutes-feed.js';
import type { WebStoreInstance } from './memory-repository.js';
import type { WebMarkWorkInput, WebMarkWorkResult, WebRepository } from './repository.js';

type MarkMethods = Pick<WebRepository, 'markWorkFromWeb'>;

export function createMemoryMarkMethods(store: WebStoreInstance): MarkMethods {
  const works = store.state.works;
  const todayIso = () => new Date().toISOString().slice(0, 10);

  return {
    async markWorkFromWeb(handle: string, workId: string, input: WebMarkWorkInput): Promise<WebMarkWorkResult> {
      if (!Object.hasOwn(works, workId)) return { kind: 'not_found' };
      if (weightedTextLength(input.note) > REVIEW_NOTE_MAX_WEIGHT) {
        return { kind: 'error', status: 400, error: t('limits.reviewNoteTooLong') };
      }
      if (codePointLength(input.status.trim()) > STATUS_TEXT_MAX) {
        return { kind: 'error', status: 400, error: t('limits.statusTooLong') };
      }
      if (input.topicTitle && codePointLength(input.topicTitle.trim()) > TOPIC_TITLE_MAX) {
        return { kind: 'error', status: 400, error: t('library.invalidThemeListTitle') };
      }
      if (input.topicNote && codePointLength(input.topicNote.trim()) > TOPIC_CONTEXT_NOTE_MAX) {
        return { kind: 'error', status: 400, error: t('limits.topicNoteTooLong') };
      }
      const work = works[workId];
      const study = store.studyFor(handle);
      let userState = study.states.find(st => st.workId === workId);
      const tags = input.preserveTags ? (userState?.tags ?? []) : input.tags;
      const allTags = new Set([
        ...study.states.filter(st => st.workId !== workId).flatMap(st => st.tags || []),
        ...tags,
      ]);
      if (
        allTags.size > 50 ||
        (input.topicTitle && !study.topics.some(tp => tp.title === input.topicTitle) && study.topics.length >= 50)
      ) {
        return { kind: 'error', status: 400, error: t('organizationLimit') };
      }

      store.performDailyCheckin(handle, todayIso());
      const requestedVisibility =
        input.visibility ?? (userState ? userState.visibility : getMemoryDefaultWorkVisibility(store, handle));
      const effectiveVisibility =
        requestedVisibility === 'private' || !store.canPublish(handle) ? 'private' : 'public';
      const primarySourceRef = work.sourceRefs[0] ?? {
        id: 'sr-web',
        workId: work.id,
        namespace: 'web' as const,
        label: 'Web',
        externalId: work.id,
        canonicalUrl: `https://touched.page/works/${work.id}`,
        extractedTitle: work.primaryTitle,
      };

      if (!userState) {
        userState = {
          id: `st-${handle}-${workId}-${Date.now()}`,
          workId,
          workTitle: work.primaryTitle,
          category: work.category,
          subtype: work.subtype,
          status: input.status,
          summaryNote: input.note,
          workUrl: primarySourceRef.canonicalUrl,
          discussUrl: `/works/${workId}`,
          reconsumeCount: 0,
          updatedAt: todayIso(),
        };
        study.states.unshift(userState);
      }
      Object.assign(userState, {
        systemList: input.systemList === 'archive' ? 'archive' : input.rating ? String(input.rating) : 'ready',
        status: input.status,
        rating: input.rating,
        tags,
        statusText: input.status,
        allowComments: input.allowComments,
        summaryNote: input.note,
        partContext: input.status,
        updatedAt: todayIso(),
        visibility: effectiveVisibility,
      });

      if (input.topicTitle) {
        let topic = study.topics.find(tp => tp.title === input.topicTitle);
        if (!topic) {
          topic = { id: `topic-${Date.now()}`, title: input.topicTitle, description: '', items: [] };
          study.topics.push(topic);
        }
        const previous = topic.items.find(i => i.workId === workId);
        const topicScore =
          normalizeRating(input.topicScore as string | number | null | undefined) ?? previous?.topicScore ?? 0;
        const item = {
          workId,
          workTitle: work.primaryTitle,
          category: work.category,
          globalRating: input.rating || 0,
          topicScore,
          contextNote: input.topicNote,
        };
        if (previous) Object.assign(previous, item);
        else topic.items.push(item);
      }

      store.save();
      const review = isQualifyingReviewState(userState) ? stateToReview(userState, study, work) : null;
      return { kind: 'ok', state: userState, footprint: review };
    },
  };
}
