import { isDeepStrictEqual } from 'node:util';
import { getSystemList, type DemoArticle, type DemoFootprint, type DemoUserState, type DemoUserStudy, type DemoWork } from './types.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { collectTitleEntriesFromSource, mergeTitlesI18n } from '../utils/work-titles.js';
import type { WebStoreInstance } from './memory-repository.js';
import type { WorkMergeReviewChoice } from './work-merge.js';

type Change = { matches: () => boolean; undo: () => void; apply: () => void };

export class MemoryMergePlan {
  private changes: Change[] = [];

  set<T extends object, K extends keyof T>(object: T, key: K, value: T[K] | undefined) {
    const before = structuredClone(object[key]);
    if (isDeepStrictEqual(before, value)) return;
    const after = structuredClone(value);
    const write = (next: T[K] | undefined) => {
      if (next === undefined) delete object[key];
      else object[key] = structuredClone(next);
    };
    this.changes.push({
      matches: () => isDeepStrictEqual(object[key], after),
      undo: () => write(before),
      apply: () => write(after),
    });
  }

  apply() { this.changes.forEach(change => change.apply()); }
  matches() { return this.changes.every(change => change.matches()); }
  undo() { this.changes.slice().reverse().forEach(change => change.undo()); }
}

export const referencesWork = (article: DemoArticle, id: string) => article.workId === id || article.workIds?.includes(id);
export const hasWorkReference = (study: DemoUserStudy, id: string) =>
  study.states.some(st => st.workId === id) || study.topics.some(tp => tp.items.some(i => i.workId === id)) ||
  study.articles.some(a => referencesWork(a, id)) || study.footprints.some(fp => fp.workId === id);
export const reviewHidden = (state?: DemoUserState) => state?.visibility === 'private' || (state && getSystemList(state) === 'archive');

export function reviewConflicts(a?: DemoUserState, b?: DemoUserState) {
  const p = a?.summaryNote?.trim();
  const s = b?.summaryNote?.trim();
  return Boolean(p && s && p !== s);
}

export function selectedNote(primary: DemoUserState, secondary?: DemoUserState, choice?: WorkMergeReviewChoice) {
  const p = primary.summaryNote || '';
  const s = secondary?.summaryNote || '';
  if (!p.trim()) return s;
  if (!s.trim() || p.trim() === s.trim()) return p;
  if (choice === 'concat') return `${p}\n\n${s}`;
  return choice === 'secondary' ? s : p;
}

export function moveMemoryFootprint(fp: DemoFootprint, work: DemoWork) {
  const ref = work.sourceRefs.find(r => r.id === fp.sourceRef.id)
    ?? work.sourceRefs.find(r => r.namespace === fp.sourceRef.namespace && r.externalId === fp.sourceRef.externalId);
  return { ...fp, workId: work.id, workTitle: work.primaryTitle, category: work.category, sourceRef: ref ?? { ...fp.sourceRef, workId: work.id } };
}

function distinct<T>(rows: T[], key: (row: T) => string): T[] {
  const seen = new Set<string>();
  return rows.filter(row => !seen.has(key(row)) && seen.add(key(row)));
}

export function planMemoryMerge(
  store: WebStoreInstance, handle: string, primary: DemoWork, secondary: DemoWork, global: boolean, note: string,
) {
  const plan = new MemoryMergePlan();
  const pair = new Set([primary.id, secondary.id]);
  const owners = global ? Object.values(store.state.studiesByHandle) : [store.studyFor(handle)];
  const movedArticle = (art: DemoArticle) => {
    if ((!global && art.userHandle !== handle) || !referencesWork(art, secondary.id)) return art;
    const workId = art.workId === secondary.id ? primary.id : art.workId;
    const workIds = [...new Set((art.workIds ?? [art.workId]).filter(Boolean).map(id => id === secondary.id ? primary.id : id))];
    return { ...art, workId, workIds, workTitle: workId === primary.id ? primary.primaryTitle : art.workTitle };
  };
  const canon: DemoWork = global ? {
    ...primary,
    sourceRefs: distinct([...primary.sourceRefs, ...secondary.sourceRefs], sr => `${sr.namespace.toLowerCase()}:${sr.externalId}`)
      .map(sr => ({ ...sr, workId: primary.id })),
    titlesI18n: mergeTitlesI18n(primary.titlesI18n, [
      ...collectTitleEntriesFromSource({ title: secondary.primaryTitle, localizedTitles: secondary.titlesI18n, namespace: secondary.sourceRefs[0]?.namespace }),
      ...[...primary.sourceRefs, ...secondary.sourceRefs].flatMap(sr => collectTitleEntriesFromSource({
        title: sr.extractedTitle, namespace: sr.namespace, externalId: sr.externalId,
      })),
    ]),
    isNsfw: isWorkNsfw(primary) || isWorkNsfw(secondary),
    topicTags: [...new Set([...primary.topicTags, ...secondary.topicTags])],
  } : { ...primary };

  const passive = new Set<string>();
  for (const study of owners) {
    const p = study.states.find(st => st.workId === primary.id);
    const s = study.states.find(st => st.workId === secondary.id);
    if (!s && !p && !hasWorkReference(study, secondary.id)) continue;
    if (study.handle !== handle && p && s) passive.add(study.handle);
    const base = p ?? s;
    if (base && s) {
      const summaryNote = study.handle === handle ? note : selectedNote(base, s);
      const hiddenContext = reviewHidden(s) && study.topics.some(tp =>
        tp.visibility !== 'private' && tp.items.some(i => i.workId === secondary.id) && !tp.items.some(i => i.workId === primary.id));
      const addedHiddenNote = reviewHidden(s) && s.summaryNote?.trim() && summaryNote !== p?.summaryNote;
      const addedHiddenTag = reviewHidden(s) && s.tags?.some(tag => !(p?.tags ?? []).includes(tag));
      const next: DemoUserState = {
        ...base, workId: canon.id, workTitle: canon.primaryTitle,
        category: canon.category, subtype: canon.subtype, discussUrl: `/works/${canon.id}`,
        workUrl: !global && !p ? canon.sourceRefs[0]?.canonicalUrl || `/works/${canon.id}` : base.workUrl,
        summaryNote, tags: [...new Set([...(p?.tags ?? []), ...(s.tags ?? [])])],
        visibility: addedHiddenNote || addedHiddenTag || hiddenContext ? 'private' : base.visibility,
        updatedAt: new Date().toISOString(),
      };
      plan.set(study, 'states', study.states.flatMap(st => st === base ? [next] : pair.has(st.workId) ? [] : [st]));
    }
    plan.set(study, 'topics', study.topics.map(tp => {
      if (!tp.items.some(i => i.workId === secondary.id)) return tp;
      const hasPrimary = tp.items.some(i => i.workId === primary.id);
      return { ...tp, items: tp.items.flatMap(i => {
        if (i.workId !== secondary.id) return [i];
        return hasPrimary ? [] : [{ ...i, workId: canon.id, workTitle: canon.primaryTitle, category: canon.category, globalRating: base?.rating ?? 0,
          ...(global ? {} : { sourceRefId: undefined }) }];
      }) };
    }));
    plan.set(study, 'articles', study.articles.map(movedArticle));
    if (global) plan.set(study, 'footprints', study.footprints.map(fp =>
      fp.workId === secondary.id ? moveMemoryFootprint(fp, canon) : fp));
  }

  const { works } = store.state;
  const secondaryArticles = [
    ...secondary.articles,
    ...owners.flatMap(study => study.articles.filter(a => referencesWork(a, secondary.id))),
  ];
  const migratingArticles = secondaryArticles.filter(a => global || a.userHandle === handle);
  canon.articles = distinct([...primary.articles, ...migratingArticles].map(movedArticle), art => art.id);
  if (global) {
    canon.impressions = distinct([
      ...primary.impressions, ...secondary.impressions.map(fp => moveMemoryFootprint(fp, canon)),
    ], fp => fp.id);
    plan.set(store.state, 'discoverImpressions', store.state.discoverImpressions.map(fp =>
      fp.workId === secondary.id ? moveMemoryFootprint(fp, canon) : fp));
    plan.set(works, secondary.id, undefined);
  } else {
    plan.set(works, secondary.id, { ...secondary, articles: secondary.articles.filter(a => a.userHandle !== handle) });
  }
  plan.set(works, canon.id, canon);
  for (const w of Object.values(works)) {
    if (pair.has(w.id) || !w.articles.some(a => referencesWork(a, secondary.id))) continue;
    plan.set(works, w.id, { ...w, articles: w.articles.map(movedArticle) });
  }
  return { plan, passive, owners };
}
