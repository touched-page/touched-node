import { getSystemList, type DemoFootprint, type DemoUserState, type DemoUserStudy, type DemoWork } from './types.js';

export function isQualifyingReviewState(
  st: Pick<DemoUserState, 'systemList' | 'rating' | 'summaryNote'>,
): boolean {
  const sys = getSystemList(st as DemoUserState);
  if (sys === 'ready' || sys === 'archive') return false;
  return typeof st.rating === 'number' && st.rating >= 1 && st.rating <= 5;
}

export function resolveStateLanguage(
  st: DemoUserState,
  study: Pick<DemoUserStudy, 'preferredLanguages'>,
): 'zh' | 'ja' | 'ko' | 'en' {
  const raw = st.language || study.preferredLanguages?.[0] || 'zh';
  return raw === 'ja' || raw === 'ko' || raw === 'en' ? raw : 'zh';
}

export function resolveStateRating(st: DemoUserState): number | undefined {
  if (typeof st.rating === 'number' && st.rating >= 1 && st.rating <= 5) return st.rating;
  const sys = getSystemList(st);
  return /^[1-5]$/.test(sys) ? Number(sys) : undefined;
}

export function stateToReview(
  st: DemoUserState,
  study: Pick<DemoUserStudy, 'handle' | 'displayName' | 'preferredLanguages'>,
  work?: DemoWork,
): DemoFootprint {
  const sourceRef = work?.sourceRefs[0] ?? {
    id: `sr-${st.workId}`,
    workId: st.workId,
    namespace: 'web' as const,
    label: 'Web',
    externalId: st.workId,
    canonicalUrl: st.workUrl || `https://touched.page/works/${st.workId}`,
    extractedTitle: work?.primaryTitle || st.workTitle,
  };
  const statusText = st.statusText ?? st.partContext ?? '';
  return {
    id: st.id || `st-${study.handle}-${st.workId}`,
    workId: st.workId,
    workTitle: work?.primaryTitle || st.workTitle,
    category: work?.category || st.category,
    userHandle: study.handle,
    userName: study.displayName,
    sourceRef,
    statusAtLog: statusText || st.status || '',
    ratingAtLog: resolveStateRating(st),
    content: (st.summaryNote || '').trim(),
    partProgressText: statusText,
    language: resolveStateLanguage(st, study),
    visibility: st.visibility === 'private' ? 'private' : 'public',
    allowComments: st.allowComments !== false,
    createdAt: st.updatedAt || '',
    comments: st.comments ?? [],
  };
}
