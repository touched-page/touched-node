import { normalizeRating } from '@touched/widgets';
import { t } from '../i18n.js';
import { codePointLength, TOPIC_CONTEXT_NOTE_MAX, TOPIC_TITLE_MAX } from '../utils/limits.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { getSystemList, type DemoUserState, type DemoUserStudy, type DemoWork } from './types.js';
import { collectAvatars } from './memory-repository.js';
import type { CatalogOverlayEntry, CreateWorkTopicEntryInput, PovPageData, PovRankedItem } from './repository.js';

export function attachMemoryCreateWorkTopics(
  study: DemoUserStudy,
  work: DemoWork,
  rating: number | undefined,
  topicEntries?: CreateWorkTopicEntryInput[],
  topicIds?: string[],
): { ok: true } | { ok: false; error: string } {
  const entries: CreateWorkTopicEntryInput[] =
    topicEntries && topicEntries.length > 0
      ? topicEntries
      : (topicIds ?? []).map((key) => ({ key }));
  if (entries.length === 0) return { ok: true };

  for (const entry of entries.slice(0, 50)) {
    const key = (entry.key || '').trim();
    if (!key) continue;
    const isPrefixedNew = key.startsWith('new:') || key.startsWith('tag:');
    const titleCandidate = (isPrefixedNew ? key.slice(4) : key).trim();
    let tp = isPrefixedNew
      ? study.topics.find((item) => item.title === titleCandidate)
      : study.topics.find((item) => item.id === key || item.title === key);
    if (!tp && titleCandidate) {
      if (codePointLength(titleCandidate) > TOPIC_TITLE_MAX) {
        return { ok: false, error: t('library.invalidThemeListTitle') };
      }
      if (study.topics.length >= 50) {
        return { ok: false, error: t('organizationLimit') };
      }
      tp = {
        id: `topic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        title: titleCandidate,
        description: titleCandidate,
        items: [],
      };
      study.topics.push(tp);
    }
    if (!tp) continue;
    const note = (entry.note || '').trim();
    if (codePointLength(note) > TOPIC_CONTEXT_NOTE_MAX) {
      return { ok: false, error: t('limits.topicNoteTooLong') };
    }
    const score = normalizeRating(entry.score) ?? 0;
    const existing = tp.items.find((i) => i.workId === work.id);
    const item = {
      workId: work.id,
      workTitle: work.primaryTitle,
      category: work.category,
      globalRating: rating || 0,
      topicScore: score,
      contextNote: note,
    };
    if (existing) Object.assign(existing, item);
    else tp.items.push(item);
  }
  return { ok: true };
}

export function lookupMemoryCatalogOverlay(
  works: Record<string, DemoWork>,
  studies: Record<string, DemoUserStudy>,
  handle: string,
  keys: string[],
): Record<string, CatalogOverlayEntry> {
  const overlay: Record<string, CatalogOverlayEntry> = {};
  if (!keys.length) return overlay;
  const wanted = new Set(
    keys
      .map(k => {
        const trimmed = String(k || '').trim();
        const idx = trimmed.indexOf(':');
        return idx > 0 && idx < trimmed.length - 1
          ? `${trimmed.slice(0, idx).trim().toLowerCase()}:${trimmed.slice(idx + 1).trim()}`
          : '';
      })
      .filter(Boolean)
      .slice(0, 60),
  );
  if (wanted.size === 0) return overlay;
  const viewerStudy = handle && Object.hasOwn(studies, handle) ? studies[handle] : null;
  const activeIds = new Set(
    (viewerStudy?.states ?? []).filter(st => getSystemList(st) !== 'archive').map(st => st.workId),
  );
  for (const work of Object.values(works)) {
    for (const sr of work.sourceRefs ?? []) {
      const key = `${String(sr.namespace || '').trim().toLowerCase()}:${String(sr.externalId || '').trim()}`;
      if (wanted.has(key) && !overlay[key]) {
        overlay[key] = {
          existingWorkId: work.id,
          existingPublicId: work.id,
          inLibrary: activeIds.has(work.id),
          isNsfw: isWorkNsfw(work),
        };
      }
    }
  }
  return overlay;
}

export function buildMemoryPovPageData(
  works: Record<string, DemoWork>,
  studies: Record<string, DemoUserStudy>,
  rawTag: string,
): PovPageData {
  const tag = decodeURIComponent(rawTag || '').trim();
  const rankedByWork = new Map<string, PovRankedItem>();
  const taggedStatesByWork = new Map<string, DemoUserState>();
  const hasPublicState = new Set<string>();
  const hasPrivateState = new Set<string>();
  let description = '';

  for (const study of Object.values(studies)) {
    const hiddenIds = new Set(
      study.states.filter(st => st.visibility === 'private' || getSystemList(st) === 'archive').map(st => st.workId),
    );
    for (const st of study.states) {
      if (st.visibility === 'private') hasPrivateState.add(st.workId);
      else if (getSystemList(st) !== 'archive') hasPublicState.add(st.workId);
    }
    for (const topic of study.topics) {
      if (topic.title !== tag) continue;
      if (!description && topic.description) description = topic.description;
      for (const item of topic.items) {
        if (hiddenIds.has(item.workId)) continue;
        const prev = rankedByWork.get(item.workId);
        if (
          !prev ||
          (item.topicScore ?? 0) > prev.topicScore ||
          ((item.topicScore ?? 0) === prev.topicScore && Boolean(item.contextNote) && !prev.contextNote)
        ) {
          rankedByWork.set(item.workId, {
            workId: item.workId,
            workTitle: item.workTitle,
            topicScore: item.topicScore,
            globalRating: item.globalRating,
            contextNote: item.contextNote,
          });
        }
      }
    }
    for (const st of study.states) {
      if (hiddenIds.has(st.workId)) continue;
      if (!st.tags?.includes(tag)) continue;
      const prev = taggedStatesByWork.get(st.workId);
      if (!prev || (st.rating ?? 0) > (prev.rating ?? 0)) {
        taggedStatesByWork.set(st.workId, st);
      }
    }
  }

  const rankedItems = [...rankedByWork.values()].sort(
    (a, b) => (b.topicScore || 0) - (a.topicScore || 0) || (b.globalRating || 0) - (a.globalRating || 0),
  );

  const matchedWorkIds = new Set<string>();
  for (const w of Object.values(works)) {
    if (w.topicTags.includes(tag) && !(hasPrivateState.has(w.id) && !hasPublicState.has(w.id))) {
      matchedWorkIds.add(w.id);
    }
  }
  for (const workId of taggedStatesByWork.keys()) matchedWorkIds.add(workId);
  for (const item of rankedItems) matchedWorkIds.add(item.workId);

  const posterStates: DemoUserState[] = [];
  for (const workId of matchedWorkIds) {
    const existingState = taggedStatesByWork.get(workId);
    if (existingState) {
      posterStates.push(existingState);
      continue;
    }
    const w = works[workId];
    if (!w) continue;
    const avgNum = Number(w.ratingAverage);
    posterStates.push({
      id: `pov-${w.id}`,
      workId: w.id,
      workTitle: w.primaryTitle,
      category: w.category,
      subtype: w.subtype,
      status: '',
      rating: avgNum >= 1 && avgNum <= 5 ? Math.round(avgNum) : undefined,
      summaryNote: w.creatorText,
      partContext: w.releaseYear ? `${w.releaseYear}` : '',
      workUrl: `/works/${w.id}`,
      discussUrl: `/works/${w.id}`,
      reconsumeCount: 0,
      updatedAt: '',
    });
  }

  return {
    tag,
    description,
    rankedItems,
    posterStates,
    worksMap: { ...works },
    avatars: collectAvatars(studies),
  };
}
