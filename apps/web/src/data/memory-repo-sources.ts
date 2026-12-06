import { randomUUID } from 'node:crypto';
import { extractFromHtmlAndUrl, parseSourceShorthand } from '../site-rules/index.js';
import { checkWorkEquivalenceCompatibility } from '@touched/shared';
import { t } from '../i18n.js';
import { getWorkEquivalenceErrorMessage } from '../utils/work-equivalence-i18n.js';
import { isAdultNamespace, isWorkNsfw } from '../utils/nsfw.js';
import { resolveSourceBadge } from '../utils/verified-sources.js';
import { collectTitleEntriesFromSource, mergeTitlesI18n, type WorkTitleEntryInput } from '../utils/work-titles.js';
import type { DemoSourceRef, DemoWork } from './types.js';
import { httpUrl, type WebStoreInstance } from './memory-repository.js';
import { isMemorySplitPairBlocked } from './memory-repo-work-merge.js';
import type {
  LinkWorkSourceInput,
  LinkWorkSourceResult,
  UnlinkWorkSourceResult,
  WebRepository,
} from './repository.js';

type WorkSourcesMethods = Pick<WebRepository, 'linkWorkSource' | 'unlinkWorkSource'>;

interface ResolvedSourceIdentity {
  namespace: string;
  externalId: string;
  canonicalUrl: string;
  extractedTitle?: string;
  originalTitle?: string;
  localizedTitles?: Record<string, string[]>;
  category?: DemoWork['category'];
  subtype?: string;
  isNsfw?: boolean;
}

async function resolveSourceIdentity(
  input: LinkWorkSourceInput,
  fallbackWorkId: string,
): Promise<{ ok: true; data: ResolvedSourceIdentity } | { ok: false; error: string }> {
  const explicitNs = (input.namespace ?? '').trim().toLowerCase();
  const explicitExtId = (input.externalId ?? '').trim();
  const explicitUrl = (input.canonicalUrl ?? '').trim();
  const explicitTitle = (input.title ?? '').trim();

  if (explicitNs && explicitExtId) {
    if (!/^[a-z][a-z0-9._-]{0,59}$/.test(explicitNs) || explicitExtId.length > 200) {
      return { ok: false, error: t('sources.invalidInput') };
    }
    const safeCanonical =
      (explicitUrl ? httpUrl(explicitUrl) : undefined) ||
      (input.url ? httpUrl(input.url) : undefined) ||
      parseSourceShorthand(`${explicitNs}:${explicitExtId}`)?.canonicalUrl ||
      `https://touched.page/works/${encodeURIComponent(fallbackWorkId)}`;
    if (explicitUrl && !httpUrl(explicitUrl)) {
      return { ok: false, error: t('sources.invalidInput') };
    }
    return {
      ok: true,
      data: {
        namespace: explicitNs,
        externalId: explicitExtId,
        canonicalUrl: safeCanonical,
        extractedTitle: explicitTitle || undefined,
        originalTitle: input.originalTitle?.trim() || undefined,
        localizedTitles: input.localizedTitles,
        category: input.category,
        subtype: input.subtype?.trim() || undefined,
      },
    };
  }

  const rawCandidate = (input.url ?? input.sourceInput ?? '').trim();
  if (!rawCandidate) {
    return { ok: false, error: t('sources.emptyInput') };
  }

  if (/^https?:\/\//i.test(rawCandidate)) {
    const safeUrl = httpUrl(rawCandidate);
    if (!safeUrl) {
      return { ok: false, error: t('sources.invalidInput') };
    }
    try {
      const extracted = await extractFromHtmlAndUrl({ url: safeUrl, html: '' });
      const ns = extracted.namespace.trim().toLowerCase();
      const extId = extracted.externalId.trim();
      if (!ns || !extId) {
        return { ok: false, error: t('sources.invalidInput') };
      }
      const isAmbiguousBareSubject = ns === 'bangumi' && !extId.toLowerCase().startsWith('ep');
      return {
        ok: true,
        data: {
          namespace: ns,
          externalId: extId,
          canonicalUrl: (explicitUrl ? httpUrl(explicitUrl) : undefined) || extracted.canonicalUrl || safeUrl,
          extractedTitle: explicitTitle || extracted.extractedTitle || undefined,
          originalTitle: input.originalTitle?.trim() || extracted.originalTitle || undefined,
          localizedTitles: input.localizedTitles ?? extracted.localizedTitles,
          category: input.category ?? (isAmbiguousBareSubject ? undefined : extracted.extractedCategory),
          subtype: input.subtype?.trim() || extracted.extractedSubtype || undefined,
          isNsfw: extracted.isNsfw,
        },
      };
    } catch (error) {
      console.warn('[touched.page] Failed to parse source URL:', error);
      return { ok: false, error: t('sources.invalidInput') };
    }
  }

  const shorthand = parseSourceShorthand(rawCandidate);
  if (!shorthand) {
    return { ok: false, error: t('sources.invalidInput') };
  }
  const shorthandNs = shorthand.namespace.toLowerCase();
  const isAmbiguousBgmShorthand = shorthandNs === 'bangumi' && !shorthand.externalId.toLowerCase().startsWith('ep');
  return {
    ok: true,
    data: {
      namespace: shorthandNs,
      externalId: shorthand.externalId,
      canonicalUrl: (explicitUrl ? httpUrl(explicitUrl) : undefined) || shorthand.canonicalUrl,
      extractedTitle: explicitTitle || undefined,
      originalTitle: input.originalTitle?.trim() || undefined,
      localizedTitles: input.localizedTitles,
      category: input.category ?? (isAmbiguousBgmShorthand ? undefined : shorthand.category),
      subtype: input.subtype?.trim() || shorthand.subtype || undefined,
    },
  };
}

function mergeMemoryWorkIntoTarget(
  store: WebStoreInstance,
  handle: string,
  targetWork: DemoWork,
  otherWork: DemoWork,
  namespace: string,
  externalId: string,
  mergedAliases: Map<string, string>,
): DemoSourceRef {
  let matchedRef: DemoSourceRef | undefined;
  for (const sr of otherWork.sourceRefs) {
    const duplicate = targetWork.sourceRefs.find(
      existing => existing.namespace.toLowerCase() === sr.namespace.toLowerCase() && existing.externalId === sr.externalId,
    );
    if (duplicate) {
      if (sr.namespace.toLowerCase() === namespace && sr.externalId === externalId) matchedRef = duplicate;
      continue;
    }
    const moved: DemoSourceRef = { ...sr, workId: targetWork.id };
    targetWork.sourceRefs.push(moved);
    if (moved.namespace.toLowerCase() === namespace && moved.externalId === externalId) matchedRef = moved;
  }

  for (const tag of otherWork.topicTags) {
    if (!targetWork.topicTags.includes(tag)) targetWork.topicTags.push(tag);
  }
  const mergedEntries: WorkTitleEntryInput[] = [];
  if (targetWork.primaryTitle) {
    mergedEntries.push({ title: targetWork.primaryTitle, namespace: targetWork.sourceRefs[0]?.namespace });
  }
  if (otherWork.primaryTitle) {
    mergedEntries.push({ title: otherWork.primaryTitle, namespace: otherWork.sourceRefs[0]?.namespace });
  }
  for (const [loc, titles] of Object.entries(otherWork.titlesI18n ?? {})) {
    if (!Array.isArray(titles)) continue;
    for (const value of titles) mergedEntries.push({ title: value, locale: loc });
  }
  for (const sr of otherWork.sourceRefs) {
    if (sr.extractedTitle) mergedEntries.push({ title: sr.extractedTitle, namespace: sr.namespace });
  }
  targetWork.titlesI18n = mergeTitlesI18n(targetWork.titlesI18n, mergedEntries);
  for (const imp of otherWork.impressions) {
    imp.workId = targetWork.id;
    imp.workTitle = targetWork.primaryTitle;
    if (!targetWork.impressions.some(existing => existing.id === imp.id)) targetWork.impressions.push(imp);
  }
  for (const art of otherWork.articles) {
    art.workId = targetWork.id;
    art.workTitle = targetWork.primaryTitle;
    if (!targetWork.articles.some(existing => existing.id === art.id)) targetWork.articles.push(art);
  }

  const study = store.state.studiesByHandle[handle];
  if (study) {
    const targetState = study.states.find(st => st.workId === targetWork.id);
    const otherStateIdx = study.states.findIndex(st => st.workId === otherWork.id);
    if (otherStateIdx !== -1) {
      const otherState = study.states[otherStateIdx];
      if (targetState) {
        const mergedTags = [...new Set([...(targetState.tags ?? []), ...(otherState.tags ?? [])])].slice(0, 50);
        targetState.tags = mergedTags;
        study.states.splice(otherStateIdx, 1);
      } else {
        otherState.workId = targetWork.id;
        otherState.workTitle = targetWork.primaryTitle;
        otherState.discussUrl = `/works/${targetWork.id}`;
      }
    }
    for (const topic of study.topics) {
      const hasTarget = topic.items.some(item => item.workId === targetWork.id);
      if (hasTarget) {
        topic.items = topic.items.filter(item => item.workId !== otherWork.id);
      } else {
        for (const item of topic.items) {
          if (item.workId === otherWork.id) {
            item.workId = targetWork.id;
            item.workTitle = targetWork.primaryTitle;
          }
        }
      }
    }
    for (const fp of study.footprints) {
      if (fp.workId === otherWork.id) {
        fp.workId = targetWork.id;
        fp.workTitle = targetWork.primaryTitle;
      }
    }
    for (const art of study.articles) {
      if (art.workId === otherWork.id) {
        art.workId = targetWork.id;
        art.workTitle = targetWork.primaryTitle;
      }
    }
  }

  for (const fp of store.state.discoverImpressions) {
    if (fp.workId === otherWork.id) {
      fp.workId = targetWork.id;
      fp.workTitle = targetWork.primaryTitle;
    }
  }

  mergedAliases.set(otherWork.id, targetWork.id);
  delete store.state.works[otherWork.id];
  return matchedRef ?? targetWork.sourceRefs[targetWork.sourceRefs.length - 1];
}

export function createMemoryWorkSourcesMethods(
  store: WebStoreInstance,
  mergedAliases: Map<string, string>,
): WorkSourcesMethods {
  const studies = store.state.studiesByHandle;
  const works = store.state.works;

  return {
    async linkWorkSource(
      handle: string,
      workId: string,
      input: LinkWorkSourceInput & { isNsfw?: boolean },
    ): Promise<LinkWorkSourceResult> {
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) {
        return { ok: false, status: 404, error: t('sources.workNotFound') };
      }
      const targetWork = works[workId];
      const parsed = await resolveSourceIdentity(input, targetWork.id);
      if (!parsed.ok) {
        return { ok: false, status: 400, error: parsed.error };
      }

      const { namespace, externalId, canonicalUrl, extractedTitle, originalTitle, localizedTitles, category, subtype } = parsed.data;
      const resolvedBadge = resolveSourceBadge({ namespace, externalId, canonicalUrl });
      const isVerified = resolvedBadge.verified;
      const isNsfw = input.isNsfw === true || parsed.data.isNsfw === true || isAdultNamespace(namespace);
      const actorOwnsTarget = Boolean(
        studies[handle]?.states.some(st => st.workId === targetWork.id) ||
        studies[handle]?.topics.some(tp => tp.items.some(item => item.workId === targetWork.id)) ||
        studies[handle]?.articles.some(art => art.workId === targetWork.id),
      );
      const targetReferencedByOther = Object.entries(studies).some(([studyHandle, study]) => {
        if (studyHandle === handle) return false;
        return (
          study.states.some(st => st.workId === targetWork.id) ||
          study.topics.some(tp => tp.items.some(item => item.workId === targetWork.id)) ||
          study.articles.some(art => art.workId === targetWork.id) ||
          study.footprints.some(fp => fp.workId === targetWork.id)
        );
      });
      if (!isVerified && !actorOwnsTarget && targetReferencedByOther) {
        return { ok: false, status: 403, error: t('sources.unverifiedCrossUserBlocked') };
      }
      const incomingCompat = checkWorkEquivalenceCompatibility(targetWork, {
        category,
        subtype,
        sourceRefs: [{ namespace, externalId, canonicalUrl, extractedCategory: category, extractedSubtype: subtype }],
      });
      if (!incomingCompat.compatible) {
        return { ok: false, status: 409, error: incomingCompat.code, message: getWorkEquivalenceErrorMessage(incomingCompat.code) };
      }
      const incomingTitleEntries = collectTitleEntriesFromSource({
        title: extractedTitle,
        originalTitle,
        localizedTitles,
        namespace,
        externalId,
      });
      const existingOnTarget = targetWork.sourceRefs.find(
        sr => sr.namespace.toLowerCase() === namespace && sr.externalId === externalId,
      );
      if (existingOnTarget) {
        const newlyRated = isNsfw && targetWork.isNsfw !== true;
        if (newlyRated) targetWork.isNsfw = true;
        if (incomingTitleEntries.length > 0) {
          targetWork.titlesI18n = mergeTitlesI18n(targetWork.titlesI18n, incomingTitleEntries);
        }
        if (newlyRated || incomingTitleEntries.length > 0) store.save();
        return {
          ok: true,
          status: 'already_linked',
          workId: targetWork.id,
          canonicalKey: targetWork.id,
          sourceRef: existingOnTarget,
          verified: isVerified,
          badge: resolvedBadge.badge,
          deduplicated: true,
          message: t('sources.alreadyLinked'),
        };
      }

      const otherWork = Object.values(works).find(
        w =>
          w.id !== targetWork.id &&
          w.sourceRefs.some(sr => sr.namespace.toLowerCase() === namespace && sr.externalId === externalId),
      );
      if (otherWork) {
        if (input.attachOnly) return { ok: false, status: 409, error: 'source_conflict' };
        const pairCompat = checkWorkEquivalenceCompatibility(targetWork, otherWork);
        if (!pairCompat.compatible) {
          return { ok: false, status: 409, error: pairCompat.code, message: getWorkEquivalenceErrorMessage(pairCompat.code) };
        }
        if (isMemorySplitPairBlocked(store, handle, targetWork, otherWork)) return { ok: false, status: 409, error: 'work_merge_blocked' };
        const referencedByOtherUser = Object.entries(studies).some(([studyHandle, study]) => {
          if (studyHandle === handle) return false;
          return (
            study.states.some(st => st.workId === otherWork.id) ||
            study.topics.some(tp => tp.items.some(item => item.workId === otherWork.id)) ||
            study.articles.some(art => art.workId === otherWork.id) ||
            study.footprints.some(fp => fp.workId === otherWork.id)
          );
        });
        if (referencedByOtherUser) {
          if (!isVerified) {
            // Unverified personal link: never cross-user merge or propose; attach cleanly to actor's own work.
            const safePart = `${namespace}-${externalId}`.replace(/[^a-z0-9-_]/gi, '-').toLowerCase().slice(0, 64);
            const personalRef: DemoSourceRef = {
              id: `sr-${safePart}-${randomUUID().slice(0, 6)}`,
              workId: targetWork.id,
              namespace: namespace as DemoSourceRef['namespace'],
              label: namespace,
              externalId,
              canonicalUrl,
              extractedTitle: extractedTitle || targetWork.primaryTitle,
              ...(category ? { extractedCategory: category } : {}),
              ...(subtype ? { extractedSubtype: subtype } : {}),
            };
            targetWork.sourceRefs.push(personalRef);
            store.save();
            return {
              ok: true,
              status: 'linked',
              workId: targetWork.id,
              canonicalKey: targetWork.id,
              sourceRef: personalRef,
              verified: false,
              badge: resolvedBadge.badge,
              message: t('sources.linkedSuccess'),
            };
          }
          return {
            ok: true,
            status: 'proposed',
            workId: targetWork.id,
            canonicalKey: targetWork.id,
            proposalId: `prop-${randomUUID().slice(0, 8)}`,
            verified: true,
            badge: resolvedBadge.badge,
            message: t('sources.mergeProposed'),
          };
        }

        if (store.fileBacked) return { ok: false, status: 409, error: 'source_conflict' };
        const mergedWorkId = otherWork.id;
        const movedRef = mergeMemoryWorkIntoTarget(
          store,
          handle,
          targetWork,
          otherWork,
          namespace,
          externalId,
          mergedAliases,
        );
        if (isNsfw || isWorkNsfw(otherWork)) targetWork.isNsfw = true;
        if (incomingTitleEntries.length > 0) {
          targetWork.titlesI18n = mergeTitlesI18n(targetWork.titlesI18n, incomingTitleEntries);
        }
        store.save();
        return {
          ok: true,
          status: 'merged',
          workId: targetWork.id,
          canonicalKey: targetWork.id,
          sourceRef: movedRef,
          verified: isVerified,
          badge: resolvedBadge.badge,
          mergedWorkId,
          message: t('sources.mergedSuccess'),
        };
      }

      const safePart = `${namespace}-${externalId}`.replace(/[^a-z0-9-_]/gi, '-').toLowerCase().slice(0, 64);
      const newRef: DemoSourceRef = {
        id: `sr-${safePart}-${randomUUID().slice(0, 6)}`,
        workId: targetWork.id,
        namespace: namespace as DemoSourceRef['namespace'],
        label: namespace,
        externalId,
        canonicalUrl,
        extractedTitle: extractedTitle || targetWork.primaryTitle,
        ...(category ? { extractedCategory: category } : {}),
        ...(subtype ? { extractedSubtype: subtype } : {}),
      };
      targetWork.sourceRefs.push(newRef);
      if (isNsfw) targetWork.isNsfw = true;
      const baseEntries: WorkTitleEntryInput[] =
        Object.keys(targetWork.titlesI18n ?? {}).length === 0 && targetWork.primaryTitle
          ? [{ title: targetWork.primaryTitle, namespace: targetWork.sourceRefs[0]?.namespace }]
          : [];
      if (baseEntries.length > 0 || incomingTitleEntries.length > 0) {
        targetWork.titlesI18n = mergeTitlesI18n(targetWork.titlesI18n, [...baseEntries, ...incomingTitleEntries]);
      }
      store.save();
      return {
        ok: true,
        status: 'linked',
        workId: targetWork.id,
        canonicalKey: targetWork.id,
        sourceRef: newRef,
        verified: isVerified,
        badge: resolvedBadge.badge,
        message: t('sources.linkedSuccess'),
      };
    },

    async unlinkWorkSource(
      handle: string,
      workId: string,
      sourceRefId: string,
    ): Promise<UnlinkWorkSourceResult> {
      if (!Object.hasOwn(studies, handle) || !Object.hasOwn(works, workId)) {
        return { ok: false, status: 404, error: t('sources.workNotFound') };
      }
      const work = works[workId];
      const idx = work.sourceRefs.findIndex(sr => sr.id === sourceRefId);
      if (idx === -1) {
        return { ok: false, status: 404, error: t('sources.sourceNotFound') };
      }
      if (work.sourceRefs.length <= 1) {
        return { ok: false, status: 400, error: t('sources.cannotUnlinkLast') };
      }

      const [removed] = work.sourceRefs.splice(idx, 1);
      const nextPrimaryUrl = work.sourceRefs[0]?.canonicalUrl;
      if (removed && nextPrimaryUrl) {
        const study = studies[handle];
        const state = study?.states.find(st => st.workId === work.id);
        if (state && state.workUrl === removed.canonicalUrl) {
          state.workUrl = nextPrimaryUrl;
        }
      }
      store.save();
      return {
        ok: true,
        status: 'unlinked',
        workId: work.id,
        canonicalKey: work.id,
        removedSourceRefId: sourceRefId,
        message: t('sources.unlinkedSuccess'),
      };
    },
  };
}
