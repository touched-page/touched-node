import type { DemoUserStudy, DemoWork } from './data.js';

/** A current state supersedes all historical/seed ratings from the same author. */
export function publicWorkRatingSummary(work: DemoWork, studies: Record<string, DemoUserStudy>) {
  const currentAuthors = new Set<string>();
  const ratings = new Map<string, number>();
  const isRating = (rating: number | undefined): rating is number => Number.isInteger(rating) && rating! >= 1 && rating! <= 5;
  for (const study of Object.values(studies)) {
    const state = study.states.find(state => state.workId === work.id);
    if (!state) continue;
    currentAuthors.add(study.handle);
    if (state.systemList !== 'ready' && state.visibility !== 'private' && isRating(state.rating)) ratings.set(study.handle, state.rating);
  }
  for (const impression of work.impressions) {
    if (!currentAuthors.has(impression.userHandle) && !ratings.has(impression.userHandle) && impression.visibility === 'public' && isRating(impression.ratingAtLog)) {
      ratings.set(impression.userHandle, impression.ratingAtLog);
    }
  }
  const ratingCount = ratings.size;
  const averageRating = ratingCount ? [...ratings.values()].reduce((sum, rating) => sum + rating, 0) / ratingCount : null;
  return { ratingCount, averageRating, ratingAverage: averageRating === null ? '' : averageRating.toFixed(1) };
}
