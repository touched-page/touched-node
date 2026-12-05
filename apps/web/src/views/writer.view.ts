import { type WorkCategory, escapeHtml, generateWorkCardHtml, normalizeCategory, normalizeRating, normalizeStatus } from '@touched/widgets';
import type { DemoUserStudy, DemoWork } from '../data.js';
import { t, getRatingSemanticLabel, getCategoryBadgeLabel, renderWorkCardMarkup, localizedPersonName, localizedWorkTitle, localizedCreator, cleanWorkTitle, cleanPersonName, renderUserAvatarHtml, withDisplayContext } from '../i18n.js';
import { isWorkNsfw, renderNsfwBadgeHtml, shouldBlurNsfwCover } from '../utils/nsfw.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import { POST_MARKDOWN_MAX, POST_TITLE_MAX, REVIEW_NOTE_MAX_WEIGHT, STATUS_TEXT_MAX, URL_MAX } from '../utils/limits.js';
import { renderArticleMarkdownHtml } from './cards.view.js';
import { renderEditConfirmDialog } from './work-edit.view.js';
import { renderUnpublishedInlineNoticeHtml } from './work-editor-workspace.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';
import { filterPublicSourceRefs } from '../utils/verified-sources.js';
import { renderWorkCoverImg, resolveWorkCoverUrl } from './work-cover.js';

export { renderArticleReaderPage, type ArticleReaderViewModel } from './article-reader.js';
export interface WriterPageViewModel {
  display: RenderDisplayContext;
  authorStudy: DemoUserStudy;
  works: Record<string, DemoWork>;
  workId: string;
  draft?: Record<string, unknown>;
  error?: string;
  siteOrigin: string;
}

export function renderWriterPage(vm: WriterPageViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { authorStudy, works, workId, draft = {}, error = '', siteOrigin } = vm;
    const authorHandle = authorStudy.handle;
    const authorDisplay = cleanPersonName(localizedPersonName(authorStudy.displayName, authorHandle));
    const studyStates = authorStudy.states;
    const snippetFor = (item: DemoWork) => {
      const verifiedRefs = filterPublicSourceRefs(item.sourceRefs);
      return generateWorkCardHtml({
        workUrl: verifiedRefs[0]?.canonicalUrl || `${siteOrigin}/works/${item.id}`,
        sources: verifiedRefs.filter(sr => sr.canonicalUrl).map(sr => ({ namespace: sr.namespace, label: sr.label, url: sr.canonicalUrl })),
        workTitle: localizedWorkTitle(item),
        category: item.category, rating: 5, status: 'done', note: studyStates.find(st => st.workId === item.id)?.summaryNote || '',
      });
    };
    const content = typeof draft.contentMarkdown === 'string' ? draft.contentMarkdown : workId && works[workId] ? snippetFor(works[workId]) : '';
    const title = typeof draft.title === 'string' ? draft.title : '';
    const articleId = typeof draft.articleId === 'string' ? draft.articleId : '';
    const isEditing = Boolean(articleId);
    const linkedWorkNsfw = Boolean(workId && isWorkNsfw(works[workId]));
    const initialIsNsfw = draft.isNsfw === true;
    const dedupedWorks = Object.values(works)
      .filter(item => !(item.id === 'dune-part-two' && works['cowboy-bebop'] && item.id !== workId))
      .sort((a, b) => Number(studyStates.some(s => s.workId === b.id)) - Number(studyStates.some(s => s.workId === a.id)));
    const workOptionsHtml = dedupedWorks
      .map(item => `<option value="${escapeHtml(item.id)}" data-work-card="${escapeHtml(snippetFor(item))}" ${item.id === workId ? 'selected' : ''}>${escapeHtml(cleanWorkTitle(localizedWorkTitle(item)))}</option>`)
      .join('');
    const workPickerGridHtml = dedupedWorks.map(item => {
      const fullTitle = localizedWorkTitle(item);
      const cleanTitle = cleanWorkTitle(fullTitle);
      const st = studyStates.find(s => s.workId === item.id);
      const itemNsfw = isWorkNsfw(item);
      const tierLabel = st?.rating ? getRatingSemanticLabel(st.rating) : '';
      const fullCreator = item.creatorText ? localizedCreator(item) : '';
      const creator = fullCreator ? fullCreator.replace(/\s*[（(][^）)]*[）)]/g, '').trim() : '';
      return `<button type="button" class="tp-work-picker-item ${item.id === workId ? 'is-selected' : ''}" data-pick-work-id="${escapeHtml(item.id)}" data-work-nsfw="${itemNsfw}" data-work-category="${escapeHtml(item.category)}" data-work-search="${escapeHtml(`${cleanTitle} ${fullTitle} ${getAllWorkTitleAliases(item).join(' ')} ${fullCreator} ${(st?.tags || []).join(' ')}`.toLowerCase())}">
        <span class="tp-work-picker-thumb-wrap${itemNsfw && shouldBlurNsfwCover() ? ' is-nsfw-thumb-blurred' : ''}">${renderWorkCoverImg({ coverUrl: st?.customCoverUrl || item.coverUrl, fallbackTitle: cleanTitle, fallbackCategory: item.category, alt: '', className: 'tp-work-picker-thumb', loading: 'lazy', isNsfw: itemNsfw })}</span>
        <div class="tp-work-picker-meta">
          <div class="tp-work-picker-title-row">
            <strong class="tp-work-picker-title">${escapeHtml(cleanTitle)}</strong>
            ${renderNsfwBadgeHtml(itemNsfw)}
            ${tierLabel ? `<span class="badge-mono tp-work-picker-tier">${escapeHtml(tierLabel)}</span>` : ''}
          </div>
          <span class="tp-work-picker-sub">${escapeHtml(getCategoryBadgeLabel(item.category, item.subtype))}${creator ? ` · ${escapeHtml(creator)}` : ''}</span>
        </div>
      </button>`;
    }).join('');
    const proseCount = content.replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, '').replace(/<script\b[^>]*\bsrc=["'][^"']*\/widgets\.js["'][^>]*>\s*<\/script\s*>/gi, '').replace(/[#>*`~\-\s]+/g, '').length;
    const readMins = Math.max(1, Math.ceil(proseCount / 400));
    const wordCountInitial = proseCount > 0 ? `${proseCount} ${t('writer.chars')} · ${readMins} ${t('minRead')}` : `0 ${t('writer.chars')}`;
    const bodyHtml = `<article class="essay-reader-shell tp-live-writer-shell is-live-mode" data-writer-shell>
        <div class="essay-reader-actions tp-writer-header">
          <div class="tp-writer-header-left">
            <h1 class="serif-heading sr-only">${t('writePost')}${workId ? ' · 一、初遇时的印象' : ''}</h1>
            <a href="/@${escapeHtml(authorHandle)}?tab=blog" class="tp-link-muted">← ${t('myBlog')}</a>
            <span class="tp-sep" aria-hidden="true">·</span>
            <span id="blog-live-wordcount" class="badge-mono tp-writer-wordcount" data-chars-unit="${escapeHtml(t('writer.chars'))}" data-min-read-unit="${escapeHtml(t('minRead'))}" aria-live="polite">${wordCountInitial}</span>
            <p id="blog-preview-status" role="status" class="tp-writer-status-inline"></p>
          </div>
          <div class="pill-bar">
            <div class="tp-segmented-control tp-writer-mode-switch" role="tablist" aria-label="${t('livePreview')}">
              <button type="button" class="tp-seg-btn is-active" data-writer-mode="live" aria-pressed="true"><span>${t('writer.liveEdit')}<span class="sr-only"> ${t('preview')}</span></span></button>
              <button type="button" class="tp-seg-btn" data-writer-mode="source" aria-pressed="false"><span>Markdown</span></button>
            </div>
            <button type="submit" form="blog-publish-form" class="tp-btn-solid tp-btn-sm">${isEditing ? t('writer.saveUpdate') : t('publishArticle')}</button>
          </div>
        </div>
        <div id="blog-draft-restore-bar" class="tp-draft-restore-bar" hidden>
          <span class="tp-meta-text">${t('writer.draftFound')}</span>
          <div class="pill-bar">
            <button type="button" class="tp-btn-solid" data-restore-draft>${t('writer.restoreDraft')}</button>
            <button type="button" class="tp-btn-outline" data-discard-draft>${t('writer.discardDraft')}</button>
          </div>
        </div>
        ${error ? `<p role="alert" class="tp-writer-alert">${escapeHtml(error)}</p>` : ''}
        <section aria-label="${t('composeArticle')}" class="tp-live-writer-surface">
          <form method="POST" action="/write/publish" id="blog-publish-form" class="tp-live-writer-form">
            <input type="hidden" name="articleId" id="blog-article-id" value="${escapeHtml(articleId)}" />
            <header class="essay-life-header tp-writer-essay-header">
              <div class="essay-header-copy">
                <label for="blog-title-editor" class="sr-only">${t('articleTitle')}</label>
                <input name="title" id="blog-title-editor" required maxlength="${POST_TITLE_MAX}" value="${escapeHtml(title)}" placeholder="${t('articleTitleHint')}" class="tp-input serif-heading essay-title tp-live-title-input" />
                <h1 id="blog-preview-title" class="serif-heading essay-title sr-only">${escapeHtml(title || t('untitledPost'))}</h1>
                <div class="card-meta-row essay-byline tp-writer-byline">
                  ${renderUserAvatarHtml({ handle: authorHandle, name: authorDisplay, avatarUrl: authorStudy.avatarUrl })}
                  <strong>${escapeHtml(authorDisplay)}</strong>
                  ${workId && works[workId] ? `<span class="badge-mono tp-writer-linked-work" data-writer-linked-work="${escapeHtml(workId)}">${t('linkedWork', { title: escapeHtml(cleanWorkTitle(localizedWorkTitle(works[workId]))) })}</span>` : ''}
                  <label class="sr-only" for="blog-work-selector">${t('primaryWork')}</label>
                  <select name="workId" id="blog-work-selector" class="sr-only" tabindex="-1">
                    <option value="" ${!workId ? 'selected' : ''}>${t('lifeEssay')}</option>
                    ${workOptionsHtml}
                  </select>
                </div>
              </div>
            </header>

            <div class="tp-live-toolbar" role="toolbar" aria-label="${t('body')}">
              <div class="tp-live-cmd-group">
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="h2" title="H2" aria-label="H2"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="h3" title="H3" aria-label="H3"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2"/><path d="M17 17.5c2 1.5 4 .3 4-1.5a2 2 0 0 0-2-2"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="bold" title="Bold" aria-label="Bold"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="italic" title="Italic" aria-label="Italic"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="quote" title="Quote" aria-label="Quote"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="code" title="Code" aria-label="Code"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="ul" title="List" aria-label="List"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="hr" title="Divider" aria-label="Divider"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="12" x2="21" y2="12"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-spoiler-insert="writer" title="${escapeHtml(t('spoiler.toolbarLabel'))}" aria-label="${escapeHtml(t('spoiler.toolbarLabel'))}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-sticker-picker-trigger data-sticker-target="writer" aria-haspopup="dialog" aria-expanded="false" title="${escapeHtml(t('stickers.pickerTrigger'))}" aria-label="${escapeHtml(t('stickers.pickerTrigger'))}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg></button>
              </div>
              <div class="blog-writer-card-insert">
                <select id="blog-card-picker" aria-label="${t('pickCardWork')}" class="sr-only" tabindex="-1">${workOptionsHtml}</select>
                <button type="button" class="tp-btn-outline tp-btn-sm" data-open-work-picker="insert" data-insert-work-card>${t('insertWorkCard')}</button>
              </div>
            </div>

            <div class="tp-writer-canvas-stage" aria-label="${t('livePreview')}">
              <div id="blog-live-preview" class="essay-body tp-live-canvas" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${t('body')}" data-placeholder="${escapeHtml(t('body'))}" data-live-editor>${renderArticleMarkdownHtml(content, works)}</div>
              <div id="blog-bubble-menu" class="tp-bubble-menu" role="toolbar" aria-label="${t('body')}" hidden>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="bold" title="Bold" aria-label="Bold"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="italic" title="Italic" aria-label="Italic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="code" title="Code" aria-label="Code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></button>
                <span class="tp-bubble-sep" aria-hidden="true"></span>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="h2" title="H2" aria-label="H2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1"/></svg></button>
                <button type="button" class="tp-live-cmd-btn" data-live-cmd="quote" title="Quote" aria-label="Quote"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg></button>
              </div>
              <div id="blog-slash-menu" class="tp-slash-menu" role="menu" hidden>
                <button type="button" class="tp-slash-item" role="menuitem" data-slash-cmd="h2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1"/></svg><span>二级标题</span></button>
                <button type="button" class="tp-slash-item" role="menuitem" data-slash-cmd="quote"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg><span>引用</span></button>
                <button type="button" class="tp-slash-item" role="menuitem" data-slash-cmd="ul"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg><span>列表</span></button>
                <button type="button" class="tp-slash-item" role="menuitem" data-slash-cmd="code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg><span>代码块</span></button>
                <button type="button" class="tp-slash-item" role="menuitem" data-slash-cmd="work-card"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/></svg><span>作品卡片</span></button>
              </div>
              <div class="tp-source-pane">
                <label for="blog-markdown-editor" class="sr-only">${t('body')}</label>
                <textarea name="contentMarkdown" id="blog-markdown-editor" rows="16" required maxlength="${POST_MARKDOWN_MAX}" class="tp-textarea tp-source-textarea">${escapeHtml(content)}</textarea>
              </div>
            </div>

            <div class="tp-settings-group tp-writer-settings-group">
              <div class="tp-sec-bar">
                <h2 class="tp-sec-title">${t('writer.publishOptions')}</h2>
                <span class="tp-meta-text">${t('publicPostsRss', { feed: `<a href="/@${escapeHtml(authorHandle)}/rss.xml">RSS</a>` })}</span>
              </div>
              <div class="tp-setting-row">
                <div class="tp-setting-label">${t('writer.interactionPerms')}</div>
                <div class="tp-setting-control">
                  <div class="tp-control-grid-2">
                    <label class="tp-field-compact"><span>${t('reply')}</span><select name="allowComments" data-tp-select class="tp-input tp-input-sm"><option value="true">${t('allowReplies')}</option><option value="false" ${draft.allowComments === false ? 'selected' : ''}>${t('quietPost')}</option></select></label>
                    <label class="tp-field-compact"><span>${t('visibility')}</span><select name="visibility" data-tp-select class="tp-input tp-input-sm"><option value="public">${t('public')}</option><option value="private" ${draft.visibility === 'private' ? 'selected' : ''}>${t('private')}</option></select></label>
                  </div>
                  ${renderUnpublishedInlineNoticeHtml(vm.display.viewer?.canPublishPublicly)}
                </div>
              </div>
              <div class="tp-setting-row">
                <div class="tp-setting-label">${t('writer.displayAndLinks')}</div>
                <div class="tp-setting-control">
                  <div class="tp-control-grid-2">
                    <label class="tp-field-compact"><span>${t('displayMode')}</span><select name="displayMode" data-tp-select class="tp-input tp-input-sm">${[['full_text',t('fullText')],['summary',t('summary')],['title_only',t('titleOnly')]].map(([value,label]) => `<option value="${value}" ${draft.displayMode === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
                    <label class="tp-field-compact"><span>${t('originalUrl')}</span><input type="url" name="originalUrl" maxlength="${URL_MAX}" value="${escapeHtml(typeof draft.originalUrl === 'string' ? draft.originalUrl : '')}" placeholder="${t('hostHere')}" class="tp-input tp-input-sm" /></label>
                  </div>
                </div>
              </div>
              <div class="tp-setting-row tp-setting-row-last">
                <div class="tp-setting-label">NSFW</div>
                <div class="tp-setting-control tp-nsfw-editor-toggle">
                  <label class="tp-nsfw-check-label">
                    <input type="checkbox" name="isNsfw" value="true"${initialIsNsfw ? ' checked' : ''} data-writer-nsfw-toggle />
                    <span>${escapeHtml(t('nsfw.postToggleLabel'))}</span>
                  </label>
                  <p class="tp-nsfw-editor-hint">${escapeHtml(t('nsfw.postToggleHint'))}</p>
                  <p class="tp-nsfw-auto-suggest" data-writer-nsfw-suggest${linkedWorkNsfw && !isEditing ? '' : ' hidden'}>${escapeHtml(t('nsfw.postAutoSuggest'))}</p>
                </div>
              </div>
            </div>

            <div class="tp-writer-footer">
              <div class="pill-bar">
                <button type="submit" class="tp-btn-solid">${isEditing ? t('writer.saveUpdate') : t('publishArticle')}</button>
                <a href="/studio" class="tp-btn-outline">${t('switchToCards')}</a>
              </div>
              ${isEditing ? `<button type="submit" formaction="/articles/${encodeURIComponent(articleId)}/delete" formnovalidate class="tp-btn-outline pn-btn-danger" data-delete-article-btn="${escapeHtml(articleId)}" data-delete-title="${escapeHtml(title)}">${t('workEdit.deleteFootprintBtn')}</button>` : ''}
            </div>
          </form>
          ${isEditing ? renderEditConfirmDialog() : ''}
        </section>
        <dialog id="blog-work-picker-dialog" class="pn-modal-dialog tp-work-picker-dialog" aria-labelledby="blog-work-picker-title">
          <div class="pn-sheet-grabber" aria-hidden="true"></div>
          <div class="pn-modal-head">
            <h3 id="blog-work-picker-title" class="serif-heading pn-modal-title" data-work-picker-title>${t('pickCardWork')}</h3>
            <button type="button" class="pn-modal-close tp-close-btn tp-ctrl-xs" data-close-work-picker aria-label="${t('common.close')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
          <div class="tp-work-picker-controls">
            <label class="np-search-input-wrap tp-work-picker-search-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input type="search" class="np-search-input" data-work-picker-search placeholder="${t('library.searchByTitleOrTag')}" aria-label="${t('library.searchByTitleOrTag')}" />
            </label>
            <div class="tp-segmented-control tp-work-picker-cats" role="tablist">
              ${[['all', t('all')], ['game', t('games')], ['screen', t('screen')], ['book', t('books')], ['audio', t('audio')]].map(([cat, label], idx) => `<button type="button" class="tp-seg-btn ${idx === 0 ? 'is-active' : ''}" data-work-picker-cat="${cat}">${label}</button>`).join('')}
            </div>
          </div>
          <div class="tp-work-picker-grid" data-work-picker-list>
            ${workPickerGridHtml}
          </div>
        </dialog>
      </article>
      <script type="module" src="/tiptap-editor.js"></script>`;
    return renderPageLayout({
      title: t('composeArticle'), activeNav: 'write', activeProfileTab: 'blog', studyHandle: authorHandle, bodyHtml,
      locale: vm.display.locale, currentUser: vm.display.viewer, tierLabels: vm.display.tierLabels, avatars: vm.display.avatars,
      hideFooter: true,
    });
  });
}
export interface StudioParams {
  workId?: string;
  url?: string;
  status?: string;
  rating?: string;
  note?: string;
  statusText?: string;
  partContext?: string;
  visibility?: string;
  allowComments?: string;
}

export interface StudioPageViewModel {
  display: RenderDisplayContext;
  works: Record<string, DemoWork>;
  params: StudioParams;
  siteOrigin: string;
}

const normalizeStudioUrl = (raw?: string) => (raw || '').trim().split(/[?#]/)[0].replace(/\/+$/, '');

export function renderStudioResponse(input: {
  works: Record<string, DemoWork>;
  params: StudioParams;
  siteOrigin: string;
  display?: RenderDisplayContext;
}) {
  const compute = () => {
    const { works, params, siteOrigin } = input;
    const targetUrl = normalizeStudioUrl(params.url);
    const work =
      (params.workId ? works[params.workId] : undefined) ||
      (targetUrl
        ? Object.values(works).find((w) => w.sourceRefs.some((sr) => normalizeStudioUrl(sr.canonicalUrl) === targetUrl))
        : undefined) ||
      Object.values(works)[0];

    const unnamedTitle = t('unnamedWork');
    const verifiedStudioRefs = work ? filterPublicSourceRefs(work.sourceRefs) : [];
    const source = work
      ? (verifiedStudioRefs[0] ?? { canonicalUrl: `${siteOrigin}/works/${work.id}`, namespace: 'web', externalId: work.id })
      : { canonicalUrl: siteOrigin, namespace: 'web', externalId: '' };
    const workTitle = work ? localizedWorkTitle(work) : unnamedTitle;
    const isNsfw = isWorkNsfw(work);
    const resolvedCover = resolveWorkCoverUrl({
      coverUrl: work?.coverUrl,
      fallbackTitle: work ? cleanWorkTitle(localizedWorkTitle(work)) : unnamedTitle,
      fallbackCategory: work?.category,
      isNsfw,
    });
    const extracted = {
      rawUrl: source.canonicalUrl,
      canonicalUrl: source.canonicalUrl,
      namespace: source.namespace,
      externalId: source.externalId,
      extractedTitle: workTitle,
      extractedCategory: work ? work.category : 'book',
      extractedSubtype: work ? work.subtype : '',
      extractedCoverUrl: isNsfw ? resolvedCover.src : resolvedCover.rawUrl,
      partContext: '',
      extractionMethod: 'library',
    };
    const liveFetched = false;
    const category: WorkCategory = normalizeCategory(extracted.extractedCategory);
    const status = normalizeStatus(params.status);
    const rating = normalizeRating(params.rating ?? 5) ?? 5;
    const defaultNotes = [
      '一部对话和世界观都很扎实的侦探 RPG。',
      '一部對話和世界觀都很紮實的偵探 RPG。',
      '会話と世界観がしっかり作り込まれた探偵RPG。',
      '대화와 세계관이 탄탄하게 짜인 탐정 RPG.',
      'A detective RPG with sharp writing and memorable world-building.',
    ];
    const inputNote = params.note?.trim();
    const isDefaultSampleWork = Boolean(!params.workId && !targetUrl && work);
    const note = !inputNote || defaultNotes.includes(inputNote) ? (isDefaultSampleWork ? t('defaultNote') : '') : inputNote;
    const statusText = (params.statusText ?? params.partContext ?? (status && !['wish', 'doing', 'done', 'on_hold', 'dropped'].includes(status) ? status : '')).trim();
    const visibility = params.visibility === 'private' ? 'private' : 'public';
    const allowComments = params.allowComments !== 'false';
    const discussUrl = work ? `${siteOrigin}/works/${work.id}` : siteOrigin;
    const cardSources = work
      ? verifiedStudioRefs.filter(sr => sr.canonicalUrl).map(sr => ({ namespace: sr.namespace, label: sr.label, url: sr.canonicalUrl }))
      : undefined;
    const cardProps = {
      workUrl: extracted.canonicalUrl,
      sources: cardSources && cardSources.length > 0 ? cardSources : undefined,
      workTitle: extracted.extractedTitle || (work ? localizedWorkTitle(work) : unnamedTitle),
      category,
      subtype: extracted.extractedSubtype,
      coverUrl: extracted.extractedCoverUrl,
      rating,
      status,
      note,
      statusText,
      discussUrl,
    };
    const snippetHtml = generateWorkCardHtml(cardProps, { includeScript: true, origin: siteOrigin });
    const liveCardHtml = renderWorkCardMarkup({ ...cardProps, isNsfw });
    return { extracted, liveFetched, cardProps, snippetHtml, liveCardHtml, visibility, allowComments };
  };
  return input.display ? withDisplayContext(input.display, compute) : compute();
}

export function renderStudioPage(vm: StudioPageViewModel): string {
  return withDisplayContext(vm.display, () => {
    const result = renderStudioResponse({ works: vm.works, params: vm.params, siteOrigin: vm.siteOrigin });
    const selectedWorkId = vm.params.workId;
    const studioWorks = Object.values(vm.works).filter(w => !(w.id === 'dune-part-two' && vm.works['cowboy-bebop'] && w.id !== selectedWorkId));

    const bodyHtml = `
      <div class="grid-2 tp-studio-grid">
        <section class="study-card" style="margin-bottom:0;" aria-label="${t('blogWorkCard')}">
          <h1 class="serif-heading" style="font-size:1.38rem;margin-bottom:0.85rem;">${t('generateCard')}</h1>
          <form method="GET" action="/studio" style="display:flex;flex-direction:column;gap:0.85rem;">
            <label class="tp-form-label">
              <span>${t('work')}</span>
              <select name="workId" data-tp-select class="tp-input">${studioWorks.map(w => `<option value="${escapeHtml(w.id)}" ${w.id === selectedWorkId ? 'selected' : ''}>${escapeHtml(cleanWorkTitle(localizedWorkTitle(w)))}</option>`).join('')}</select>
            </label>
            <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
              <label class="tp-form-label" style="flex:1;min-width:150px;">
                <span>${t('freeStatus')}<span class="sr-only">（自由填写）</span></span>
                <input name="statusText" maxlength="${STATUS_TEXT_MAX}" class="tp-input" value="${escapeHtml(result.cardProps.statusText)}" />
              </label>
              <label class="tp-form-label" style="flex:1;min-width:150px;">
                <span>${t('rating')}</span>
                <select name="rating" data-tp-select class="tp-input">
                  <option value="5" ${result.cardProps.rating === 5 ? 'selected' : ''}>${escapeHtml(getRatingSemanticLabel(5)!)}</option>
                  <option value="4" ${result.cardProps.rating === 4 ? 'selected' : ''}>${escapeHtml(getRatingSemanticLabel(4)!)}</option>
                  <option value="3" ${result.cardProps.rating === 3 ? 'selected' : ''}>${escapeHtml(getRatingSemanticLabel(3)!)}</option>
                  <option value="2" ${result.cardProps.rating === 2 ? 'selected' : ''}>${escapeHtml(getRatingSemanticLabel(2)!)}</option>
                  <option value="1" ${result.cardProps.rating === 1 ? 'selected' : ''}>${escapeHtml(getRatingSemanticLabel(1)!)}</option>
                </select>
              </label>
            </div>
            <label class="tp-form-label">
              <span>${t('shortReviews')}</span>
              <textarea name="note" rows="2" maxlength="${REVIEW_NOTE_MAX_WEIGHT}" class="tp-textarea">${escapeHtml(result.cardProps.note ?? '')}</textarea>
            </label>
            <div style="display:flex;flex-wrap:wrap;gap:0.55rem;">
              <button type="submit" class="tp-btn-solid">${t('updateCard')}</button>
              <a href="/extension.zip" class="tp-btn-outline" download="touched-page-extension.zip">${t('downloadBrowserExtension')}</a>
            </div>
          </form>
          <div class="sr-only">
            <span>namespace: ${escapeHtml(result.extracted.namespace)}</span>
            <span>externalId: ${escapeHtml(result.extracted.externalId)}</span>
            <span>method: ${escapeHtml(result.extracted.extractionMethod)}</span>
          </div>
        </section>

        <section class="tp-studio-preview-col" aria-label="${t('cardEmbedPreview')}">
          <h2 class="serif-heading" style="font-size:1.1rem;margin-bottom:0.75rem;">${t('previewEmbed')}</h2>
          <div data-live-card-preview class="tp-studio-card-stage">
            ${result.liveCardHtml}
          </div>
          <div class="code-header-bar">
            <span style="font-size:0.8rem;color:var(--tp-ink-secondary);">${t('htmlSnippet')}</span>
            <button type="button" class="copy-btn" data-copy-target="studio-card-snippet">${t('copyHtml')}</button>
          </div>
          <pre class="code-snippet"><code id="studio-card-snippet" data-card-snippet>${escapeHtml(result.snippetHtml)}</code></pre>
        </section>
      </div>
    `;

    return renderPageLayout({
      title: t('cardMaker'),
      activeNav: 'studio',
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      hideFooter: true,
    });
  });
}
