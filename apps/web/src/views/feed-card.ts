import { escapeHtml } from '@touched/widgets';

export const FEED_CARD_HEADLINE_CLASS = 'tp-feed-card-headline';
export const FEED_CARD_SUBLINE_CLASS = 'tp-feed-card-subline';
export const FEED_CARD_TITLE_CLASS = 'tp-feed-card-title';
export const FEED_CARD_BODY_CLASS = 'tp-feed-card-body';
export const FEED_CARD_FOOTER_CLASS = 'tp-feed-card-footer';

export interface FeedCardHeaderOptions {
  avatarHtml: string;
  headlineHtml: string;
  sublineHtml?: string;
  trailingHtml?: string;
  rowExtraClass?: string;
  headlineExtraClass?: string;
  sublineExtraClass?: string;
  hasReviewerAction?: boolean;
  hasCardMore?: boolean;
}

export interface FeedCardMediaBodyOptions {
  copyHtml: string;
  posterHtml?: string;
  mediaLayoutExtraClass?: string;
  footerHtml?: string;
  wrapClass?: string;
  wrapAttrs?: string;
}

export interface FeedCardArticleOptions {
  className: string;
  attrs: string;
  reasonHtml?: string;
  headerHtml: string;
  overlapHtml?: string;
  bodyHtml: string;
}

export function renderFeedCardAuthorLink(opts: {
  href: string;
  displayName: string;
  fullName: string;
}): string {
  return `<strong><a href="${escapeHtml(opts.href)}" class="tp-feed-author-link">${escapeHtml(opts.displayName)}<span class="sr-only"> ${escapeHtml(opts.fullName)}</span></a></strong>`;
}

export function renderFeedCardHeader(opts: FeedCardHeaderOptions): string {
  const rowCls = [
    'card-meta-row',
    opts.rowExtraClass,
    opts.hasReviewerAction ? 'has-reviewer-action' : '',
    opts.hasCardMore ? 'has-card-more' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const headlineCls = [FEED_CARD_HEADLINE_CLASS, opts.headlineExtraClass].filter(Boolean).join(' ');
  const sublineCls = [FEED_CARD_SUBLINE_CLASS, opts.sublineExtraClass].filter(Boolean).join(' ');
  return `<div class="${rowCls}">
        ${opts.avatarHtml}
        <div class="tp-card-meta-main">
          <div class="${headlineCls}">${opts.headlineHtml}</div>
          ${opts.sublineHtml ? `<div class="${sublineCls}">${opts.sublineHtml}</div>` : ''}
        </div>
        ${opts.trailingHtml || ''}
      </div>`;
}

export function renderFeedCardTitle(opts: {
  tag?: 'h3' | 'p';
  text: string;
  href?: string;
  external?: boolean;
  extraClass?: string;
  suffixHtml?: string;
}): string {
  const tag = opts.tag ?? 'p';
  const cls = [opts.extraClass, FEED_CARD_TITLE_CLASS].filter(Boolean).join(' ');
  const inner = opts.href
    ? `<a href="${escapeHtml(opts.href)}"${opts.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(opts.text)}</a>${opts.suffixHtml || ''}`
    : `${escapeHtml(opts.text)}${opts.suffixHtml || ''}`;
  return `<${tag} class="${cls}">${inner}</${tag}>`;
}

export function renderFeedCardMediaBody(opts: FeedCardMediaBodyOptions): string {
  const copyBlock = `<div class="feed-media-copy">${opts.copyHtml}</div>`;
  const mediaBlock = opts.posterHtml
    ? `<div class="feed-media-layout${opts.mediaLayoutExtraClass ? ` ${opts.mediaLayoutExtraClass}` : ''}">${opts.posterHtml}<div class="feed-media-main">${copyBlock}</div></div>`
    : copyBlock;
  const inner = `${mediaBlock}${opts.footerHtml || ''}`;
  return opts.wrapClass
    ? `<div class="${opts.wrapClass}"${opts.wrapAttrs || ''}>${inner}</div>`
    : inner;
}

export function renderFeedCardArticle(opts: FeedCardArticleOptions): string {
  return `<article class="${opts.className}"${opts.attrs}>
      ${opts.reasonHtml || ''}
      ${opts.headerHtml}
      ${opts.overlapHtml || ''}
      ${opts.bodyHtml}
    </article>`;
}
