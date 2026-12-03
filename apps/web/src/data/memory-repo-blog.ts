import { t } from '../i18n.js';
import { resolveArticleLinkedWorks } from '../persistence.js';
import { stripArticlePlainText } from '../utils/article-text.js';
import { codePointLength, POST_MARKDOWN_MAX, POST_SUMMARY_MAX, POST_TITLE_MAX, URL_MAX } from '../utils/limits.js';
import { collectInlineWorkCardKeys } from '../utils/work-card-match.js';
import { collectAvatars, type WebStoreInstance } from './memory-repository.js';
import { getSystemList } from './types.js';
import type {
  ArticleReaderData,
  PublishArticleInput,
  PublishArticleResult,
  WebRepository,
  WriterPageDataResult,
} from './repository.js';

type BlogMethods = Pick<
  WebRepository,
  | 'getArticleReaderData'
  | 'toggleArticleLike'
  | 'getWriterPageData'
  | 'getWorksCatalog'
  | 'saveOrPublishArticle'
  | 'deleteArticle'
>;

const ARTICLE_ALIASES: Record<string, string> = {
  'art-disco-2': 'art-disco-ja',
  'art-calvino-1': 'art-cities-1',
};

export function createMemoryBlogMethods(
  store: WebStoreInstance,
  mergedAliases: Map<string, string> = new Map(),
): BlogMethods {
  const studies = store.state.studiesByHandle;
  const works = store.state.works;
  const todayIso = () => new Date().toISOString().slice(0, 10);

  return {
    async getArticleReaderData(requestedId: string, viewerHandle: string | null): Promise<ArticleReaderData | null> {
      const id = ARTICLE_ALIASES[requestedId] ?? requestedId;
      const allArticles = [
        ...Object.values(studies).flatMap(study => study.articles),
        ...Object.values(works).flatMap(work => work.articles),
      ];
      const art = allArticles.find(a => (ARTICLE_ALIASES[a.id] ?? a.id) === id);
      if (!art) return null;
      if (art.visibility === 'private' && viewerHandle !== art.userHandle) return null;
      const work = art.workId && Object.hasOwn(works, art.workId) ? works[art.workId] : null;
      const authorStudy = Object.hasOwn(studies, art.userHandle) ? studies[art.userHandle] : null;

      const isAuthorViewer = viewerHandle === art.userHandle;
      const workKeyAliases: Record<string, string> = {};
      for (const rawKey of collectInlineWorkCardKeys(art.contentMarkdown || '')) {
        if (!Object.hasOwn(works, rawKey) && mergedAliases.has(rawKey)) {
          let cursor = rawKey;
          for (let hop = 0; hop < 10 && mergedAliases.has(cursor); hop++) {
            cursor = mergedAliases.get(cursor)!;
          }
          if (Object.hasOwn(works, cursor)) workKeyAliases[rawKey] = cursor;
        }
      }
      const authorWorkStates: NonNullable<ArticleReaderData['authorWorkStates']> = {};
      if (authorStudy) {
        const inlineWorks = resolveArticleLinkedWorks(works, art.contentMarkdown || '', art.workId, art.workIds ?? [], workKeyAliases);
        const linkedIds = new Set([art.workId, ...(art.workIds ?? []), ...inlineWorks.map(w => w.id)].filter(Boolean));
        for (const st of authorStudy.states) {
          if (!linkedIds.has(st.workId)) continue;
          const sysList = getSystemList(st);
          if (!isAuthorViewer && (st.visibility === 'private' || sysList === 'archive')) continue;
          authorWorkStates[st.workId] = {
            rating: st.rating,
            systemList: sysList,
            statusText: st.statusText,
            partContext: st.partContext,
            summaryNote: st.summaryNote || undefined,
            visibility: st.visibility,
            customTitle: st.customTitle,
            customCoverUrl: st.customCoverUrl,
            customCategory: st.customCategory,
            customNsfw: typeof st.customNsfw === 'boolean' ? st.customNsfw : undefined,
          };
        }
      }
      const viewerStudy = viewerHandle && Object.hasOwn(studies, viewerHandle) ? studies[viewerHandle] : null;
      const viewerFollowingAuthor = Boolean(
        viewerStudy && viewerHandle !== art.userHandle && viewerStudy.followingHandles.includes(art.userHandle),
      );

      const likers = store.state.articleLikes?.[art.id] ?? [];
      return {
        article: {
          ...art,
          likeCount: likers.length,
          likedByViewer: Boolean(viewerHandle && likers.includes(viewerHandle)),
        },
        work,
        author: authorStudy
          ? {
              handle: authorStudy.handle,
              displayName: authorStudy.displayName,
              bio: authorStudy.bio,
              avatarUrl: authorStudy.avatarUrl,
            }
          : null,
        authorWorkStates,
        ...(Object.keys(workKeyAliases).length > 0 ? { workKeyAliases } : {}),
        viewerFollowingAuthor,
        worksMap: { ...works },
        tierLabels: authorStudy?.tierLabels,
        avatars: collectAvatars(studies),
      };
    },

    async toggleArticleLike(viewerHandle: string, requestedId: string) {
      const id = ARTICLE_ALIASES[requestedId] ?? requestedId;
      const allArticles = [
        ...Object.values(studies).flatMap(study => study.articles),
        ...Object.values(works).flatMap(work => work.articles),
      ];
      const art = allArticles.find(a => (ARTICLE_ALIASES[a.id] ?? a.id) === id);
      if (!art || art.visibility === 'private') {
        return { ok: false as const, status: 404 as const, error: 'Article not found' };
      }
      store.state.articleLikes ??= {};
      const prev = store.state.articleLikes[art.id] ?? [];
      const hasLiked = prev.includes(viewerHandle);
      const next = hasLiked ? prev.filter(h => h !== viewerHandle) : [...prev, viewerHandle];
      store.state.articleLikes[art.id] = next;
      store.save();
      return { ok: true as const, articleId: art.id, liked: !hasLiked, likeCount: next.length };
    },

    async getWriterPageData(
      handle: string,
      opts: { editId?: string; workId?: string },
    ): Promise<WriterPageDataResult> {
      if (!Object.hasOwn(studies, handle)) return { kind: 'not_found' };
      const authorStudy = studies[handle];

      if (opts.editId) {
        const art = [
          ...Object.values(studies).flatMap(s => s.articles),
          ...Object.values(works).flatMap(w => w.articles),
        ].find(a => a.id === opts.editId);
        if (!art) return { kind: 'not_found' };
        if (art.userHandle !== handle) return { kind: 'forbidden' };
        return {
          kind: 'ok',
          authorStudy,
          works: { ...works },
          workId: art.workId,
          draft: {
            articleId: art.id,
            title: art.title,
            workId: art.workId,
            contentMarkdown: art.contentMarkdown || art.summary,
            summary: art.summary,
            originalUrl: art.originalUrl || '',
            visibility: art.visibility || 'public',
            displayMode: art.displayMode === 'hosted' ? 'full_text' : art.displayMode,
            allowComments: art.allowComments,
            isNsfw: Boolean(art.isNsfw),
          },
          avatars: collectAvatars(studies),
        };
      }

      return {
        kind: 'ok',
        authorStudy,
        works: { ...works },
        workId: opts.workId ?? '',
        draft: {},
        avatars: collectAvatars(studies),
      };
    },

    async getWorksCatalog() {
      return { ...works };
    },

    async saveOrPublishArticle(handle: string, input: PublishArticleInput): Promise<PublishArticleResult> {
      try {
        if (input.articleId) {
          const matches = [
            ...Object.values(studies).flatMap(s => s.articles),
            ...Object.values(works).flatMap(w => w.articles),
          ].filter(a => a.id === input.articleId);
          if (!matches.length) return { kind: 'not_found' };
          if (matches[0].userHandle !== handle) return { kind: 'forbidden' };
          const explicitWorkIds = [input.workId, ...(input.workIds ?? [])].map(id => id.trim()).filter(Boolean);
          for (const id of explicitWorkIds) if (!works[id]) throw new Error('关联作品不存在');
          const cleanTitle = (input.title ?? '').trim();
          if (!cleanTitle) throw new Error(t('notes.titleRequired'));
          if (!input.contentMarkdown.trim()) throw new Error(t('notes.contentRequired'));
          if (codePointLength(cleanTitle) > POST_TITLE_MAX) throw new Error(t('limits.postTitleTooLong'));
          if (input.summary && codePointLength(input.summary.trim()) > POST_SUMMARY_MAX) throw new Error(t('limits.postSummaryTooLong'));
          if (codePointLength(input.contentMarkdown) > POST_MARKDOWN_MAX) throw new Error(t('limits.postMarkdownTooLong'));
          if (input.originalUrl && input.originalUrl.trim().length > URL_MAX) throw new Error(t('limits.urlTooLong'));
          if (input.originalUrl && !/^https?:\/\//i.test(input.originalUrl)) {
            throw new Error('原文链接须使用 HTTP 或 HTTPS');
          }
          const plainText = stripArticlePlainText(input.contentMarkdown);
          const summary = input.summary?.trim() || plainText.replace(/\s+/g, ' ').slice(0, 160);
          const readingMinutes = Math.max(1, Math.ceil(plainText.length / 350));
          const visibility = input.visibility === 'private' || !store.canPublish(handle) ? 'private' : 'public';
          const displayMode =
            !cleanTitle && input.displayMode === 'title_only' ? 'full_text' : (input.displayMode || 'hosted');
          const linkedWorks = resolveArticleLinkedWorks(works, input.contentMarkdown, input.workId, input.workIds ?? []);
          const primaryWork = linkedWorks[0];
          for (const target of matches) {
            Object.assign(target, {
              title: cleanTitle,
              workId: primaryWork?.id || '',
              workIds: linkedWorks.map(w => w.id),
              workTitle: primaryWork?.primaryTitle || '生活随笔',
              contentMarkdown: input.contentMarkdown,
              summary,
              readingMinutes,
              originalUrl: input.originalUrl,
              visibility,
              displayMode,
              allowComments: input.allowComments,
              isNsfw: Boolean(input.isNsfw),
            });
          }
          for (const work of Object.values(works)) {
            const linked = linkedWorks.includes(work);
            let retained = false;
            for (let i = 0; i < work.articles.length; ) {
              if (work.articles[i].id !== input.articleId) {
                i++;
                continue;
              }
              if (!linked || retained) work.articles.splice(i, 1);
              else {
                retained = true;
                i++;
              }
            }
            if (linked && !retained) work.articles.unshift(matches[0]);
          }
          store.performDailyCheckin(handle, todayIso());
          store.save();
          return { kind: 'ok', article: matches[0] };
        }

        const article = store.publishArticle(handle, input);
        article.isNsfw = Boolean(input.isNsfw);
        store.performDailyCheckin(handle, todayIso());
        if (input.visibility === 'public' && store.canPublish(handle)) {
          article.visibility = 'public';
        }
        store.save();
        return { kind: 'ok', article };
      } catch (error) {
        return { kind: 'error', error: error instanceof Error ? error.message : t('publishFailed') };
      }
    },

    async deleteArticle(handle: string, articleId: string) {
      const art = [
        ...Object.values(studies).flatMap(s => s.articles),
        ...Object.values(works).flatMap(w => w.articles),
      ].find(a => a.id === articleId);
      if (!art) return 'not_found';
      if (art.userHandle !== handle) return 'forbidden';
      const lists = [
        ...(Object.hasOwn(studies, handle) ? [studies[handle].articles] : []),
        ...Object.values(works).map(w => w.articles),
      ];
      for (const articles of lists) {
        for (let i = articles.length - 1; i >= 0; i--) {
          if (articles[i].id === articleId) articles.splice(i, 1);
        }
      }
      store.save();
      return 'deleted';
    },
  };
}
