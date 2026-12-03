import { escapeHtml } from '@touched/widgets';
import {
  makeEditorialCoverDataUri,
  normalizeTopicVisibility,
} from '../data.js';
import type { TopicPageData, TopicPageItemData } from '../data/topic-page-types.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  getCategoryBadgeLabel,
  getRatingSemanticLabel,
  localizedCreator,
  localizedPersonName,
  localizedWorkTitle,
  proxyImageUrl,
  renderUserAvatarHtml,
  t,
  withDisplayContext,
  workImageUrl,
} from '../i18n.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { splitReviewQuoteAndBody, truncateToVisualWeight } from '../utils/limits.js';
import { buildNsfwCoverPresentation, isWorkNsfw, renderNsfwBadgeHtml } from '../utils/nsfw.js';
import {
  resolvePersonalCategory,
  resolvePersonalCoverUrl,
  resolvePersonalCreator,
  resolvePersonalNsfw,
  resolvePersonalReleaseYear,
  resolvePersonalSubtype,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { buildTopicOpenGraph } from '../utils/opengraph.js';
import { buildTierHoverAttrs } from '../utils/tier-hover.js';
import { renderPrivateLockBadgeHtml } from './private-badge.js';

export interface TopicPageViewModel {
  display: RenderDisplayContext;
  siteOrigin: string;
  data: TopicPageData;
  initialView: 'list' | 'tier';
}

const LINK_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const POSTER_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>';
const EDIT_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
const LOCK_ICON_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
const UNLISTED_ICON_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const MOSAIC_EMPTY_SVG =
  '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/></svg>';

function tierLenBucket(label: string): string {
  const s = label.trim();
  if (/^[A-Za-z0-9]$/.test(s)) return 'letter';
  const n = Array.from(s).length;
  return n <= 1 ? '1' : n === 2 ? '2' : n <= 3 ? '3' : 'long';
}

function resolveNoteExcerpt(item: TopicPageItemData): string {
  const ctx = (item.contextNote || '').trim();
  if (ctx) return truncateToVisualWeight(ctx.replace(/\s+/g, ' '), 240).text;
  const rawSummary = (item.ownerState?.summaryNote || '').trim();
  if (!rawSummary) return '';
  const firstLine = splitReviewQuoteAndBody(rawSummary).quote || rawSummary.replace(/\s+/g, ' ').trim();
  return truncateToVisualWeight(firstLine, 220).text;
}

export function renderTopicPage(vm: TopicPageViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { data, siteOrigin, initialView } = vm;
    const { topic, owner, items, isOwner, hiddenPrivateCount, viewerFollowingOwner } = data;
    const pnState = currentPersonalNodeState();
    const viewerLibSet = new Set(data.viewerLibraryWorkIds);
    const vis = normalizeTopicVisibility(topic.visibility);
    const encodedHandle = encodeURIComponent(owner.handle);
    const ownerFullName = localizedPersonName(owner.displayName, owner.handle);
    const ownerDisplayName = cleanPersonName(ownerFullName);
    const nsfwLabels = { revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') };

    const resolveTierLabel = (score: number): string => {
      const k = String(score) as '5' | '4' | '3' | '2' | '1';
      return topic.tierLabels?.[k] || owner.tierLabels?.[k] || getRatingSemanticLabel(score) || String(score);
    };

    // Compose 2x2 Hero cover mosaic strictly from safe, non-NSFW, non-private covers.
    const safeCovers = items
      .filter(
        it =>
          !isWorkNsfw(it.work) &&
          !resolvePersonalNsfw({ state: it.ownerState, work: it.work, isOwner }) &&
          it.ownerState?.visibility !== 'private',
      )
      .map(it => {
        const raw = resolvePersonalCoverUrl({
          customCoverUrl: it.ownerState?.customCoverUrl,
          globalCoverUrl: it.work.coverUrl,
          isOwner,
        });
        if (!raw || /^data:/i.test(raw)) return null;
        const cleanTitle = resolvePersonalTitle(
          it.ownerState,
          cleanWorkTitle(localizedWorkTitle(it.work) || it.work.primaryTitle),
        );
        return { url: proxyImageUrl(raw), title: cleanTitle };
      })
      .filter((entry): entry is { url: string; title: string } => Boolean(entry))
      .slice(0, 4);

    const mosaicHtml =
      safeCovers.length > 0
        ? `<div class="tp-topic-mosaic is-count-${safeCovers.length}" data-topic-mosaic data-safe-cover-count="${safeCovers.length}">${safeCovers
            .map(
              c =>
                `<div class="tp-topic-mosaic-cell"><img referrerpolicy="no-referrer" src="${escapeHtml(c.url)}" alt="${escapeHtml(c.title)}" loading="eager" /></div>`,
            )
            .join('')}</div>`
        : `<div class="tp-topic-mosaic is-count-0" data-topic-mosaic data-safe-cover-count="0" aria-hidden="true"><div class="tp-topic-mosaic-empty">${MOSAIC_EMPTY_SVG}</div></div>`;

    // Cross-medium count strip: N 部 · 游戏 / 影视 / 书籍 / 声音
    const catOrder: Array<[string, string]> = [
      ['game', t('games')],
      ['screen', t('screen')],
      ['book', t('books')],
      ['audio', t('audio')],
      ['other', t('wave2.mediaTypeOther')],
    ];
    const catCounts = new Map<string, number>();
    for (const it of items) {
      const c = resolvePersonalCategory(it.ownerState, it.work);
      catCounts.set(c, (catCounts.get(c) ?? 0) + 1);
    }
    const presentCats = catOrder.filter(([key]) => (catCounts.get(key) ?? 0) > 0).map(([, label]) => label);
    const totalLabel = items.length === 1 ? t('topicPage.worksCountOne') : t('topicPage.worksCount', { count: items.length });
    const countStripText = presentCats.length > 0 ? `${totalLabel} · ${presentCats.join(' / ')}` : totalLabel;

    const titleTrimmed = topic.title.trim();
    const descTrimmed = (topic.description || '').trim();
    const showDesc = Boolean(descTrimmed && descTrimmed !== titleTrimmed);

    const visBadgeHtml =
      isOwner && vis !== 'public'
        ? vis === 'private'
          ? renderPrivateLockBadgeHtml(t('topicPage.visPrivate'), {
              className: 'tp-topic-vis-badge tp-note-private-badge',
              attrs: 'data-topic-visibility="private"',
            })
          : `<span class="tp-topic-vis-badge" data-topic-visibility="${vis}">${UNLISTED_ICON_SVG}<span>${escapeHtml(t('topicPage.visUnlisted'))}</span></span>`
        : '';

    const followFormHtml =
      !isOwner && !pnState
        ? `<form method="POST" action="/@${encodedHandle}/follow" class="tp-follow-ajax-form tp-topic-follow-form" data-follow-ajax-form data-target-handle="${escapeHtml(owner.handle)}" data-target-name="${escapeHtml(ownerDisplayName)}"><button type="submit" class="pill tp-follow-btn tp-topic-follow-btn ${viewerFollowingOwner ? 'is-following' : 'is-active'}" data-follow-toggle-btn data-target-handle="${escapeHtml(owner.handle)}" data-target-name="${escapeHtml(ownerDisplayName)}" data-following="${viewerFollowingOwner ? 'true' : 'false'}" data-unfollow-label="${escapeHtml(t('social.unfollow'))}" aria-pressed="${viewerFollowingOwner ? 'true' : 'false'}"><span class="tp-follow-btn-text" data-follow-btn-text>${escapeHtml(viewerFollowingOwner ? t('following2') : t('follow'))}</span></button></form>`
        : '';

    const visitorLibHref =
      vis === 'public'
        ? `/@${encodedHandle}?tab=library&topic=${encodeURIComponent(topic.id)}`
        : `/@${encodedHandle}?tab=library`;

    const ownerNoticeHtml =
      isOwner && hiddenPrivateCount > 0
        ? `<p class="tp-topic-private-notice" data-topic-private-notice role="note">${LOCK_ICON_SVG}<span>${escapeHtml(t('topicPage.ownerPrivateNotice', { count: hiddenPrivateCount }))}</span></p>`
        : '';

    const trackRowsHtml =
      items.length === 0
        ? `<div class="tp-topic-empty">${escapeHtml(t('topicPage.emptyList'))}</div>`
        : `<ol class="tp-track-list" data-topic-tracklist>${items
            .map((item, idx) => {
              const fullTitle = localizedWorkTitle(item.work) || item.work.primaryTitle;
              const cleanTitle = resolvePersonalTitle(item.ownerState, cleanWorkTitle(fullTitle));
              const effCat = resolvePersonalCategory(item.ownerState, item.work);
              const effSubtype = resolvePersonalSubtype(item.ownerState, item.work);
              const cov =
                resolvePersonalCoverUrl({
                  customCoverUrl: item.ownerState?.customCoverUrl,
                  globalCoverUrl: item.work.coverUrl,
                  isOwner,
                }) || makeEditorialCoverDataUri(cleanTitle, effCat.toUpperCase());
              const globalNsfw = isWorkNsfw(item.work);
              const effNsfw = resolvePersonalNsfw({ state: item.ownerState, work: item.work, isOwner });
              const noProxy = globalNsfw || effNsfw;
              const nc = buildNsfwCoverPresentation(effNsfw, { ...nsfwLabels, compact: true });
              const workHref = `/works/${encodeURIComponent(item.workId)}`;
              const isPrivateItem = isOwner && item.ownerState?.visibility === 'private';
              const catLabel = getCategoryBadgeLabel(effCat, effSubtype);
              const creatorLabel = (resolvePersonalCreator(item.ownerState, item.work, localizedCreator(item.work)) || '').trim();
              const yearNum = resolvePersonalReleaseYear(item.ownerState, item.work);
              const yearLabel = yearNum ? String(yearNum) : '';
              const metaDetails = [catLabel, creatorLabel, yearLabel].filter(Boolean).join(' · ');
              const noteText = resolveNoteExcerpt(item);
              const inViewerLib = viewerLibSet.has(item.workId);
              const collectHtml =
                !isOwner && !pnState
                  ? inViewerLib
                    ? `<span class="tp-track-collected-tag" data-pn-collect-work="${escapeHtml(item.workId)}" data-collect-title="${escapeHtml(cleanTitle)}" data-collect-surface="topic" data-collected="true">✓ ${escapeHtml(t('feed.inLibrary'))}</span>`
                    : `<button type="button" class="tp-btn-outline tp-btn-xs tp-track-collect-btn" data-pn-collect-work="${escapeHtml(item.workId)}" data-collect-title="${escapeHtml(cleanTitle)}" data-collect-surface="topic" data-collected="false">+ ${escapeHtml(t('library.collectShort'))}</button>`
                  : '';
              return `<li class="tp-track-row" data-topic-track-work="${escapeHtml(item.workId)}"${isPrivateItem ? ' data-track-private="true"' : ''}>
                <span class="tp-track-num" aria-hidden="true">${String(idx + 1).padStart(2, '0')}</span>
                <a href="${escapeHtml(workHref)}" class="tp-track-poster${nc.wrapClass}"${nc.wrapAttrs}><img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(cov, noProxy))}" alt="${escapeHtml(fullTitle)}" width="80" height="120" loading="lazy"${nc.imgAttrs}${noProxy && !nc.isNsfw ? ' data-no-proxy="1"' : ''} />${nc.veilHtml}</a>
                <div class="tp-track-main">
                  <div class="tp-track-head">
                    <div class="tp-track-title-wrap">
                      <a href="${escapeHtml(workHref)}" class="tp-track-title">${escapeHtml(cleanTitle)}${cleanTitle !== fullTitle ? `<span class="sr-only"> ${escapeHtml(fullTitle)}</span>` : ''}</a>
                      ${isPrivateItem ? renderPrivateLockBadgeHtml(t('private'), { attrs: 'data-work-visibility="private"' }) : ''}
                      ${renderNsfwBadgeHtml(effNsfw)}
                    </div>
                    ${collectHtml ? `<div class="tp-track-action">${collectHtml}</div>` : ''}
                  </div>
                  <div class="tp-track-meta">
                    ${item.topicScore >= 1 && item.topicScore <= 5 ? `<span class="np-ruby-badge tp-track-tier" data-tier="${item.topicScore}">${escapeHtml(resolveTierLabel(item.topicScore))}</span>` : ''}
                    ${metaDetails ? `<span class="tp-track-meta-text">${escapeHtml(metaDetails)}</span>` : ''}
                  </div>
                  ${noteText ? `<p class="tp-track-note">${escapeHtml(noteText)}</p>` : ''}
                </div>
              </li>`;
            })
            .join('')}</ol>`;

    // Read-Only Tier Wall: tiers 5..1, omitting empty tiers and unranked ready pool.
    const tierRows = ([5, 4, 3, 2, 1] as const)
      .map(tier => ({
        tier,
        label: resolveTierLabel(tier),
        list: items.filter(it => it.topicScore === tier),
      }))
      .filter(row => row.list.length > 0);

    const tierWallHtml =
      tierRows.length === 0
        ? `<div class="tp-topic-empty">${escapeHtml(t('topicPage.emptyTier'))}</div>`
        : `<div class="tp-topic-tier-board" data-topic-tier-board>${tierRows
            .map(
              row => `<div class="tm-row tp-topic-tier-row" data-tier="${row.tier}">
                <div class="tm-label tm-label-${row.tier}">
                  <span class="tm-tier-name" data-tier-len="${tierLenBucket(row.label)}">${escapeHtml(row.label)}</span>
                  <span class="tm-label-sub">${row.list.length}</span>
                </div>
                <div class="tp-topic-tier-track">${row.list
                  .map(item => {
                    const fullTitle = localizedWorkTitle(item.work) || item.work.primaryTitle;
                    const cleanTitle = resolvePersonalTitle(item.ownerState, cleanWorkTitle(fullTitle));
                    const effCat = resolvePersonalCategory(item.ownerState, item.work);
                    const cov =
                      resolvePersonalCoverUrl({
                        customCoverUrl: item.ownerState?.customCoverUrl,
                        globalCoverUrl: item.work.coverUrl,
                        isOwner,
                      }) || makeEditorialCoverDataUri(cleanTitle, effCat.toUpperCase());
                    const globalNsfw = isWorkNsfw(item.work);
                    const effNsfw = resolvePersonalNsfw({ state: item.ownerState, work: item.work, isOwner });
                    const noProxy = globalNsfw || effNsfw;
                    const nc = buildNsfwCoverPresentation(effNsfw, { ...nsfwLabels, compact: true });
                    const workHref = `/works/${encodeURIComponent(item.workId)}`;
                    const isPrivateItem = isOwner && item.ownerState?.visibility === 'private';
                    const hoverAttrs = buildTierHoverAttrs({
                      work: item.work,
                      state: item.ownerState,
                      isOwner,
                      tier: row.tier,
                      tierLabel: row.label,
                      contextNote: item.contextNote,
                    });
                    return `<article class="tp-topic-tier-card" data-work-id="${escapeHtml(item.workId)}" ${hoverAttrs}>
                      <a href="${escapeHtml(workHref)}" class="tp-topic-tier-poster${nc.wrapClass}"${nc.wrapAttrs}><img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(cov, noProxy))}" alt="${escapeHtml(fullTitle)}" loading="lazy"${nc.imgAttrs}${noProxy && !nc.isNsfw ? ' data-no-proxy="1"' : ''} />${nc.veilHtml}${isPrivateItem ? `<span class="tp-topic-tier-lock" title="${escapeHtml(t('private'))}" aria-label="${escapeHtml(t('private'))}">${LOCK_ICON_SVG}</span>` : ''}</a>
                      <a href="${escapeHtml(workHref)}" class="tp-topic-tier-title">${escapeHtml(cleanTitle)}</a>
                    </article>`;
                  })
                  .join('')}</div>
              </div>`,
            )
            .join('')}</div>`;

    const bodyHtml = `
      <div class="tp-topic-page" data-topic-page data-topic-id="${escapeHtml(topic.id)}" data-topic-visibility="${vis}">
        <header class="tp-topic-hero">
          ${mosaicHtml}
          <div class="tp-topic-hero-body">
            <div class="tp-topic-title-row">
              <h1 class="serif-heading tp-topic-title">${escapeHtml(titleTrimmed)}</h1>
              ${visBadgeHtml}
            </div>
            ${showDesc ? `<p class="tp-topic-desc">${escapeHtml(descTrimmed)}</p>` : ''}
            <div class="tp-topic-meta-row">
              <div class="tp-topic-author-cluster">
                <a href="/@${encodedHandle}" class="tp-topic-author-link">
                  ${renderUserAvatarHtml({ handle: owner.handle, name: ownerDisplayName, avatarUrl: owner.avatarUrl, className: 'author-avatar tp-topic-author-avatar' })}
                  <span class="tp-topic-author-name">${escapeHtml(ownerDisplayName)}</span>
                  <span class="tp-topic-author-handle">@${escapeHtml(owner.handle)}</span>
                </a>
                ${followFormHtml}
              </div>
              <span class="tp-topic-count-strip" data-topic-count-strip>${escapeHtml(countStripText)}</span>
            </div>
            <div class="tp-topic-actions">
              <button type="button" class="tp-btn-outline tp-icon-btn tp-topic-copy-btn" data-copy-topic-url="/t/${escapeHtml(topic.id)}" title="${escapeHtml(t('topicPage.copyLink'))}" aria-label="${escapeHtml(t('topicPage.copyLink'))}">${LINK_ICON_SVG}<span class="sr-only">${escapeHtml(t('topicPage.copyLink'))}</span></button>
              <div class="tp-segmented-control tp-topic-view-switch" role="tablist" aria-label="${escapeHtml(t('topicPage.viewModeAria'))}">
                <button type="button" role="tab" class="tp-seg-btn${initialView === 'list' ? ' is-active' : ''}" data-topic-view-btn="list" aria-selected="${initialView === 'list' ? 'true' : 'false'}" aria-controls="tp-topic-panel-list">${escapeHtml(t('topicPage.viewList'))}</button>
                <button type="button" role="tab" class="tp-seg-btn${initialView === 'tier' ? ' is-active' : ''}" data-topic-view-btn="tier" aria-selected="${initialView === 'tier' ? 'true' : 'false'}" aria-controls="tp-topic-panel-tier">${escapeHtml(t('topicPage.viewTier'))}</button>
              </div>
              ${
                isOwner
                  ? `<a href="/@${encodedHandle}/poster?topic=${encodeURIComponent(topic.id)}" class="tp-btn-outline tp-icon-btn" title="${escapeHtml(t('topicPage.generatePoster'))}" aria-label="${escapeHtml(t('topicPage.generatePoster'))}">${POSTER_ICON_SVG}<span class="sr-only">${escapeHtml(t('topicPage.generatePoster'))}</span></a>
                     <a href="/@${encodedHandle}/topics/${encodeURIComponent(topic.id)}/edit?from=topic" class="tp-btn-outline tp-icon-btn" title="${escapeHtml(t('topicPage.editTopic'))}" aria-label="${escapeHtml(t('topicPage.editTopic'))}">${EDIT_ICON_SVG}<span class="sr-only">${escapeHtml(t('topicPage.editTopic'))}</span></a>`
                  : `<a href="${escapeHtml(visitorLibHref)}" class="tp-btn-outline tp-btn-sm tp-topic-lib-link">${escapeHtml(t('topicPage.viewInLibrary'))}</a>`
              }
            </div>
          </div>
        </header>
        ${ownerNoticeHtml}
        <section id="tp-topic-panel-list" class="tp-topic-panel" data-topic-view-panel="list" role="tabpanel"${initialView === 'list' ? '' : ' hidden'}>
          ${trackRowsHtml}
        </section>
        <section id="tp-topic-panel-tier" class="tp-topic-panel tp-topic-tier-panel" data-topic-view-panel="tier" role="tabpanel"${initialView === 'tier' ? '' : ' hidden'}>
          ${tierWallHtml}
        </section>
      </div>
    `;

    return renderPageLayout({
      title: `${titleTrimmed} · ${ownerDisplayName}`,
      activeNav: 'work',
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      og: buildTopicOpenGraph({ origin: siteOrigin, topic, owner, items }),
      robots: vis === 'unlisted' ? 'noindex,nofollow' : undefined,
    });
  });
}
