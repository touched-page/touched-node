import { escapeHtml } from '@touched/widgets';
import type {
  DemoWork,
  DiscoverBatchRatingsEntry,
  DiscoverFeedEntry,
  DiscoverFeedPageResult,
  DiscoverFeedReason,
  DiscoverViewerWorkState,
} from '../data.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  formatWorkTitleRef,
  getRatingSemanticLabel,
  localizedPersonName,
  localizedWorkTitle,
  renderUserAvatarHtml,
  t,
} from '../i18n.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { hasVerifiedWorkSource } from '../utils/verified-sources.js';
import { formatFeedReasonText } from '../utils/discover-feed-helpers.js';
import { discoverContentHref, discoverTabHref, discoverWorkHref } from '../utils/discover-links.js';
import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { collectDedupWorkTitles, extractNormalizedSourceKeys } from '../utils/direct-node-dedup.js';
import { normalizeIsoTimestamp } from '../utils/touched-protocol.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';
import { renderArticleCard } from './cards.view.js';
import { renderWorkCoverBox, resolveWorkCoverUrl } from './work-cover.js';
import {
  buildReviewReportLabel,
  canRenderPlatformReportTriggers,
  REPORT_FLAG_SVG,
} from './report-trigger.js';
import {
  formatFeedDayLabel,
  renderFeedDaySeparator,
  renderSteamReviewCard,
} from './discover-feed.js';

const MORE_DOTS_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="5" cy="12" r="1.2"/></svg>';

const EYE_OFF_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

const USER_MUTE_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="18" y1="8" x2="23" y2="13"/><line x1="23" y1="8" x2="18" y2="13"/></svg>';

const REASON_SPARK_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>';

export function renderCardMuteMenuHtml(opts: {
  viewerHandle: string | null;
  workId?: string;
  workTitle?: string;
  authorHandle: string;
  authorName: string;
  reportTargetType?: 'work' | 'review' | 'article' | 'user' | 'comment';
  reportTargetId?: string;
  reportLabel?: string;
}): string {
  const { viewerHandle, workId, workTitle, authorHandle, authorName, reportTargetType, reportTargetId, reportLabel } = opts;
  if (!viewerHandle) return '';
  const isNonSelf = Boolean(authorHandle && authorHandle.toLowerCase() !== viewerHandle.toLowerCase());
  const canMuteWork = Boolean(workId && workTitle);
  const canMuteUser = isNonSelf;
  const canReport = Boolean(isNonSelf && reportTargetType && reportTargetId && canRenderPlatformReportTriggers());
  if (!canMuteWork && !canMuteUser && !canReport) return '';

  const cleanTitle = workTitle ? cleanWorkTitle(workTitle) : '';
  const cleanAuthor = cleanPersonName((authorName || '').trim() || authorHandle);
  const items: string[] = [];

  if (canMuteWork) {
    items.push(
      `<button type="button" class="tp-mute-menu-item" role="menuitem" data-mute-action="work" data-mute-work-id="${escapeHtml(workId!)}" data-mute-label="${escapeHtml(cleanTitle)}">${EYE_OFF_SVG}<span>${escapeHtml(t('mute.hideWork', { title: cleanTitle }))}</span></button>`,
    );
  }
  if (canMuteUser) {
    items.push(
      `<button type="button" class="tp-mute-menu-item" role="menuitem" data-mute-action="user" data-mute-handle="${escapeHtml(authorHandle)}" data-mute-label="${escapeHtml(cleanAuthor)}">${USER_MUTE_SVG}<span>${escapeHtml(t('mute.muteUser', { name: cleanAuthor }))}</span></button>`,
    );
  }
  if (canReport) {
    if (items.length > 0) {
      items.push('<div class="tp-mute-menu-sep" role="separator"></div>');
    }
    const targetLabel = (reportLabel || (cleanTitle ? formatWorkTitleRef(cleanTitle) : cleanAuthor)).trim();
    const includeWorkId = (reportTargetType === 'work' || reportTargetType === 'review') && workId;
    const workIdAttr = includeWorkId ? ` data-report-work-id="${escapeHtml(workId!)}"` : '';
    items.push(
      `<button type="button" class="tp-mute-menu-item tp-report-menu-item" role="menuitem" data-report-trigger data-report-target-type="${escapeHtml(reportTargetType!)}" data-report-target-id="${escapeHtml(reportTargetId!)}"${workIdAttr} data-report-label="${escapeHtml(targetLabel)}">${REPORT_FLAG_SVG}<span>${escapeHtml(t('guardrails.reportAction'))}</span></button>`,
    );
  }

  return `<div class="tp-card-more-wrap" data-card-mute-wrap>
    <button type="button" class="tp-card-more-btn" data-card-mute-trigger aria-haspopup="menu" aria-expanded="false" title="${escapeHtml(t('feed.moreActions'))}" aria-label="${escapeHtml(t('feed.moreActions'))}">${MORE_DOTS_SVG}</button>
    <div class="tp-mute-popover" data-card-mute-menu role="menu" hidden>${items.join('')}</div>
  </div>`;
}

export function renderFeedReasonLineHtml(reason?: DiscoverFeedReason): string {
  const text = formatFeedReasonText(reason);
  if (!text || !reason) return '';
  return `<div class="tp-feed-reason-line" data-feed-reason="${escapeHtml(reason.code)}">${REASON_SPARK_SVG}<span>${escapeHtml(text)}</span></div>`;
}

function toEpochMsAttr(raw?: string): string {
  const ms = Date.parse(normalizeIsoTimestamp(raw));
  return Number.isNaN(ms) ? '0' : String(ms);
}

export function renderBatchRatingsCard(
  entry: DiscoverBatchRatingsEntry,
  worksMap: Record<string, DemoWork>,
  opts: {
    viewerHandle: string | null;
    viewerStatesByWorkId?: Record<string, DiscoverViewerWorkState>;
    cloudContentBase?: string;
    localWorkByCloudId?: DiscoverFeedPageResult['localWorkByCloudId'];
  },
): string {
  const authorFullName = localizedPersonName(entry.userName, entry.userHandle);
  const authorDisplayName = cleanPersonName(authorFullName);
  const todayKey = new Date().toISOString().slice(0, 10);
  const headlineAction =
    entry.dateKey === todayKey
      ? t('feed.batchUpdatedToday', { count: entry.items.length })
      : t('feed.batchUpdatedOnDay', {
          day: formatFeedDayLabel(entry.dateKey),
          count: entry.items.length,
        });

  const serializedItems = entry.items.map(item => {
    const work = worksMap[item.workId];
    const nsfw = Boolean(item.isNsfw) || isWorkNsfw(work);
    const fullTitle = localizedWorkTitle(work) || item.workTitle;
    const cleanTitle = cleanWorkTitle(fullTitle);
    const coverUrl = resolveWorkCoverUrl({
      coverUrl: item.coverUrl || work?.coverUrl,
      fallbackTitle: cleanTitle,
      fallbackCategory: work?.category || item.category,
      isNsfw: nsfw,
    }).src;
    const tierLabel = getRatingSemanticLabel(item.rating) ?? String(item.rating);
    const viewerState = opts.viewerHandle
      ? (opts.viewerStatesByWorkId?.[item.workId] ?? item.viewerState)
      : undefined;
    const localCollect = opts.cloudContentBase ? opts.localWorkByCloudId?.[item.workId] ?? null : undefined;
    const inLibrary = localCollect?.inLibrary ?? Boolean(viewerState && viewerState.systemList !== 'archive');
    const viewerRating =
      viewerState &&
      viewerState.systemList !== 'archive' &&
      viewerState.rating &&
      viewerState.rating >= 1 &&
      viewerState.rating <= 5
        ? viewerState.rating
        : undefined;
    const viewerTierLabel = viewerRating ? getRatingSemanticLabel(viewerRating) : undefined;
    const viewerResonanceText =
      viewerRating && viewerTierLabel ? t('feed.youAlsoRated', { tier: viewerTierLabel }) : '';
    return {
      workId: item.workId,
      workHref: opts.cloudContentBase ? discoverWorkHref(item.workId, opts.cloudContentBase, localCollect?.workId) : undefined,
      collectWorkId: localCollect === null ? null : localCollect?.workId,
      title: cleanTitle,
      fullTitle,
      coverUrl,
      isNsfw: nsfw,
      rating: item.rating,
      tierLabel,
      statusText: sanitizeEditorialStatus(item.statusText) || '',
      inLibrary,
      viewerRating,
      viewerResonanceText,
      sourceKeys: item.sourceKeys?.length ? item.sourceKeys.map(k => k.toLowerCase()) : extractNormalizedSourceKeys(work?.sourceRefs ?? []),
      workNormTitles: collectDedupWorkTitles(work?.primaryTitle || item.workTitle, work?.titlesI18n),
    };
  });

  const first = serializedItems[0];
  if (!first) return '';

  const allAliases = entry.items
    .flatMap(item => {
      const work = worksMap[item.workId];
      return work ? getAllWorkTitleAliases(work) : [item.workTitle];
    })
    .join(' ');
  const canShowCollect = Boolean(
    opts.viewerHandle && opts.viewerHandle.toLowerCase() !== entry.userHandle.toLowerCase(),
  );
  const firstCollectWorkId = first.collectWorkId ?? first.workId;
  const firstCollectHtml = !canShowCollect
    ? ''
    : first.viewerRating && first.viewerResonanceText
      ? `<span class="tp-feed-resonance-chip" data-feed-resonance data-tier="${first.viewerRating}">${escapeHtml(first.viewerResonanceText)}</span>`
      : first.collectWorkId === null
        ? ''
        : first.inLibrary
          ? `<span class="tp-feed-collected-tag" data-batch-drawer-collect data-pn-collect-work="${escapeHtml(firstCollectWorkId)}" data-collect-surface="feed" data-collect-title="${escapeHtml(first.title)}" data-collected="true">✓ ${escapeHtml(t('feed.inLibrary'))}</span>`
          : `<button type="button" class="tp-feed-collect-btn" data-batch-drawer-collect data-pn-collect-work="${escapeHtml(firstCollectWorkId)}" data-collect-surface="feed" data-collect-title="${escapeHtml(first.title)}" data-collected="false">${escapeHtml(t('feed.collect'))}</button>`;

  const muteMenuHtml = opts.cloudContentBase ? '' : renderCardMuteMenuHtml({
    viewerHandle: opts.viewerHandle,
    workId: first.workId,
    workTitle: first.title,
    authorHandle: entry.userHandle,
    authorName: authorFullName,
    reportTargetType: 'user',
    reportTargetId: entry.userHandle,
    reportLabel: `@${entry.userHandle}`,
  });

  const postersHtml = serializedItems
    .map((item, idx) => `<button type="button" class="tp-batch-poster-btn${idx === 0 ? ' is-selected' : ''}" data-batch-poster-idx="${idx}" data-batch-work-id="${escapeHtml(item.workId)}" aria-pressed="${idx === 0 ? 'true' : 'false'}" title="${escapeHtml(item.title)} · ${escapeHtml(item.tierLabel)}">
        ${renderWorkCoverBox({ tag: 'span', wrapClass: 'tp-batch-poster-img-wrap', src: item.coverUrl, alt: item.title, loading: 'lazy', isNsfw: item.isNsfw, compact: true, interactive: false, afterVeilHtml: `<span class="tp-batch-tier-pill" data-tier="${item.rating}">${escapeHtml(item.tierLabel)}</span>` })}
      </button>`)
    .join('');

  return `<article class="study-card tp-feed-batch-card" data-feed-kind="review" data-feed-batch="true" data-feed-entry-id="${escapeHtml(entry.id)}" data-feed-ts="${toEpochMsAttr(entry.timestamp)}" data-feed-day="${escapeHtml(entry.dayKey)}" data-author-handle="${escapeHtml(entry.userHandle)}" data-feed-author-handle="${escapeHtml(entry.userHandle.toLowerCase())}" data-work-ids="${escapeHtml(entry.items.map(i => i.workId).join(','))}" data-work-aliases="${escapeHtml(allAliases)}" data-batch-items="${escapeHtml(JSON.stringify(serializedItems))}">
    <div class="tp-batch-head">
      ${renderUserAvatarHtml({ handle: entry.userHandle, name: authorFullName, avatarUrl: entry.avatarUrl, href: discoverContentHref('/@', entry.userHandle, opts.cloudContentBase), ariaLabel: authorDisplayName })}
      <div class="tp-batch-head-copy">
        <strong><a href="${escapeHtml(discoverContentHref('/@', entry.userHandle, opts.cloudContentBase))}" class="tp-feed-author-link">${escapeHtml(authorDisplayName)}<span class="sr-only"> ${escapeHtml(authorFullName)}</span></a></strong>
        <span class="tp-feed-action-verb">${escapeHtml(headlineAction)}</span>
      </div>
      ${muteMenuHtml}
    </div>
    <div class="tp-batch-poster-strip" role="listbox" aria-label="${escapeHtml(headlineAction)}">
      ${postersHtml}
    </div>
    <div class="tp-batch-drawer" data-batch-drawer>
      <div class="tp-batch-drawer-main">
        <a href="${escapeHtml(first.workHref ?? `/works/${first.workId}`)}" class="tp-batch-drawer-title" data-batch-drawer-link>${escapeHtml(formatWorkTitleRef(first.title))}</a>
        <span class="badge-tier tp-batch-drawer-tier" data-batch-drawer-tier data-tier="${first.rating}">${escapeHtml(first.tierLabel)}</span>
        <span class="tp-batch-drawer-status" data-batch-drawer-status${first.statusText ? '' : ' hidden'}>${escapeHtml(first.statusText)}</span>
      </div>
      ${canShowCollect && serializedItems.some(item => item.collectWorkId !== null || Boolean(item.viewerRating && item.viewerResonanceText)) ? `<div class="tp-batch-drawer-actions" data-batch-drawer-actions>${firstCollectHtml}</div>` : ''}
    </div>
  </article>`;
}

export function renderDiscoverFeedItemsHtml(opts: {
  items: DiscoverFeedEntry[];
  works: Record<string, DemoWork>;
  cloudContentBase?: string;
  localWorkByCloudId?: DiscoverFeedPageResult['localWorkByCloudId'];
  viewerHandle: string | null;
  viewerStatesByWorkId?: Record<string, DiscoverViewerWorkState>;
  tabName: 'latest' | 'following';
  initialLastDayKey?: string;
  showDaySeparators?: boolean;
}): { html: string; lastDayKey: string } {
  const { items, works, viewerHandle, viewerStatesByWorkId, tabName, cloudContentBase, localWorkByCloudId } = opts;
  const showDaySeparators = opts.showDaySeparators !== false;
  const verifiedWorksOnly = tabName === 'latest';
  const returnTo = discoverTabHref(tabName);
  let lastDay = showDaySeparators ? (opts.initialLastDayKey || '') : '';
  const parts: string[] = [];

  for (const item of items) {
    if (showDaySeparators && item.dayKey && item.dayKey !== lastDay) {
      parts.push(renderFeedDaySeparator(item.dayKey));
      lastDay = item.dayKey;
    }
    if (item.kind === 'batch_ratings') {
      parts.push(renderBatchRatingsCard(item, works, { viewerHandle, viewerStatesByWorkId, cloudContentBase, localWorkByCloudId }));
    } else if (item.kind === 'review') {
      parts.push(
        renderSteamReviewCard(item.review, works, {
          viewerHandle,
          viewerStatesByWorkId,
          cloudContentBase,
          localCollect: cloudContentBase ? localWorkByCloudId?.[item.review.workId] ?? null : undefined,
          returnTo,
          entryId: item.id,
          reasonHtml: renderFeedReasonLineHtml(item.reason),
          muteMenuHtml: cloudContentBase ? '' : renderCardMuteMenuHtml({
            viewerHandle,
            workId: item.review.workId,
            workTitle: localizedWorkTitle(works[item.review.workId]) || item.review.workTitle,
            authorHandle: item.review.userHandle,
            authorName: localizedPersonName(item.review.userName, item.review.userHandle),
            reportTargetType: 'review',
            reportTargetId: item.review.id,
            reportLabel: buildReviewReportLabel(
              item.review.userHandle,
              cleanWorkTitle(localizedWorkTitle(works[item.review.workId]) || item.review.workTitle),
            ),
          }),
        }),
      );
    } else {
      const candidateWorkIds = Array.from(
        new Set([item.article.workId, ...(item.article.workIds ?? [])].filter(Boolean)),
      );
      const linkedWork = candidateWorkIds
        .map(id => works[id])
        .find((w): w is DemoWork => Boolean(w) && (!verifiedWorksOnly || hasVerifiedWorkSource(w.sourceRefs)));
      const muteWorkId = linkedWork?.id || (!verifiedWorksOnly && item.article.workId ? item.article.workId : undefined);
      const muteWorkTitle = linkedWork
        ? localizedWorkTitle(linkedWork)
        : !verifiedWorksOnly && item.article.workTitle
          ? item.article.workTitle
          : undefined;
      parts.push(
        renderArticleCard(item.article, works, {
          viewerHandle,
          returnTo,
          cloudContentBase,
          localWorkByCloudId,
          steamActionHeadline: true,
          verifiedWorksOnly,
          feedDay: item.dayKey,
          entryId: item.id,
          reasonHtml: renderFeedReasonLineHtml(item.reason),
          extraMenuHtml: cloudContentBase ? '' : renderCardMuteMenuHtml({
            viewerHandle,
            workId: muteWorkId,
            workTitle: muteWorkTitle,
            authorHandle: item.article.userHandle,
            authorName: localizedPersonName(item.article.userName, item.article.userHandle),
            reportTargetType: 'article',
            reportTargetId: item.article.id,
            reportLabel: (item.article.title || '').trim() ? formatWorkTitleRef((item.article.title || '').trim()) : `@${item.article.userHandle}`,
          }),
        }),
      );
    }
  }
  return { html: parts.join(''), lastDayKey: lastDay };
}
