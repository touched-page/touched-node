import { escapeHtml } from '@touched/widgets';
import { discoverContentHref, discoverWorkHref } from '../utils/discover-links.js';
import type {
  DemoArticle,
  DemoFootprint,
  DemoWork,
  DiscoverFollowingPerson,
  DiscoverViewerWorkState,
} from '../data.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  formatWorkTitleRef,
  getCategoryBadgeLabel,
  getRatingSemanticLabel,
  localeContext,
  localizedCreator,
  localizedPersonName,
  localizedWorkTitle,
  renderRatingStars,
  renderUserAvatarHtml,
  t,
  wrapWorkTitleHtml,
} from '../i18n.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { isVerifiedSourceRef } from '../utils/verified-sources.js';
import { formatEditorialDate, resolveFootprintBadges } from '../utils/format-editorial.js';
import { collectDedupWorkTitles, extractNormalizedSourceKeys } from '../utils/direct-node-dedup.js';
import { normalizeIsoTimestamp } from '../utils/touched-protocol.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';
import { estimateDiscoverReviewDensity } from '../utils/limits.js';
import { renderArticleCard } from './cards.view.js';
import {
  renderFeedCardArticle,
  renderFeedCardAuthorLink,
  renderFeedCardHeader,
  renderFeedCardMediaBody,
} from './feed-card.js';
import { renderCardReviewParts, renderReviewLikeFooter } from './review-display.js';
import { renderWorkCoverBox } from './work-cover.js';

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
    viewerState &&
    viewerState.systemList !== 'archive' &&
    viewerState.rating &&
    viewerState.rating >= 1 &&
    viewerState.rating <= 5
      ? viewerState.rating
      : undefined;
  const viewerTierLabel = viewerRating ? getRatingSemanticLabel(viewerRating) : undefined;
  const resonanceHtml =
    viewerRating && viewerTierLabel
      ? `<span class="tp-feed-resonance-chip" data-feed-resonance data-tier="${viewerRating}">${escapeHtml(t('feed.youAlsoRated', { tier: viewerTierLabel }))}</span>`
      : '';
  // Rating already implies library membership — never duplicate `[✓ 已在库中]` beside `[你也评为：XX]`.
  const collectHtml =
    resonanceHtml || localCollect === null
      ? ''
      : inLib
        ? `<span class="tp-feed-collected-tag" data-pn-collect-work="${escapeHtml(collectWorkId)}" data-collect-surface="feed" data-collect-title="${escapeHtml(cleanTitle)}" data-collected="true">✓ ${escapeHtml(t('feed.inLibrary'))}</span>`
        : `<button type="button" class="tp-feed-collect-btn" data-pn-collect-work="${escapeHtml(collectWorkId)}" data-collect-surface="feed" data-collect-title="${escapeHtml(cleanTitle)}" data-collected="false">${escapeHtml(t('feed.collect'))}</button>`;
  return { resonanceHtml, collectHtml };
}

function renderDiscoverReviewHeadlineAction(workLinkHtml: string, hasRating: boolean): string {
  if (!hasRating) {
    return `<span class="tp-feed-action-verb">${escapeHtml(t('feed.reviewedWork'))}</span>${workLinkHtml}`;
  }
  const [verbPrefix, ...rest] = t('feed.ratedWork', { work: '__WORK__' }).split('__WORK__');
  const verbSuffix = rest.join('');
  return `${verbPrefix ? `<span class="tp-feed-action-verb is-rated-prefix">${escapeHtml(verbPrefix)}</span>` : ''}${workLinkHtml}${verbSuffix ? `<span class="tp-feed-action-verb is-rated-suffix">${escapeHtml(verbSuffix)}</span>` : ''}`;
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
  const { statusText } = resolveFootprintBadges(fp, tierLabel);
  const work = worksMap[fp.workId];
  const fullTitle = localizedWorkTitle(work) || fp.workTitle;
  const cleanTitle = cleanWorkTitle(fullTitle);
  const nsfw = isWorkNsfw(work);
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
  const rawWorkHref = discoverWorkHref(fp.workId, opts.cloudContentBase, opts.localCollect?.workId);
  const workHref = escapeHtml(rawWorkHref);
  const rawAuthorHref = discoverContentHref('/@', fp.userHandle, opts.cloudContentBase);
  const authorHref = escapeHtml(rawAuthorHref);
  const workSr = cleanTitle !== fullTitle ? `<span class="sr-only"> ${escapeHtml(fullTitle)}</span>` : '';
  const isCjkQuoted = /^(zh|ja|ko)/i.test(localeContext.getStore() || 'zh-CN');
  const workLinkHtml = `<a href="${workHref}" class="tp-feed-work-link${isCjkQuoted ? ' is-cjk-quoted' : ''}">${wrapWorkTitleHtml(escapeHtml(cleanTitle), workSr)}</a>`;
  const reasonHtml = opts.reasonHtml || '';
  const muteMenuHtml = opts.muteMenuHtml || '';
  const renderFeedPoster = (wrapClass: string) =>
    renderWorkCoverBox({ tag: 'a', href: rawWorkHref, wrapClass, unblurredWrapAttrs: 'aria-hidden="true"', coverUrl: work?.coverUrl, fallbackTitle: cleanTitle, fallbackCategory: work?.category || fp.category, alt: '', loading: 'lazy', isNsfw: nsfw, compact: true });

  const sourceRefAttr = isVerifiedSourceRef(fp.sourceRef)
    ? ` data-source-ref="${escapeHtml(`${fp.sourceRef.label} · ${fp.sourceRef.externalId}`)}"`
    : '';
  const reviewParts = bodyContent
    ? renderCardReviewParts(bodyContent)
    : { bodyHtml: '', expandBtnHtml: '', hasExpandableBody: false, isTruncatedLead: false };
  const densityInfo = estimateDiscoverReviewDensity(bodyContent, Boolean(reviewParts.expandBtnHtml));

  const rightActionHtml = resonanceHtml || collectHtml;
  const headlineActionHtml = renderDiscoverReviewHeadlineAction(workLinkHtml, Boolean(fp.ratingAtLog));

  if (densityInfo.density !== 'full') {
    const isRatingOnly = densityInfo.density === 'rating';
    const posterVariant = isRatingOnly
      ? 'rating'
      : !densityInfo.hasBody && densityInfo.estimatedLines <= 1
        ? 'compact-1'
        : 'compact-2';
    const likeFooterHtml = renderReviewLikeFooter({
      stateId: fp.id,
      likeCount: fp.likeCount,
      viewerLiked: fp.viewerLiked,
      viewerHandle: opts.viewerHandle,
      returnTo: opts.returnTo,
      readOnlyLikes: Boolean(opts.cloudContentBase),
      feedCard: false,
    });
    const compactReviewHtml =
      !isRatingOnly && reviewParts.bodyHtml
        ? `<div class="compact-end-review">${reviewParts.bodyHtml}</div>`
        : '';
    const ratingMobMetaParts = isRatingOnly
      ? [
          getCategoryBadgeLabel(work?.category || fp.category, work?.subtype).trim(),
          work?.releaseYear && work.releaseYear > 0 ? String(work.releaseYear) : '',
          work ? localizedCreator(work).trim() : '',
        ].filter(Boolean)
      : [];
    const ratingMobMetaHtml =
      isRatingOnly && ratingMobMetaParts.length > 0
        ? `<div class="tp-rating-mob-meta"><a href="${workHref}" class="tp-rating-mob-meta-link">${escapeHtml(ratingMobMetaParts.join(' · '))}</a></div>`
        : '';
    return `
      <article class="study-card tp-feed-micro-card tp-compact-end-card is-density-${posterVariant}" data-feed-kind="review" data-feed-compact="true" data-feed-density="${densityInfo.density}" data-feed-lines="${densityInfo.estimatedLines}"${entryIdAttr}${workIdAttr}${dedupAttrs} data-feed-ts="${toEpochMsAttr(fp.createdAt)}" data-feed-day="${escapeHtml(dayKey)}" data-lang="${escapeHtml(fp.language)}" data-review-id="${escapeHtml(fp.id)}" data-footprint-id="${escapeHtml(fp.id)}" data-author-handle="${escapeHtml(fp.userHandle)}"${effectiveTierAttr}${workAliasesAttr}${sourceRefAttr}>
        ${reasonHtml}
        <div class="compact-end">
          <div class="tp-micro-main compact-end-main">
            <div class="tp-micro-headline">
              <div class="tp-micro-headline-main">
                ${renderUserAvatarHtml({ handle: fp.userHandle, name: authorFullName, className: 'author-avatar tp-micro-avatar', href: rawAuthorHref, ariaLabel: authorDisplayName })}
                <div class="tp-micro-copy"><strong><a href="${authorHref}" class="tp-feed-author-link">${escapeHtml(authorDisplayName)}<span class="sr-only"> ${escapeHtml(authorFullName)}</span></a></strong>${headlineActionHtml}${fp.ratingAtLog ? renderRatingStars(fp.ratingAtLog) : ''}${statusText ? `<span class="badge-mono badge-accent">${escapeHtml(statusText)}</span>` : ''}</div>
              </div>
              ${muteMenuHtml}
            </div>
            ${compactReviewHtml}${ratingMobMetaHtml}
            <div class="tp-micro-footer">
              <div class="tp-micro-footer-left">
                <time class="tp-feed-time">${escapeHtml(formatEditorialDate(fp.createdAt))}</time>
                ${likeFooterHtml}
              </div>
              ${rightActionHtml ? `<div class="tp-micro-footer-right">${rightActionHtml}</div>` : ''}
            </div>
          </div>
          ${renderFeedPoster('tp-micro-poster compact-end-poster')}
        </div>
      </article>`;
  }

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
    extraRightHtml: rightActionHtml,
  });

  const headerHtml = renderFeedCardHeader({
    avatarHtml: renderUserAvatarHtml({ handle: fp.userHandle, name: authorFullName, href: rawAuthorHref, ariaLabel: authorDisplayName }),
    rowExtraClass: 'tp-steam-meta-row',
    hasCardMore: Boolean(muteMenuHtml),
    headlineExtraClass: 'tp-feed-action-headline',
    sublineExtraClass: 'tp-feed-review-subline',
    headlineHtml: `${renderFeedCardAuthorLink({ href: rawAuthorHref, displayName: authorDisplayName, fullName: authorFullName })}${headlineActionHtml}${fp.ratingAtLog ? renderRatingStars(fp.ratingAtLog) : ''}`,
    sublineHtml: `<time class="tp-feed-time">${escapeHtml(formatEditorialDate(fp.createdAt))}</time>${statusText ? `<span class="badge-mono badge-accent">${escapeHtml(statusText)}</span>` : ''}`,
    trailingHtml: muteMenuHtml,
  });

  return renderFeedCardArticle({
    className: 'study-card tp-steam-review-card',
    attrs: ` data-feed-kind="review" data-feed-density="full" data-feed-lines="${densityInfo.estimatedLines}"${entryIdAttr}${workIdAttr}${dedupAttrs} data-feed-ts="${toEpochMsAttr(fp.createdAt)}" data-feed-day="${escapeHtml(dayKey)}" data-lang="${escapeHtml(fp.language)}" data-review-id="${escapeHtml(fp.id)}" data-footprint-id="${escapeHtml(fp.id)}" data-author-handle="${escapeHtml(fp.userHandle)}"${effectiveTierAttr}${workAliasesAttr}${sourceRefAttr}`,
    reasonHtml,
    headerHtml,
    bodyHtml: renderFeedCardMediaBody({
      copyHtml: reviewParts.bodyHtml,
      posterHtml: renderFeedPoster('feed-mini-poster'),
      footerHtml: likeFooterHtml,
      wrapClass: expandWrapCls,
      wrapAttrs: expandRootAttr,
    }),
  });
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
          verifiedWorksOnly: tabName === 'latest',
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
      <h2 class="serif-heading tp-discover-rail-title">${escapeHtml(t('feed.followingCardTitle'))} <span class="tp-rail-count">(<span data-discover-following-count>${Math.max(followingCount, people.length)}</span>)</span></h2>
      <a href="/@${escapeHtml(viewerHandle)}?dialog=following" class="tp-rail-manage-link" data-open-follow-dialog="following" data-discover-manage-following data-no-soft-nav>${escapeHtml(t('feed.manageFollowing'))}</a>
    </div>
    <div class="tp-rail-people-list">${rowsHtml}</div>
  </section>`;
}

export function renderFollowingPeopleDialog(opts: {
  people: DiscoverFollowingPerson[];
  followingCount: number;
  viewerHandle: string | null;
}): string {
  const { people, followingCount, viewerHandle } = opts;
  if (!viewerHandle || people.length === 0) return '';
  const totalCount = Math.max(followingCount, people.length);
  const listHtml = people
    .map(person => {
      const fullName = localizedPersonName(person.displayName, person.handle);
      const displayName = cleanPersonName(fullName);
      return `<div class="np-follow-user" data-follow-row="${escapeHtml(person.handle)}">
        <a href="/@${escapeHtml(person.handle)}" class="np-follow-avatar-link" style="text-decoration:none;flex-shrink:0;" aria-label="${escapeHtml(displayName)}">${renderUserAvatarHtml({ handle: person.handle, name: displayName, avatarUrl: person.avatarUrl, className: 'author-avatar np-follow-avatar' })}</a>
        <div class="np-follow-user-copy">
          <div class="np-follow-user-head">
            <a href="/@${escapeHtml(person.handle)}" class="np-follow-user-name"><strong>${escapeHtml(displayName)}</strong>${displayName !== fullName ? `<span class="sr-only"> ${escapeHtml(fullName)}</span>` : ''} <span class="np-profile-handle np-follow-user-handle">@${escapeHtml(person.handle)}</span></a>
          </div>
          ${person.bio ? `<p class="np-follow-user-bio">${escapeHtml(person.bio)}</p>` : ''}
        </div>
        ${viewerHandle !== person.handle ? `<form method="POST" action="/@${escapeHtml(person.handle)}/follow" class="tp-follow-ajax-form" data-follow-ajax-form data-target-handle="${escapeHtml(person.handle)}" data-target-name="${escapeHtml(displayName)}"><button type="submit" class="pill tp-follow-btn is-following" data-follow-toggle-btn data-target-handle="${escapeHtml(person.handle)}" data-target-name="${escapeHtml(displayName)}" data-following="true" data-follow-back="false" data-unfollow-label="${escapeHtml(t('social.unfollow'))}" aria-pressed="true"><span class="tp-follow-btn-text" data-follow-btn-text>${escapeHtml(t('following2'))}</span></button></form>` : ''}
      </div>`;
    })
    .join('');

  return `<dialog id="np-follow-dialog" class="pn-mob-dialog np-follow-dialog" data-discover-following-dialog aria-labelledby="np-follow-dialog-title">
    <div class="pn-sheet-grabber" aria-hidden="true"></div>
    <div class="np-follow-dialog-head">
      <div class="np-follow-dialog-tabs">
        <h2 id="np-follow-dialog-title" class="sr-only">${escapeHtml(t('feed.followingCardTitle'))}</h2>
        <span class="pill is-active" data-follow-tab="following">${escapeHtml(t('profile.followingCount'))} <span class="badge-mono" data-discover-following-count>${totalCount}</span></span>
      </div>
      <form method="dialog"><button type="submit" class="tp-close-btn np-follow-close-btn" aria-label="${escapeHtml(t('common.close'))}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></form>
    </div>
    <section data-follow-panel="following" aria-labelledby="np-following-title">
      <h3 id="np-following-title" class="sr-only">${escapeHtml(t('profile.followingCount'))}</h3>
      <div class="np-follow-list">${listHtml}</div>
    </section>
  </dialog>`;
}
