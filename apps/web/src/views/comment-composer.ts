import { escapeHtml } from '@touched/widgets';
import { currentLocale, t } from '../i18n.js';
import { COMMENT_BODY_MAX } from '../utils/limits.js';

export interface ArticleCommentComposerTarget {
  type: 'work_state' | 'footprint' | 'article';
  id: string;
}

const ICON_ATTRS = 'width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

interface FormatterLabels {
  toolbar: string;
  bold: string;
  italic: string;
  heading: string;
  quote: string;
  code: string;
  link: string;
  list: string;
  strike: string;
}

const FORMATTER_LABELS: Record<string, FormatterLabels> = {
  'zh-CN': { toolbar: '格式工具栏', bold: '粗体', italic: '斜体', heading: '标题', quote: '引用', code: '代码', link: '链接', list: '列表', strike: '删除线' },
  'zh-TW': { toolbar: '格式工具列', bold: '粗體', italic: '斜體', heading: '標題', quote: '引用', code: '程式碼', link: '連結', list: '清單', strike: '刪除線' },
  en: { toolbar: 'Formatting toolbar', bold: 'Bold', italic: 'Italic', heading: 'Heading', quote: 'Quote', code: 'Code', link: 'Link', list: 'List', strike: 'Strikethrough' },
  ja: { toolbar: '書式ツールバー', bold: '太字', italic: '斜体', heading: '見出し', quote: '引用', code: 'コード', link: 'リンク', list: 'リスト', strike: '取り消し線' },
  ko: { toolbar: '서식 도구 모음', bold: '굵게', italic: '기울임꼴', heading: '제목', quote: '인용', code: '코드', link: '링크', list: '목록', strike: '취소선' },
};

function getFormatterLabels(): FormatterLabels {
  const loc = currentLocale();
  return FORMATTER_LABELS[loc] || FORMATTER_LABELS.en;
}

function renderToolbarHtml(): string {
  const lbl = getFormatterLabels();
  const spoilerLabel = escapeHtml(t('spoiler.toolbarLabel'));
  const stickerLabel = escapeHtml(t('stickers.pickerTrigger'));
  const mdBtn = (cmd: string, label: string, svgBody: string, extraAttrs = '') => {
    const safe = escapeHtml(label);
    return `<button type="button" data-comment-md="${cmd}"${extraAttrs} aria-pressed="false" title="${safe}" aria-label="${safe}"><svg ${ICON_ATTRS}>${svgBody}</svg></button>`;
  };
  return `<div class="tp-comment-md-toolbar" role="toolbar" aria-label="${escapeHtml(lbl.toolbar)}">` +
    mdBtn('bold', lbl.bold, '<path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>') +
    mdBtn('italic', lbl.italic, '<line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/>') +
    mdBtn('heading', lbl.heading, '<path d="M4 12h16"/><path d="M4 18V6"/><path d="M20 18V6"/>') +
    mdBtn('quote', lbl.quote, '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>') +
    mdBtn('code', lbl.code, '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>') +
    mdBtn('link', lbl.link, '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>') +
    mdBtn('list', lbl.list, '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>') +
    mdBtn('strike', lbl.strike, '<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/>') +
    mdBtn('spoiler', spoilerLabel, '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>', ' data-spoiler-insert') +
    `<button type="button" data-sticker-picker-trigger data-sticker-target="comment" aria-haspopup="dialog" aria-expanded="false" title="${stickerLabel}" aria-label="${stickerLabel}"><svg ${ICON_ATTRS}><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg></button>` +
    `</div>`;
}

function renderLinkBarHtml(): string {
  const placeholder = escapeHtml(t('comments.linkPlaceholder'));
  const applyLabel = escapeHtml(t('comments.applyLink'));
  const removeLabel = escapeHtml(t('comments.removeLink'));
  const cancelLabel = escapeHtml(t('common.cancel'));
  return `<div class="tp-comment-link-bar" data-comment-link-bar hidden>` +
    `<input type="url" class="tp-comment-link-input" data-comment-link-input placeholder="${placeholder}" aria-label="${placeholder}" autocomplete="off" spellcheck="false" />` +
    `<button type="button" class="tp-comment-link-action is-apply" data-comment-link-apply title="${applyLabel}" aria-label="${applyLabel}"><svg ${ICON_ATTRS}><polyline points="20 6 9 17 4 12"/></svg><span class="sr-only">${applyLabel}</span></button>` +
    `<button type="button" class="tp-comment-link-action is-remove" data-comment-link-remove hidden title="${removeLabel}" aria-label="${removeLabel}"><svg ${ICON_ATTRS}><path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/><line x1="2" y1="2" x2="22" y2="22"/></svg><span class="sr-only">${removeLabel}</span></button>` +
    `<button type="button" class="tp-comment-link-action is-cancel" data-comment-link-cancel title="${cancelLabel}" aria-label="${cancelLabel}"><svg ${ICON_ATTRS}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg><span class="sr-only">${cancelLabel}</span></button>` +
    `</div>`;
}

export function renderArticleCommentComposer(target?: ArticleCommentComposerTarget): string {
  const replyPlaceholder = t('comments.writePlaceholder');
  const liveLabel = escapeHtml(t('writer.liveEdit'));
  const replyingBarHtml = `<div class="comment-replying-bar" data-replying-bar hidden><span class="tp-replying-prefix">${t('comments.replyingToPrefix')}</span> <span class="comment-replying-label" data-replying-label></span></div>`;
  return `<form class="comment-reply-form tp-article-reply-form" data-inline-reply-form data-comment-composer data-comment-mode-state="live" data-target-type="${target?.type || 'article'}" data-target-id="${escapeHtml(target?.id || '')}" data-too-long-msg="${escapeHtml(t('comments.tooLong'))}" method="POST" action="#reply">
          ${replyingBarHtml}
          <div class="tp-comment-composer-box">
            <div class="tp-comment-composer-tools">
              ${renderToolbarHtml()}
            </div>
            ${renderLinkBarHtml()}
            <div class="tp-comment-live-stage comment-prose" data-comment-live-stage data-placeholder="${escapeHtml(replyPlaceholder)}" aria-label="${escapeHtml(t('writeAReply2'))}" hidden></div>
            <textarea name="content" data-comment-input rows="2" maxlength="${COMMENT_BODY_MAX}" class="tp-textarea comment-reply-input tp-article-reply-textarea" placeholder="${escapeHtml(replyPlaceholder)}" data-default-placeholder="${escapeHtml(replyPlaceholder)}" aria-label="${escapeHtml(t('writeAReply2'))}"></textarea>
            <div class="tp-article-reply-bar">
              <div class="tp-segmented-control tp-comment-mode-switch" role="group" aria-label="${escapeHtml(t('livePreview'))}">
                <button type="button" class="tp-seg-btn is-active" data-comment-mode="live" aria-pressed="true">${liveLabel}</button>
                <button type="button" class="tp-seg-btn" data-comment-mode="markdown" aria-pressed="false">Markdown</button>
              </div>
              <span class="tp-comment-char-count" data-comment-char-count>0 / ${COMMENT_BODY_MAX}</span>
              <div class="tp-comment-submit-group">
                <button type="button" class="tp-btn-ghost tp-btn-sm tp-comment-cancel-btn" data-replying-cancel>${t('common.cancel')}</button>
                <button type="submit" class="tp-btn-solid tp-btn-sm comment-reply-btn">${t('send')}</button>
              </div>
            </div>
          </div>
        </form>`;
}
