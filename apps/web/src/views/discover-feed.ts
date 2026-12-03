import { escapeHtml } from '@touched/widgets';
import { discoverContentHref, discoverWorkHref } from '../utils/discover-links.js';
import {
  makeEditorialCoverDataUri,
  type DemoArticle,
  type DemoFootprint,
  type DemoWork,
  type DiscoverFollowingPerson,
  type DiscoverViewerWorkState,
} from '../data.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  formatWorkTitleRef,
  getRatingSemanticLabel,
  localeContext,
  localizedPersonName,
  localizedWorkTitle,
  workImageUrl,
  renderRatingStars,
  renderUserAvatarHtml,
  t,
  wrapWorkTitleHtml,
} from '../i18n.js';
import { buildNsfwCoverPresentation, isWorkNsfw } from '../utils/nsfw.js';
import { isVerifiedSourceRef } from '../utils/verified-sources.js';
import { formatEditorialDate, resolveFootprintBadges } from '../utils/format-editorial.js';
import { collectDedupWorkTitles, extractNormalizedSourceKeys } from '../utils/direct-node-dedup.js';
import { normalizeIsoTimestamp } from '../utils/touched-protocol.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';
import { renderArticleCard } from './cards.view.js';
import { renderCardReviewParts, renderReviewLikeFooter } from './review-display.js';

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function extractFeedDayKey(raw?: string): string {
  const iso = formatEditorialDate(raw);
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : '';
}

function toEpochMsAttr(raw?: string): string {
  const ms = Date.parse(normalizeIsoTimestamp(raw));
  return Number.isNaN(ms) ? '0' : String(ms);
}

export function formatFeedDayLabel(dayKey: string, nowDate = new Date()): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) return dayKey;
  const todayKey = nowDate.toISOString().slice(0, 10);
  const yesterday = new Date(nowDate.getTime() - 86_400_000);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  if (dayKey === todayKey) return t('feed.today');
  if (dayKey === yesterdayKey) return t('feed.yesterday');
  const [yRaw, mRaw, dRaw] = dayKey.split('-');
  const year = Number(yRaw);
  const month = Number(mRaw);
  const day = Number(dRaw);
  const sameYear = year === nowDate.getUTCFullYear();
  const locale = localeContext.getStore() || 'zh-CN';
  if (locale === 'en') {
    const mon = EN_MONTHS[month - 1] || mRaw;
    return sameYear ? `${mon} ${day}` : `${mon} ${day}, ${year}`;
  }
  if (locale === 'ko') {
    return sameYear ? `${month}월 ${day}일` : `${year}년 ${month}월 ${day}일`;
  }
  return sameYear ? `${month}月${day}日` : `${year}年${month}月${day}日`;
}

export function renderFeedDaySeparator(dayKey: string): string {
  if (!dayKey) return '';
  const label = formatFeedDayLabel(dayKey);
  return `<div class="tp-feed-day-sep" data-feed-day="${escapeHtml(dayKey)}" role="separator" aria-label="${escapeHtml(label)}"><span>${escapeHtml(label)}</span></div>`;
}

function renderFeedViewerSocialControls(opts: {
  workId: string;
  cleanTitle: string;
  authorHandle: string;
  viewerHandle: string | null;
  viewerState?: DiscoverViewerWorkState;
  localCollect?: { workId: string; inLibrary: boolean } | null;
}): { resonanceHtml: string; collectHtml: string } {
  const { workId, cleanTitle, authorHandle, viewerHandle, viewerState, localCollect } = opts;
  if (!viewerHandle || viewerHandle === authorHandle) {
    return { resonanceHtml: '', collectHtml: '' };
  }
  const inLib = localCollect?.inLibrary ?? Boolean(viewerState && viewerState.systemList !== 'archive');
  const collectWorkId = localCollect?.workId ?? workId;
  const viewerRating =
    viewerState?.rating && viewerState.rating >= 1 && viewerState.rating <= 5 ? viewerState.rating : undefined;
  const viewerTierLabel = viewerRating ? getRatingSemanticLabel(viewerRating) : undefined;
  const resonanceHtml =
    viewerRating && viewerTierLabel
      ? `<span class="tp-feed-resonance-chip" data-feed-resonance data-tier="${viewerRating}">${escapeHtml(t('feed.youAlsoRated', { tier: viewerTierLabel }))}</span>`
      : '';
  const collectHtml = localCollect === null ? '' : inLib
    ? `<span class="tp-feed-collected-tag" data-pn-collect-work="${escapeHtml(collectWorkId)}" data-collect-surface="feed" data-collect-title="${escapeHtml(cleanTitle)}" data-collected="true">✓ ${escapeHtml(t('feed.inLibrary'))}</span>`
    : `<button type="button" class="tp-feed-collect-btn" data-pn-collect-work="${escapeHtml(collectWorkId)}" data-collect-surface="feed" data-collect-title="${escapeHtml(cleanTitle)}" data-collected="false">${escapeHtml(t('feed.collect'))}</button>`;
  return { resonanceHtml, collectHtml };
}

export function renderSteamReviewCard(
  fp: DemoFootprint,
  worksMap: Record<string, DemoWork>,
  opts: {
    viewerHandle: string | null;
    viewerStatesByWorkId?: Record<string, DiscoverViewerWorkState>;
    returnTo: string;
    cloudContentBase?: string;
    localCollect?: { workId: string; inLibrary: boolean } | null;
    entryId?: string;
    reasonHtml?: string;
    muteMenuHtml?: string;
  },
): string {
  const tierLabel = fp.ratingAtLog ? getRatingSemanticLabel(fp.ratingAtLog) : undefined;
  const { statusText, showFallback } = resolveFootprintBadges(fp, tierLabel, t('saved4'));
  const work = worksMap[fp.workId];
  const fullTitle = localizedWorkTitle(work) || fp.workTitle;
  const cleanTitle = cleanWorkTitle(fullTitle);
  const coverUrl = work?.coverUrl || makeEditorialCoverDataUri(cleanTitle, (work?.category || fp.category).toUpperCase());
  const nsfw = isWorkNsfw(work);
  const nc = buildNsfwCoverPresentation(nsfw, { compact: true, revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
  const authorFullName = localizedPersonName(fp.userName, fp.userHandle);
  const authorDisplayName = cleanPersonName(authorFullName);
  const dayKey = extractFeedDayKey(fp.createdAt);
  const effectiveTierAttr = fp.ratingAtLog ? ` data-tier="${fp.ratingAtLog}"` : '';
  const workAliasesAttr = work ? ` data-work-aliases="${escapeHtml(getAllWorkTitleAliases(work).join(' '))}"` : '';
  const dedupSourceKeys = extractNormalizedSourceKeys([...(work?.sourceRefs ?? []), fp.sourceRef]).join(',');
  const dedupWorkNorm = collectDedupWorkTitles(work?.primaryTitle || fp.workTitle, work?.titlesI18n).join('|');
  const dedupAttrs = ` data-feed-author-handle="${escapeHtml(fp.userHandle.toLowerCase())}"${dedupSourceKeys ? ` data-feed-source-keys="${escapeHtml(dedupSourceKeys)}"` : ''}${dedupWorkNorm ? ` data-feed-work-norm="${escapeHtml(dedupWorkNorm)}"` : ''}`;
  const entryIdAttr = ` data-feed-entry-id="${escapeHtml(opts.entryId || `review:${fp.id}`)}"`;
  const workIdAttr = ` data-work-id="${escapeHtml(fp.workId)}"`;
  const bodyContent = (fp.content || '').trim();
  const viewerState = opts.viewerHandle ? opts.viewerStatesByWorkId?.[fp.workId] : undefined;
  const { resonanceHtml, collectHtml } = renderFeedViewerSocialControls({
    workId: fp.workId,
    cleanTitle,
    authorHandle: fp.userHandle,
    viewerHandle: opts.viewerHandle,
    viewerState,
    localCollect: opts.localCollect,
  });
  const workHref = escapeHtml(discoverWorkHref(fp.workId, opts.cloudContentBase, opts.localCollect?.workId));
  const authorHref = escapeHtml(discoverContentHref('/@', fp.userHandle, opts.cloudContentBase));
  const workSr = cleanTitle !== fullTitle ? `<span class="sr-only"> ${escapeHtml(fullTitle)}</span>` : '';
  const workLinkHtml = `<a href="${workHref}" class="tp-feed-work-link">${wrapWorkTitleHtml(escapeHtml(cleanTitle), workSr)}</a>`;
  const reasonHtml = opts.reasonHtml || '';
  const muteMenuHtml = opts.muteMenuHtml || '';

  const sourceRefAttr = isVerifiedSourceRef(fp.sourceRef)
    ? ` data-source-ref="${escapeHtml(`${fp.sourceRef.label} · ${fp.sourceRef.externalId}`)}"`
    : '';
  if (!bodyContent) {
    const ratedSentence = escapeHtml(t('feed.ratedWork', { work: '__WORK__' })).replace('__WORK__', workLinkHtml);
    const likeFooterHtml = renderReviewLikeFooter({
      stateId: fp.id,
      likeCount: fp.likeCount,
      viewerLiked: fp.viewerLiked,
      viewerHandle: opts.viewerHandle,
      returnTo: opts.returnTo,
      readOnlyLikes: Boolean(opts.cloudContentBase),
    });
    return `
      <article class="study-card tp-feed-micro-card" data-feed-kind="review" data-feed-compact="true"${entryIdAttr}${workIdAttr}${dedupAttrs} data-feed-ts="${toEpochMsAttr(fp.createdAt)}" data-feed-day="${escapeHtml(dayKey)}" data-lang="${escapeHtml(fp.language)}" data-review-id="${escapeHtml(fp.id)}" data-footprint-id="${escapeHtml(fp.id)}" data-author-handle="${escapeHtml(fp.userHandle)}"${effectiveTierAttr}${workAliasesAttr}${sourceRefAttr}>
        ${reasonHtml}
        <a href="${workHref}" class="tp-micro-poster${nc.wrapClass}"${nc.wrapAttrs}${nc.blurred ? '' : ' aria-hidden="true"'}>
          <img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(coverUrl, nsfw))}" alt="" loading="lazy"${nc.imgAttrs} />${nc.veilHtml}
        </a>
        <div class="tp-micro-main">
          <div class="tp-micro-headline">
            <div class="tp-micro-headline-main">
              ${renderUserAvatarHtml({ handle: fp.userHandle, name: authorFullName, className: 'author-avatar tp-micro-avatar' })}
              <div class="tp-micro-copy">
                <strong><a href="${authorHref}" class="tp-feed-author-link">${escapeHtml(authorDisplayName)}<span class="sr-only"> ${escapeHtml(authorFullName)}</span></a></strong>
                <span class="tp-feed-action-verb">${ratedSentence}</span>${fp.ratingAtLog ? renderRatingStars(fp.ratingAtLog) : ''}${statusText ? `<span class="badge-mono badge-accent">${escapeHtml(statusText)}</span>` : showFallback ? `<span class="badge-mono badge-accent">${escapeHtml(t('saved4'))}</span>` : ''}
              </div>
            </div>
            ${muteMenuHtml}
          </div>
          <div class="tp-micro-footer">
            <div class="tp-micro-footer-left">
              <time class="tp-feed-time">${escapeHtml(formatEditorialDate(fp.createdAt))}</time>
              ${likeFooterHtml}
              ${resonanceHtml}
            </div>
            ${collectHtml ? `<div class="tp-micro-footer-right">${collectHtml}</div>` : ''}
          </div>
        </div>
      </article>`;
  }

  const reviewParts = renderCardReviewParts(bodyContent);
  const expandWrapCls = reviewParts.hasExpandableBody
    ? reviewParts.isTruncatedLead
      ? 'tp-card-expand-wrap is-truncated-lead'
      : 'tp-card-expand-wrap'
    : 'tp-card-expand-wrap';
  const expandRootAttr = reviewParts.hasExpandableBody ? ' data-review-expand-root' : '';
  const likeFooterHtml = renderReviewLikeFooter({
    stateId: fp.id,
    likeCount: fp.likeCount,
    viewerLiked: fp.viewerLiked,
    viewerHandle: opts.viewerHandle,
    returnTo: opts.returnTo,
    readOnlyLikes: Boolean(opts.cloudContentBase),
    expandBtnHtml: reviewParts.expandBtnHtml,
    extraLeftHtml: resonanceHtml,
    extraRightHtml: collectHtml,
  });

  return `
    <article class="study-card tp-steam-review-card" data-feed-kind="review"${entryIdAttr}${workIdAttr}${dedupAttrs} data-feed-ts="${toEpochMsAttr(fp.createdAt)}" data-feed-day="${escapeHtml(dayKey)}" data-lang="${escapeHtml(fp.language)}" data-review-id="${escapeHtml(fp.id)}" data-footprint-id="${escapeHtml(fp.id)}" data-author-handle="${escapeHtml(fp.userHandle)}"${effectiveTierAttr}${workAliasesAttr}${sourceRefAttr}>
      ${reasonHtml}
      <div class="card-meta-row tp-steam-meta-row${muteMenuHtml ? ' has-card-more' : ''}">
        ${renderUserAvatarHtml({ handle: fp.userHandle, name: authorFullName })}
        <div class="tp-card-meta-main">
          <div class="tp-feed-action-headline">
            <strong><a href="${authorHref}" class="tp-feed-author-link">${escapeHtml(authorDisplayName)}<span class="sr-only"> ${escapeHtml(authorFullName)}</span></a></strong>
            <span class="tp-feed-action-verb">${escapeHtml(t('feed.reviewedWork'))}</span>
            ${workLinkHtml}
          </div>
          <div class="tp-feed-review-subline">
            <div class="tp-feed-review-rating-date">
              ${fp.ratingAtLog ? renderRatingStars(fp.ratingAtLog) : ''}
              <time class="tp-feed-time">${escapeHtml(formatEditorialDate(fp.createdAt))}</time>
            </div>
            ${statusText ? `<span class="badge-mono badge-accent">${escapeHtml(statusText)}</span>` : showFallback ? `<span class="badge-mono badge-accent">${escapeHtml(t('saved4'))}</span>` : ''}
          </div>
        </div>
        ${muteMenuHtml}
      </div>
      <div class="${expandWrapCls}"${expandRootAttr}>
        <div class="feed-media-layout">
          <div class="feed-media-main">
            <div class="feed-media-copy">
              ${reviewParts.bodyHtml}
            </div>
          </div>
          <a href="${workHref}" class="feed-mini-poster${nc.wrapClass}"${nc.wrapAttrs}${nc.blurred ? '' : ' aria-hidden="true"'}>
            <img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(coverUrl, nsfw))}" alt="" loading="lazy"${nc.imgAttrs} />${nc.veilHtml}
          </a>
        </div>
        ${likeFooterHtml}
      </div>
    </article>`;
}

export function renderSteamActivityStream(opts: {
  reviews: DemoFootprint[];
  posts: DemoArticle[];
  works: Record<string, DemoWork>;
  viewerHandle: string | null;
  viewerStatesByWorkId?: Record<string, DiscoverViewerWorkState>;
  tabName: 'latest' | 'following';
}): string {
  const { reviews, posts, works, viewerHandle, viewerStatesByWorkId, tabName } = opts;
  const returnTo = `/?tab=${tabName}`;
  const items = [
    ...reviews.map(review => ({
      date: review.createdAt,
      dayKey: extractFeedDayKey(review.createdAt),
      render: () => renderSteamReviewCard(review, works, { viewerHandle, viewerStatesByWorkId, returnTo }),
    })),
    ...posts.map(article => ({
      date: article.publishedAt,
      dayKey: extractFeedDayKey(article.publishedAt),
      render: () =>
        renderArticleCard(article, works, {
          viewerHandle,
          returnTo,
          steamActionHeadline: true,
          feedDay: extractFeedDayKey(article.publishedAt),
        }),
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  let lastDay = '';
  const parts: string[] = [];
  for (const item of items) {
    if (item.dayKey && item.dayKey !== lastDay) {
      parts.push(renderFeedDaySeparator(item.dayKey));
      lastDay = item.dayKey;
    }
    parts.push(item.render());
  }
  return parts.join('');
}

export function renderFollowingPeopleRailCard(opts: {
  people: DiscoverFollowingPerson[];
  followingCount: number;
  viewerHandle: string | null;
  works: Record<string, DemoWork>;
  visible: boolean;
}): string {
  const { people, followingCount, viewerHandle, works, visible } = opts;
  if (!viewerHandle || people.length === 0) return '';
  const rowsHtml = people
    .slice(0, 6)
    .map(person => {
      const fullName = localizedPersonName(person.displayName, person.handle);
      const cleanName = cleanPersonName(fullName);
      let snippet = '';
      if (person.latestKind === 'review' && person.latestWorkTitle) {
        const w = person.latestWorkId ? works[person.latestWorkId] : undefined;
        const wTitle = cleanWorkTitle(localizedWorkTitle(w) || person.latestWorkTitle);
        const tierLbl = person.latestRating ? getRatingSemanticLabel(person.latestRating) : undefined;
        const base = t('feed.ratedSnippet', { title: wTitle });
        snippet = tierLbl ? `${base} · ${tierLbl}` : base;
      } else if (person.latestKind === 'article' && person.latestArticleTitle) {
        snippet = formatWorkTitleRef(person.latestArticleTitle);
      } else if (person.bio?.trim()) {
        snippet = person.bio.trim();
      } else {
        snippet = t('feed.noActivityYet');
      }
      return `<a href="/@${escapeHtml(person.handle)}" class="tp-rail-person-row" data-following-person="${escapeHtml(person.handle)}">
        ${renderUserAvatarHtml({ handle: person.handle, name: fullName, avatarUrl: person.avatarUrl, className: 'author-avatar tp-rail-person-avatar' })}
        <div class="tp-rail-person-meta">
          <div class="tp-rail-person-name-line">
            <strong class="tp-rail-person-name">${escapeHtml(cleanName)}</strong>
            <span class="tp-rail-person-handle">@${escapeHtml(person.handle)}</span>
          </div>
          <span class="tp-rail-person-snippet">${escapeHtml(snippet)}</span>
        </div>
      </a>`;
    })
    .join('');

  return `<section class="study-card tp-discover-following-card" data-following-people-card${visible ? '' : ' hidden'} aria-label="${escapeHtml(t('feed.followingCardTitle'))}">
    <div class="tp-rail-head">
      <h2 class="serif-heading tp-discover-rail-title">${escapeHtml(t('feed.followingCardTitle'))} <span class="tp-rail-count">(${Math.max(followingCount, people.length)})</span></h2>
      <a href="/@${escapeHtml(viewerHandle)}?tab=me&amp;dialog=following" class="tp-rail-manage-link">${escapeHtml(t('feed.manageFollowing'))} →</a>
    </div>
    <div class="tp-rail-people-list">${rowsHtml}</div>
  </section>`;
}
