import { escapeHtml } from '@touched/widgets';
import type { DemoArticle, DemoWork } from '../data.js';
import type { AuthorWorkStateSummary } from '../data/repository.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  formatWorkTitleRef,
  localizedPersonName,
  localizedWorkTitle,
  renderInSiteWorkCardMarkup,
  renderUserAvatarHtml,
  t,
  withDisplayContext,
} from '../i18n.js';
import { currentNsfwMode, isArticleNsfw, isWorkNsfw, renderNsfwBadgeHtml } from '../utils/nsfw.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { buildLoginHref } from '../utils/auth-path.js';
import { deriveNoteExcerpt, isTitlelessArticle } from '../utils/article-text.js';
import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { splitReviewQuoteAndBody } from '../utils/limits.js';
import { resolvePersonalCategory, resolvePersonalNsfw, resolvePersonalTitle } from '../utils/personal-overlay.js';
import { buildArticleOpenGraph } from '../utils/opengraph.js';
import { filterPublicSourceRefs } from '../utils/verified-sources.js';
import { renderArticleBodyWithToc, renderArticleTocMobile, renderArticleTocSidebar } from './blog-index.view.js';
import { estimateReadingMinutes, formatArticleDate, renderInlineComments } from './cards.view.js';
import { renderPrivateLockBadgeHtml } from './private-badge.js';
import { resolveWorkCoverUrl } from './work-cover.js';
import { renderEditConfirmDialog } from './work-edit.view.js';
import { renderArticleLikeControl } from './review-display.js';
import { renderReportTriggerButton } from './report-trigger.js';
import { renderReviewInlineHtml } from '../utils/review-inline.js';

export interface ArticleReaderViewModel {
  display: RenderDisplayContext;
  article: DemoArticle;
  work: DemoWork | null;
  author: { handle: string; displayName: string; bio?: string; avatarUrl?: string } | null;
  authorWorkStates?: Record<string, AuthorWorkStateSummary>;
  workKeyAliases?: Record<string, string>;
  viewerFollowingAuthor?: boolean;
  worksMap: Record<string, DemoWork>;
  siteOrigin: string;
  ogOrigin?: string;
  activeTab: 'article' | 'context' | 'comments';
}

export function renderArticleReaderPage(vm: ArticleReaderViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { article: art, work, author, worksMap, siteOrigin, activeTab } = vm;
    const viewerHandle = vm.display.viewer?.handle ?? null;
    const authorPath = `/@${encodeURIComponent(art.userHandle)}`;
    const externalUrl = art.originalUrl && /^https?:\/\//i.test(art.originalUrl) ? art.originalUrl : '';
    const isTitleless = isTitlelessArticle(art);

    const linkedWorkIds = Array.from(new Set([art.workId, ...(art.workIds ?? [])].filter(Boolean)));
    const linkedWorks = linkedWorkIds
      .map(id => (id === work?.id ? work : worksMap[id]))
      .filter((w): w is DemoWork => Boolean(w));
    const primaryWork = work ?? linkedWorks[0] ?? null;
    const artNsfw = isArticleNsfw(art);
    const isAuthorViewer = Boolean(viewerHandle && viewerHandle === art.userHandle);
    const hideLinkedNsfwCover = Boolean(viewerHandle && !isAuthorViewer && currentNsfwMode() === 'hide');

    const buildEmbedCard = (targetWork: DemoWork) => {
      const fullTitle = localizedWorkTitle(targetWork);
      const cleanGlobal = cleanWorkTitle(fullTitle);
      const authorState = vm.authorWorkStates?.[targetWork.id];
      const canShowAuthorState = Boolean(
        authorState &&
        (isAuthorViewer || (authorState.visibility !== 'private' && authorState.systemList !== 'archive')),
      );
      const displayTitle = canShowAuthorState ? resolvePersonalTitle(authorState, cleanGlobal) : cleanGlobal;
      const effectiveCategory = canShowAuthorState ? resolvePersonalCategory(authorState, targetWork) : targetWork.category;
      const targetNsfw = canShowAuthorState
        ? resolvePersonalNsfw({ state: authorState, work: targetWork, isOwner: isAuthorViewer })
        : isWorkNsfw(targetWork);
      const omitCover = hideLinkedNsfwCover && targetNsfw;
      const coverUrl = omitCover
        ? ''
        : resolveWorkCoverUrl({
            coverUrl: targetWork.coverUrl,
            customCoverUrl: canShowAuthorState ? authorState!.customCoverUrl : undefined,
            isOwner: isAuthorViewer,
            fallbackTitle: displayTitle,
            fallbackCategory: effectiveCategory,
          }).rawUrl;
      const authorRating =
        canShowAuthorState &&
        typeof authorState?.rating === 'number' &&
        authorState.rating >= 1 &&
        authorState.rating <= 5 &&
        authorState.systemList !== 'ready' &&
        authorState.systemList !== 'archive'
          ? authorState.rating
          : undefined;
      const authorStatusText = canShowAuthorState
        ? sanitizeEditorialStatus(authorState?.statusText) || sanitizeEditorialStatus(authorState?.partContext)
        : '';
      const rawAuthorNote = canShowAuthorState ? (authorState?.summaryNote || '').trim() : '';
      const authorReviewQuote = rawAuthorNote ? splitReviewQuoteAndBody(rawAuthorNote).quote : '';
      const verifiedRefs = filterPublicSourceRefs(targetWork.sourceRefs);
      const workSources = verifiedRefs
        .filter(sr => sr.canonicalUrl)
        .map(sr => ({ namespace: sr.namespace, label: sr.label, url: sr.canonicalUrl }));
      return renderInSiteWorkCardMarkup({
        workUrl: verifiedRefs[0]?.canonicalUrl ?? `/works/${encodeURIComponent(targetWork.id)}`,
        sources: workSources.length > 0 ? workSources : undefined,
        workTitle: displayTitle,
        category: effectiveCategory,
        subtype: targetWork.subtype,
        coverUrl,
        isNsfw: omitCover ? false : targetNsfw,
        rating: authorRating,
        systemList: authorRating ? (String(authorRating) as '1' | '2' | '3' | '4' | '5') : undefined,
        hideUnratedBadge: !authorRating,
        statusText: authorStatusText,
        note: authorReviewQuote,
        partContext: '',
        discussUrl: `/works/${encodeURIComponent(targetWork.id)}`,
      });
    };

    const workFullTitle = primaryWork ? localizedWorkTitle(primaryWork) : '';
    const workCleanTitle = primaryWork ? cleanWorkTitle(workFullTitle) : '';
    const workCoverSrc = primaryWork
      ? resolveWorkCoverUrl({ coverUrl: primaryWork.coverUrl, fallbackTitle: workCleanTitle, fallbackCategory: primaryWork.category, isNsfw: isWorkNsfw(primaryWork) }).src
      : '';
    const embedCard = primaryWork ? buildEmbedCard(primaryWork) : '';

    const hasInlineWorkCard = /<touched-work-card\b/i.test(art.contentMarkdown || '');
    const noteWorkCardsHtml =
      !hasInlineWorkCard && !['title_only', 'summary'].includes(art.displayMode) && linkedWorks.length > 0
        ? `<div class="tp-note-reader-work-cards">${linkedWorks
            .map(w => `<div class="essay-work-card">${buildEmbedCard(w)}</div>`)
            .join('')}</div>`
        : '';

    const privateBadgeHtml =
      art.visibility === 'private'
        ? renderPrivateLockBadgeHtml(t('notes.privateBadge'), { attrs: 'data-note-visibility="private"' })
        : '';

    const cleanAuthorHandle = (art.userHandle || '').replace(/^@+/, '').trim();
    const authorRawName = localizedPersonName(
      (author?.displayName || '').trim() || (art.userName || '').trim(),
      cleanAuthorHandle,
    );
    const authorDisplay = cleanPersonName(authorRawName.replace(/\s*（[^）]*）\s*$/, '').trim()) || cleanAuthorHandle;
    const bylineRawName = localizedPersonName(
      (art.userName || '').trim() || (author?.displayName || '').trim(),
      cleanAuthorHandle,
    );
    const bylineDisplay = cleanPersonName(bylineRawName.replace(/\s*（[^）]*）\s*$/, '').trim()) || cleanAuthorHandle;
    const bylineSrHtml = bylineDisplay !== bylineRawName.replace(/^@+/, '').trim() ? `<span class="sr-only"> ${escapeHtml(bylineRawName)}</span>` : '';
    const isFollowingAuthor = Boolean(vm.viewerFollowingAuthor);
    const articleReturnTo = `/articles/${encodeURIComponent(art.id)}`;
    const authorActionHtml = isAuthorViewer
      ? `<a href="${primaryWork ? `/write?work=${encodeURIComponent(primaryWork.id)}` : '/write'}" class="pill is-active">${t('writeEssay')}</a>`
      : viewerHandle
        ? `<form method="POST" action="/@${escapeHtml(art.userHandle)}/follow" class="tp-follow-ajax-form" data-follow-ajax-form data-target-handle="${escapeHtml(art.userHandle)}" data-target-name="${escapeHtml(authorDisplay)}"><button type="submit" class="pill tp-follow-btn ${isFollowingAuthor ? 'is-following' : 'is-active'}" data-follow-toggle-btn data-target-handle="${escapeHtml(art.userHandle)}" data-target-name="${escapeHtml(authorDisplay)}" data-following="${isFollowingAuthor ? 'true' : 'false'}" data-unfollow-label="${escapeHtml(t('social.unfollow'))}" aria-pressed="${isFollowingAuthor ? 'true' : 'false'}"><span class="tp-follow-btn-text" data-follow-btn-text>${escapeHtml(isFollowingAuthor ? t('following2') : t('follow'))}</span></button></form>`
        : `<a href="${escapeHtml(buildLoginHref(articleReturnTo))}" class="pill is-active tp-follow-btn" data-author-follow-guest>${escapeHtml(t('follow'))}</a>`;
    const authorCardHtml = `
      <aside class="essay-author-card">
        ${renderUserAvatarHtml({ handle: art.userHandle, name: authorDisplay, avatarUrl: author?.avatarUrl, href: authorPath, ariaLabel: authorDisplay })}
        <div><h2 class="serif-heading" style="font-size:1.2rem;">${t('authorStudy', { name: escapeHtml(authorDisplay) })}</h2>
          <p style="color:var(--tp-ink-secondary);">${escapeHtml(author?.bio || t('defaultBio'))}</p>
          <div class="pill-bar tp-author-card-actions"><a href="${authorPath}?tab=blog" class="pill">${t('visitAuthor')}</a>${authorActionHtml}<a href="${authorPath}/rss.xml" class="pill tp-icon-pill" title="${escapeHtml(t('rssFeed'))}" aria-label="${escapeHtml(t('rssFeed'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg><span class="sr-only">${t('rssFeed')}</span></a></div>
        </div>
      </aside>`;

    const pageTitle = isTitleless ? deriveNoteExcerpt(art, 42) || t('notes.tab') : art.title;
    const { html: articleBodyHtml, tocItems } = renderArticleBodyWithToc(
      art.contentMarkdown || '',
      worksMap,
      pageTitle,
      art.displayMode,
      art.summary,
      {
        hideNsfwCovers: hideLinkedNsfwCover,
        authorWorkStates: vm.authorWorkStates ?? {},
        isAuthorViewer,
        tierLabels: vm.display.tierLabels,
        workKeyAliases: vm.workKeyAliases,
      },
    );

    const backAuthorLabel = t('backToAuthorBlog', { name: authorDisplay });
    const articleReportBtnHtml =
      viewerHandle && !isAuthorViewer
        ? renderReportTriggerButton({
            targetType: 'article',
            targetId: art.id,
            label: !isTitleless && art.title.trim() ? formatWorkTitleRef(art.title.trim()) : `@${art.userHandle}`,
            className: 'pill tp-icon-pill tp-article-report-btn',
          })
        : '';
    const actionsBarHtml = `
      <div class="essay-reader-actions">
        <a href="${authorPath}?tab=blog" class="tp-link-muted" title="${escapeHtml(backAuthorLabel)}" aria-label="${escapeHtml(backAuthorLabel)}">← ${escapeHtml(t('notes.tab'))}</a>
        <div class="pill-bar">${
          viewerHandle === art.userHandle
            ? `<a href="/write?edit=${encodeURIComponent(art.id)}" class="pill tp-icon-pill" data-edit-article="${escapeHtml(art.id)}" title="${escapeHtml(t('workEdit.editFootprintBtn'))}" aria-label="${escapeHtml(t('workEdit.editFootprintBtn'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg><span class="sr-only">${t('workEdit.editFootprintBtn')}</span></a><form method="POST" action="/articles/${encodeURIComponent(art.id)}/delete" style="display:inline-flex;align-items:center;margin:0;"><button type="submit" class="pill tp-icon-pill" data-delete-article="${escapeHtml(art.id)}" data-delete-title="${escapeHtml(art.title || '')}" title="${escapeHtml(t('workEdit.deleteFootprintBtn'))}" aria-label="${escapeHtml(t('workEdit.deleteFootprintBtn'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg><span class="sr-only">${t('workEdit.deleteFootprintBtn')}</span></button></form>`
            : ''
        }<a href="${authorPath}/rss.xml" class="pill tp-icon-pill" title="${escapeHtml(t('subscribeAuthor'))}" aria-label="${escapeHtml(t('subscribeAuthor'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg><span class="sr-only">${t('subscribeAuthor')}</span></a>${
          externalUrl
            ? `<a href="${escapeHtml(externalUrl)}" target="_blank" rel="noopener noreferrer" class="pill tp-icon-pill" title="${escapeHtml(t('visitOriginalPost'))}" aria-label="${escapeHtml(t('visitOriginalPost'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg><span class="sr-only">${t('visitOriginalPost')}</span></a>`
            : ''
        }${articleReportBtnHtml}</div>
      </div>`;

    const viewerCanPublish = vm.display.viewer ? vm.display.viewer.canPublishPublicly !== false : undefined;
    const inlineNoteCommentsHtml = renderInlineComments(
      art.allowComments,
      art.comments,
      { type: 'article', id: art.id },
      { viewerHandle, ownerHandle: art.userHandle, fullArticleThread: true, viewerCanPublish, includeCommentIds: false },
    ).replace('id="comments"', 'id="note-comments"');

    const readerLikeControlHtml = renderArticleLikeControl({
      articleId: art.id,
      visibility: art.visibility,
      likeCount: art.likeCount,
      likedByViewer: art.likedByViewer,
      viewerHandle,
      returnTo: `/articles/${encodeURIComponent(art.id)}`,
      className: 'tp-reader-like-btn',
    });
    const readerReplyIconSvg =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
    const readerReplyLinkHtml =
      !isTitleless && art.allowComments
        ? `<a href="/articles/${encodeURIComponent(art.id)}?tab=comments" class="tp-reader-action-link" data-np-tab-btn="comments">${readerReplyIconSvg}<span>${art.comments.length > 0 ? (art.comments.length === 1 ? t('comments.replyCountOne') : `${art.comments.length} ${t('replies')}`) : t('reader.pillReplies')}</span></a>`
        : '';
    const readerReactionHtml =
      readerLikeControlHtml || readerReplyLinkHtml
        ? `<div class="tp-article-reader-reaction" data-article-reader-reaction>${readerLikeControlHtml}${readerReplyLinkHtml}</div>`
        : '';

    const articleTabContentHtml = isTitleless
      ? `
            <div class="essay-reader-grid is-note-reader">
              <div class="essay-reader-main tp-note-reader-card">
                <header id="essay-top" class="tp-note-reader-header">
                  <div class="card-meta-row tp-note-reader-byline">
                    ${renderUserAvatarHtml({ handle: art.userHandle, name: bylineDisplay, avatarUrl: author?.avatarUrl, href: authorPath, ariaLabel: authorDisplay })}
                    <div class="tp-note-reader-author-col">
                      <strong><a href="${authorPath}" style="color:var(--tp-ink);">${escapeHtml(bylineDisplay)}${bylineSrHtml}</a></strong>
                      <div class="tp-note-reader-meta-sub">
                        <time>${escapeHtml(formatArticleDate(art.publishedAt))}</time>
                        ${privateBadgeHtml}${renderNsfwBadgeHtml(artNsfw)}
                      </div>
                    </div>
                  </div>
                  ${
                    linkedWorks.length > 0
                      ? `<div class="tp-note-works-row tp-note-reader-works">${linkedWorks
                          .map(w => {
                            const wFull = localizedWorkTitle(w);
                            const wClean = cleanWorkTitle(wFull);
                            return `<a href="/works/${encodeURIComponent(w.id)}" class="pill tp-note-work-pill">${t('linkedWork', { title: escapeHtml(wClean) })}<span class="sr-only"> ${escapeHtml(wFull)}</span></a>`;
                          })
                          .join('')}</div>`
                      : ''
                  }
                </header>
                <div class="essay-body tp-note-reader-body" data-essay-body>
                  ${articleBodyHtml}
                  ${noteWorkCardsHtml}
                  ${['title_only', 'summary'].includes(art.displayMode) && externalUrl ? `<p><a href="${escapeHtml(externalUrl)}" class="pill is-active" target="_blank" rel="noopener noreferrer">${t('readOriginal')}</a></p>` : ''}
                </div>
                ${readerReactionHtml}
                <div class="tp-note-reader-comments">${inlineNoteCommentsHtml}</div>
              </div>
            </div>`
      : `
            <div class="essay-reader-grid${tocItems.length === 0 ? ' is-no-toc' : ''}">
              <div class="essay-reader-main">
                <header id="essay-top" class="essay-life-header">
                  <div class="essay-header-copy"><h1 class="serif-heading essay-title">${escapeHtml(art.title)}</h1>
                <div class="card-meta-row essay-byline">
                  ${renderUserAvatarHtml({ handle: art.userHandle, name: bylineDisplay, avatarUrl: author?.avatarUrl, href: authorPath, ariaLabel: authorDisplay })}
                  <strong><a href="${authorPath}" style="color:var(--tp-ink);">${escapeHtml(bylineDisplay)}${bylineSrHtml}</a></strong>
                  <span>${t('articleByline', { date: escapeHtml(formatArticleDate(art.publishedAt)), minutes: estimateReadingMinutes(art) })}</span>
                  ${privateBadgeHtml}${renderNsfwBadgeHtml(artNsfw)}
                  ${primaryWork ? `<a href="/works/${encodeURIComponent(primaryWork.id)}" class="pill">${t('linkedWork', { title: escapeHtml(workCleanTitle) })}<span class="sr-only"> ${escapeHtml(workFullTitle)}${hideLinkedNsfwCover && isWorkNsfw(primaryWork) ? '' : ` ${escapeHtml(workCoverSrc)}`}</span></a>` : ''}
                </div>
                  </div>
                </header>
                <div class="essay-body" data-essay-body>
                  ${!primaryWork || ['title_only', 'summary'].includes(art.displayMode) || hasInlineWorkCard ? '' : `<div class="essay-work-card">${embedCard}</div>`}
                  ${articleBodyHtml}
                  ${['title_only', 'summary'].includes(art.displayMode) && externalUrl ? `<p><a href="${escapeHtml(externalUrl)}" class="pill is-active" target="_blank" rel="noopener noreferrer">${t('readOriginal')}</a></p>` : ''}
                </div>
                ${renderArticleTocMobile(tocItems)}
                ${readerReactionHtml}
                ${authorCardHtml}
                ${!art.allowComments ? renderInlineComments(false, [], { type: 'article', id: art.id }, { viewerHandle, ownerHandle: art.userHandle }) : ''}
              </div>
              ${renderArticleTocSidebar(tocItems, art.id, art.comments.length, art.allowComments)}
            </div>`;

    const effectiveTab: 'article' | 'comments' =
      art.allowComments && activeTab === 'comments' ? 'comments' : 'article';

    const commentsContextExcerpt = art.displayMode === 'title_only'
      ? ''
      : isTitleless
        ? deriveNoteExcerpt(art, 180)
        : (art.summary || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    const commentsContextCardHtml = `
      <aside class="tp-comments-context-card" data-comments-context-card aria-label="${escapeHtml(t('wave2.replyingToContext'))}">
        <div class="tp-comments-ctx-top">
          <div class="tp-comments-ctx-author">
            ${renderUserAvatarHtml({ handle: art.userHandle, name: authorDisplay, avatarUrl: author?.avatarUrl, href: authorPath, ariaLabel: authorDisplay })}
            <div class="tp-comments-ctx-meta">
              <a href="${authorPath}" class="tp-comments-ctx-name"><strong>${escapeHtml(authorDisplay)}</strong></a>
              <time class="tp-comments-ctx-date">${escapeHtml(formatArticleDate(art.publishedAt))}</time>
            </div>
          </div>
          <a href="/articles/${encodeURIComponent(art.id)}?tab=article" class="pill tp-comments-ctx-back" data-np-tab-btn="article">${escapeHtml(isTitleless ? t('wave2.backToFullNote') : t('wave2.backToFullArticle'))}</a>
        </div>
        ${isTitleless
          ? `<p class="tp-comments-ctx-excerpt">${renderReviewInlineHtml(commentsContextExcerpt)}</p>`
          : `<h2 class="serif-heading tp-comments-ctx-title"><a href="/articles/${encodeURIComponent(art.id)}?tab=article" data-np-tab-btn="article">${escapeHtml(art.title)}</a></h2>${commentsContextExcerpt ? `<p class="tp-comments-ctx-excerpt">${renderReviewInlineHtml(commentsContextExcerpt)}</p>` : ''}`}
        ${linkedWorks.length > 0 ? `<div class="tp-note-works-row tp-comments-ctx-works">${linkedWorks.map(w => {
          const wFull = localizedWorkTitle(w);
          const wClean = cleanWorkTitle(wFull);
          return `<a href="/works/${encodeURIComponent(w.id)}" class="pill tp-note-work-pill">${escapeHtml(wClean)}<span class="sr-only"> ${escapeHtml(wFull)}</span></a>`;
        }).join('')}</div>` : ''}
      </aside>`;

    const bodyHtml = `
      <article class="essay-reader-shell${isTitleless ? ' is-note-reader-shell' : ''}" lang="${escapeHtml(art.language)}" data-np-tabs-root>
        <div class="np-profile-panels">
          <div data-np-tab-panel="article" style="${effectiveTab === 'article' ? '' : 'display:none;'}">
            ${actionsBarHtml}
            ${articleTabContentHtml}
          </div>
          ${art.allowComments ? `<div data-np-tab-panel="comments" style="${effectiveTab === 'comments' ? '' : 'display:none;'}">
            ${commentsContextCardHtml}
            ${renderInlineComments(art.allowComments, art.comments, { type: 'article', id: art.id }, { viewerHandle, ownerHandle: art.userHandle, fullArticleThread: true, viewerCanPublish })}
          </div>` : ''}
        </div>
      </article>
      ${viewerHandle === art.userHandle ? renderEditConfirmDialog() : ''}
    `;

    const customSpaceTabs: CustomSpaceTabItem[] = art.allowComments
      ? [
          {
            id: 'article',
            label: t('reader.pillPost'),
            href: `/articles/${encodeURIComponent(art.id)}?tab=article`,
            active: effectiveTab === 'article',
            role: 'tab',
            ariaSelected: effectiveTab === 'article',
          },
          {
            id: 'comments',
            label: t('reader.pillReplies'),
            badge: art.comments.length > 0 ? art.comments.length : undefined,
            href: `/articles/${encodeURIComponent(art.id)}?tab=comments`,
            active: effectiveTab === 'comments',
            role: 'tab',
            ariaSelected: effectiveTab === 'comments',
          },
        ]
      : [];

    return renderPageLayout({
      title: pageTitle,
      activeNav: 'study',
      activeProfileTab: 'blog',
      studyHandle: art.userHandle,
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      og: buildArticleOpenGraph({ origin: vm.ogOrigin || siteOrigin, article: art, primaryWork, author }),
      customSpaceTabs,
      customSpaceTabsLabel: pageTitle,
    });
  });
}
