import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { isArticleNsfw, isWorkNsfw } from '../utils/nsfw.js';
import { buildPublicBinding } from '../utils/public-bindings.js';
import type {
  TouchedProtocolData,
  TouchedProtocolPostSource,
  TouchedProtocolReviewSource,
} from '../utils/touched-protocol.js';
import type { WebRepository } from './repository.js';
import type { WebStoreInstance } from './memory-repository.js';
import { getSystemList, type PublicBinding } from './types.js';
import { isQualifyingReviewState, resolveStateRating } from './review-mapper.js';

type ProtocolMethods = Pick<WebRepository, 'getTouchedProtocolData'>;

export function createMemoryProtocolMethods(store: WebStoreInstance): ProtocolMethods {
  const studies = store.state.studiesByHandle;
  const works = store.state.works;

  return {
    async getTouchedProtocolData(handle: string): Promise<TouchedProtocolData | null> {
      if (!handle || !Object.hasOwn(studies, handle)) return null;
      const study = studies[handle];
      const profile = store.profileFor(handle);
      const publicBindings: PublicBinding[] = (profile?.oauthAccounts ?? [])
        .map(acc => buildPublicBinding({ provider: acc.provider, username: acc.username, isPublic: acc.isPublic }))
        .filter((item): item is PublicBinding => Boolean(item));

      const privateWorkIds = new Set(
        study.states.filter(st => st.visibility === 'private').map(st => st.workId),
      );

      const reviews: TouchedProtocolReviewSource[] = study.states
        .filter(st => st.visibility !== 'private' && getSystemList(st) !== 'archive' && isQualifyingReviewState(st))
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
        .map(st => {
          const work = works[st.workId];
          const rating = resolveStateRating(st) ?? null;
          return {
            id: st.id || `${handle}:${st.workId}`,
            rating,
            statusText:
              sanitizeEditorialStatus(st.statusText) ||
              sanitizeEditorialStatus(st.partContext) ||
              sanitizeEditorialStatus(st.status),
            note: (st.summaryNote || '').trim(),
            updatedAt: st.updatedAt,
            isNsfw: isWorkNsfw(work),
            work: {
              publicId: work?.id || st.workId,
              title: work?.primaryTitle || st.workTitle,
              titlesI18n: work?.titlesI18n ?? {},
              category: work?.category || st.category || 'other',
              subtype: work?.subtype || st.subtype || null,
              creator: work?.creatorText || null,
              releaseYear: work?.releaseYear || null,
              coverUrl: st.customCoverUrl || work?.coverUrl || null,
              sources: (work?.sourceRefs ?? []).map(ref => ({
                namespace: ref.namespace,
                externalId: ref.externalId,
                canonicalUrl: ref.canonicalUrl,
                label: ref.label || ref.namespace,
              })),
            },
          };
        });

      const allArticles = [
        ...new Map(
          [...study.articles, ...Object.values(works).flatMap(w => w.articles)]
            .filter(
              art =>
                art.userHandle === handle &&
                art.visibility !== 'private' &&
                (!art.workId || !privateWorkIds.has(art.workId)),
            )
            .map(art => [art.id, art]),
        ).values(),
      ].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));

      const posts: TouchedProtocolPostSource[] = allArticles.map(art => {
        const linkedIds = [...new Set([...(art.workIds ?? []), ...(art.workId ? [art.workId] : [])])]
          .filter(id => Boolean(id) && !privateWorkIds.has(id));
        const workSources = linkedIds.flatMap(wid => {
          const work = works[wid];
          if (!work) return [];
          return work.sourceRefs.map(ref => ({
            workPublicId: work.id,
            namespace: ref.namespace,
            externalId: ref.externalId,
            canonicalUrl: ref.canonicalUrl,
            label: ref.label || ref.namespace,
          }));
        });
        return {
          id: art.id,
          slug: art.id,
          title: art.title,
          summary: art.summary || '',
          publishedAt: art.publishedAt,
          updatedAt: art.publishedAt,
          isNsfw: isArticleNsfw(art),
          workPublicIds: linkedIds,
          workSources,
        };
      });

      return {
        handle: study.handle,
        displayName: study.displayName,
        bio: study.bio || '',
        avatarUrl: study.avatarUrl?.trim() || null,
        blogUrl: study.blogUrlPublic && study.blogUrl?.trim() ? study.blogUrl.trim() : null,
        blogUrlPublic: Boolean(study.blogUrlPublic),
        publicBindings,
        preferredLanguage: study.preferredLanguages?.[0] || 'zh',
        tierLabels: study.tierLabels,
        reviews,
        posts,
      };
    },
  };
}
