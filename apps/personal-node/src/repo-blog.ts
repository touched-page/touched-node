import {
  calcReadingMinutes,
  codePointLength,
  collectInlineWorkCardKeys,
  getSystemList,
  httpUrl,
  POST_MARKDOWN_MAX,
  POST_SUMMARY_MAX,
  POST_TITLE_MAX,
  resolveArticleLinkedWorks,
  stripArticlePlainText,
  t,
  URL_MAX,
  type ArticleReaderData,
  type PublishArticleInput,
  type PublishArticleResult,
  type WriterPageDataResult,
} from '@touched/web';
import type { PersonalNodeDb } from './db.js';
import {
  findWorkRowByAnyKey,
  generateUniqueSlug,
  loadFullSnapshot,
  loadOwnerConfig,
} from './repo-loader.js';
import { mapArticle, type ArticleRow } from './repo-types.js';

export function createBlogOperations(db: PersonalNodeDb) {
  return {
    async getArticleReaderData(requestedId: string, viewerHandle: string | null): Promise<ArticleReaderData | null> {
      const snap = await loadFullSnapshot(db);
      const artRow = snap.articleRows.find(a => a.slug === requestedId || a.id === requestedId);
      if (!artRow) return null;
      const isOwner = viewerHandle === snap.owner.handle;
      if (artRow.visibility === 'private' && !isOwner) return null;
      const article = snap.articles.find(a => a.id === (artRow.slug || artRow.id));
      if (!article) return null;
      const work = article.workId ? (snap.worksMap[article.workId] ?? null) : null;
      const workKeyAliases: Record<string, string> = {};
      const inlineWorkIds: string[] = [];
      for (const rawKey of collectInlineWorkCardKeys(article.contentMarkdown || '')) {
        let matchedRow = snap.workRowByPublicId.get(rawKey) ?? snap.workRowByInternalId.get(rawKey);
        if (!matchedRow) {
          const found = await findWorkRowByAnyKey(db, rawKey);
          if (found) matchedRow = found.row;
        }
        if (matchedRow) {
          const canonicalKey = matchedRow.public_id;
          if (rawKey !== canonicalKey) workKeyAliases[rawKey] = canonicalKey;
          inlineWorkIds.push(canonicalKey);
        }
      }
      for (const matchedWork of resolveArticleLinkedWorks(snap.worksMap, article.contentMarkdown || '', article.workId, article.workIds ?? [], workKeyAliases)) {
        inlineWorkIds.push(matchedWork.id);
      }
      const authorWorkStates: NonNullable<ArticleReaderData['authorWorkStates']> = {};
      for (const wid of new Set([article.workId, ...(article.workIds ?? []), ...inlineWorkIds].filter(Boolean))) {
        const st = snap.stateByPublicWorkId.get(wid);
        const sysList = st ? getSystemList(st) : undefined;
        if (!st || (!isOwner && (st.visibility === 'private' || sysList === 'archive'))) continue;
        authorWorkStates[wid] = {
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
      const avatars: Record<string, string> = snap.owner.avatarUrl
        ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl }
        : {};
      return {
        article,
        work,
        author: {
          handle: snap.owner.handle,
          displayName: snap.owner.displayName,
          bio: snap.owner.bio,
          avatarUrl: snap.owner.avatarUrl || undefined,
        },
        authorWorkStates,
        ...(Object.keys(workKeyAliases).length > 0 ? { workKeyAliases } : {}),
        viewerFollowingAuthor: false,
        worksMap: snap.worksMap,
        tierLabels: snap.owner.tierLabels,
        avatars,
      };
    },

    async getWriterPageData(handle: string, opts: { editId?: string; workId?: string }): Promise<WriterPageDataResult> {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return { kind: 'forbidden' };
      const avatars: Record<string, string> = snap.owner.avatarUrl
        ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl }
        : {};

      if (opts.editId) {
        const art = snap.articles.find(a => a.id === opts.editId);
        if (!art) return { kind: 'not_found' };
        return {
          kind: 'ok',
          authorStudy: snap.study,
          works: snap.worksMap,
          workId: art.workId,
          draft: {
            articleId: art.id,
            title: art.title,
            workId: art.workId,
            workIds: art.workIds ?? [],
            contentMarkdown: art.contentMarkdown || art.summary,
            summary: art.summary,
            originalUrl: art.originalUrl || '',
            visibility: art.visibility || 'public',
            displayMode: art.displayMode === 'hosted' ? 'full_text' : art.displayMode,
            allowComments: art.allowComments,
            isNsfw: Boolean(art.isNsfw),
          },
          avatars,
        };
      }
      return {
        kind: 'ok',
        authorStudy: snap.study,
        works: snap.worksMap,
        workId: opts.workId ?? '',
        draft: {},
        avatars,
      };
    },

    async getWorksCatalog() {
      return (await loadFullSnapshot(db)).worksMap;
    },

    async saveOrPublishArticle(handle: string, input: PublishArticleInput): Promise<PublishArticleResult> {
      const snap = await loadFullSnapshot(db);
      if (handle !== snap.owner.handle) return { kind: 'forbidden' };
      const cleanTitle = (input.title ?? '').trim();
      if (!cleanTitle) return { kind: 'error', error: t('notes.titleRequired') };
      if (!input.contentMarkdown.trim()) return { kind: 'error', error: t('notes.contentRequired') };
      if (codePointLength(cleanTitle) > POST_TITLE_MAX) return { kind: 'error', error: t('limits.postTitleTooLong') };
      if (input.summary && codePointLength(input.summary.trim()) > POST_SUMMARY_MAX) {
        return { kind: 'error', error: t('limits.postSummaryTooLong') };
      }
      if (codePointLength(input.contentMarkdown) > POST_MARKDOWN_MAX) {
        return { kind: 'error', error: t('limits.postMarkdownTooLong') };
      }
      if (input.originalUrl && (input.originalUrl.trim().length > URL_MAX || !httpUrl(input.originalUrl))) {
        return { kind: 'error', error: t('limits.urlTooLong') };
      }

      const linkedWorks = resolveArticleLinkedWorks(snap.worksMap, input.contentMarkdown, input.workId, input.workIds ?? []);
      const plainText = stripArticlePlainText(input.contentMarkdown);
      const summary = input.summary?.trim() || plainText.replace(/\s+/g, ' ').slice(0, 160);
      const readingMinutes = calcReadingMinutes(input.contentMarkdown || summary);
      const displayMode = input.displayMode === 'title_only' || input.displayMode === 'summary' ? input.displayMode : 'full_text';
      const visibility = input.visibility === 'private' ? 'private' : 'public';
      const now = new Date().toISOString();

      const savedRow = await db.transaction(async tx => {
        let row: ArticleRow;
        if (input.articleId) {
          const existing = await tx.queryOne<ArticleRow>(`SELECT * FROM articles WHERE id = $1 OR slug = $1 LIMIT 1`, [input.articleId]);
          if (!existing) return null;
          const safeOrigUrl = input.originalUrl?.trim() ? (httpUrl(input.originalUrl.trim()) ?? null) : null;
          row = (await tx.query<ArticleRow>(
            `UPDATE articles
             SET title = $1, summary = $2, content_markdown = $3, display_mode = $4, visibility = $5,
                 allow_comments = $6, original_url = $7, is_nsfw = $8, reading_minutes = $9, updated_at = $10
             WHERE id = $11 RETURNING *`,
            [cleanTitle, summary, input.contentMarkdown, displayMode, visibility, input.allowComments, safeOrigUrl, Boolean(input.isNsfw), readingMinutes, now, existing.id],
          )).rows[0];
          await tx.query(`DELETE FROM article_works WHERE article_id = $1`, [row.id]);
        } else {
          const slug = await generateUniqueSlug(tx, 'articles');
          const safeOrigUrl = input.originalUrl?.trim() ? (httpUrl(input.originalUrl.trim()) ?? null) : null;
          row = (await tx.query<ArticleRow>(
            `INSERT INTO articles
             (id, slug, title, summary, content_markdown, display_mode, language, visibility, allow_comments, original_url, is_nsfw, reading_minutes, published_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13) RETURNING *`,
            [slug, slug, cleanTitle, summary, input.contentMarkdown, displayMode, snap.owner.preferredLanguage, visibility, input.allowComments, safeOrigUrl, Boolean(input.isNsfw), readingMinutes, now],
          )).rows[0];
        }
        for (let idx = 0; idx < linkedWorks.length; idx++) {
          const wRow = await findWorkRowByAnyKey(tx, linkedWorks[idx].id);
          if (wRow) {
            await tx.query(`INSERT INTO article_works (article_id, work_id, position) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [row.id, wRow.row.id, idx]);
          }
        }
        return row;
      });

      if (!savedRow) return { kind: 'not_found' };
      return { kind: 'ok', article: mapArticle(savedRow, snap.owner, linkedWorks) };
    },

    async deleteArticle(handle: string, articleId: string): Promise<'deleted' | 'not_found' | 'forbidden'> {
      const owner = await loadOwnerConfig(db);
      if (handle !== owner.handle) return 'forbidden';
      const res = await db.query<{ id: string }>(`DELETE FROM articles WHERE id = $1 OR slug = $1 RETURNING id`, [articleId]);
      return res.rows.length > 0 ? 'deleted' : 'not_found';
    },
  };
}
