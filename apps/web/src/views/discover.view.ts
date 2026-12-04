import { escapeHtml } from '@touched/widgets';
import type {
  DemoArticle,
  DemoFootprint,
  DemoUserState,
  DemoWork,
  DiscoverFeedEntry,
  DiscoverFeedPageResult,
  DiscoverFollowingPerson,
  DiscoverViewerWorkState,
  ViewerMuteClientSummary,
} from '../data.js';
import { cleanWorkTitle, formatRatingCount, getCategoryBadgeLabel, getRatingSemanticLabel, localizedWorkTitle, t, withDisplayContext } from '../i18n.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { resolveLoginPath } from '../utils/auth-path.js';
import { articleToFeedEntry, collapseSameDayBatchRatings, compareChronoEntriesDesc } from '../utils/discover-feed-helpers.js';
import { sanitizeFollowedDirectNodes, type FollowedDirectNode } from '../utils/direct-node-dedup.js';
import { discoverTabHref, discoverWorkHref } from '../utils/discover-links.js';
import { buildDiscoverOpenGraph } from '../utils/opengraph.js';
import { renderPosterCard } from './cards.view.js';
import { renderWorkCoverBox } from './work-cover.js';
import { renderFollowingPeopleDialog, renderFollowingPeopleRailCard } from './discover-feed.js';
import { renderDiscoverFeedItemsHtml } from './discover-infinite-cards.js';

export interface DiscoverViewModel {
  display: RenderDisplayContext;
  siteOrigin?: string;
  activeLang: string;
  activeTab: 'latest' | 'following';
  impressions: DemoFootprint[];
  articles: DemoArticle[];
  hasFollowingStream: boolean;
  followingCount?: number;
  followingImpressions: DemoFootprint[];
  followingArticles: DemoArticle[];
  followingPeople?: DiscoverFollowingPerson[];
  followedDirectNodes?: FollowedDirectNode[];
  viewerStatesByWorkId?: Record<string, DiscoverViewerWorkState>;
  recommendedFeed?: DiscoverFeedPageResult;
  followingFeed?: DiscoverFeedPageResult;
  personalizationEnabled?: boolean;
  viewerRatedCount?: number;
  viewerMuted?: ViewerMuteClientSummary;
  wallPosters: DemoUserState[];
  tier5Featured: DemoUserState[];
  tier4Featured: DemoUserState[];
  works: Record<string, DemoWork>;
}

function fallbackFeedEntries(
  reviews: DemoFootprint[],
  posts: DemoArticle[],
  works: Record<string, DemoWork>,
  avatars: Record<string, string>,
  viewerStatesByWorkId?: Record<string, DiscoverViewerWorkState>,
): DiscoverFeedEntry[] {
  return [
    ...collapseSameDayBatchRatings({ reviews, works, avatars, viewerStatesByWorkId }),
    ...posts.map(art => articleToFeedEntry(art, works)),
  ].sort(compareChronoEntriesDesc);
}

function renderInfiniteFooter(opts: {
  panelKey: 'latest' | 'following';
  hasMore: boolean;
  hasItems: boolean;
}): string {
  const { panelKey, hasMore, hasItems } = opts;
  const endBody =
    panelKey === 'following'
      ? `<span>${escapeHtml(t('feed.endFollowing'))}</span><span class="tp-sep" aria-hidden="true">·</span><a href="${discoverTabHref('latest')}" class="tp-feed-end-cta" data-discover-tab-switch="latest">${escapeHtml(t('feed.goRecommendedCta'))}</a>`
      : `<span>${escapeHtml(t('feed.endRecommended'))}</span>`;
  return `<div class="tp-feed-footer" data-feed-footer="${panelKey}">
    <div class="tp-feed-sentinel" data-feed-sentinel="${panelKey}" aria-hidden="true"></div>
    <div class="tp-feed-loading" data-feed-loading="${panelKey}" role="status" hidden>
      <span class="tp-feed-spinner" aria-hidden="true"></span>
      <span>${escapeHtml(t('feed.loadingMore'))}</span>
    </div>
    <div class="tp-feed-error" data-feed-error="${panelKey}" role="alert" hidden>
      <span>${escapeHtml(t('feed.loadFailed'))}</span>
      <button type="button" class="tp-btn-outline tp-btn-sm" data-feed-retry="${panelKey}">${escapeHtml(t('feed.retry'))}</button>
    </div>
    <div class="tp-feed-end" data-feed-end="${panelKey}"${!hasMore && hasItems ? '' : ' hidden'}>${endBody}</div>
  </div>`;
}

export function renderDiscoverPage(vm: DiscoverViewModel): string {
  return withDisplayContext(vm.display, () => {
    const {
      display,
      impressions,
      articles,
      hasFollowingStream,
      followingCount = 0,
      followingImpressions,
      followingArticles,
      followingPeople = [],
      viewerStatesByWorkId,
      recommendedFeed,
      followingFeed,
      personalizationEnabled = true,
      viewerMuted,
      wallPosters,
      works,
    } = vm;
    const viewerHandle = display.viewer?.handle ?? null;
    const showFollowingTab = Boolean(viewerHandle) || hasFollowingStream;
    const effectiveTab: 'latest' | 'following' =
      showFollowingTab && vm.activeTab !== 'latest' ? 'following' : 'latest';

    const recItems =
      recommendedFeed?.items ??
      fallbackFeedEntries(impressions, articles, works, display.avatars, viewerStatesByWorkId);
    const folItems =
      followingFeed?.items ??
      fallbackFeedEntries(followingImpressions, followingArticles, works, display.avatars, viewerStatesByWorkId);

    const recHasMore = Boolean(recommendedFeed?.hasMore);
    const recNextCursor = recommendedFeed?.nextCursor ?? '';
    const folHasMore = Boolean(followingFeed?.hasMore);
    const folNextCursor = followingFeed?.nextCursor ?? '';

    const recRendered = renderDiscoverFeedItemsHtml({
      items: recItems,
      works,
      cloudContentBase: recommendedFeed?.cloudContentBase,
      localWorkByCloudId: recommendedFeed?.localWorkByCloudId,
      viewerHandle,
      viewerStatesByWorkId,
      tabName: 'latest',
      showDaySeparators: !(recommendedFeed?.personalized === true),
    });
    const folRendered = renderDiscoverFeedItemsHtml({
      items: folItems,
      works,
      cloudContentBase: followingFeed?.cloudContentBase,
      localWorkByCloudId: followingFeed?.localWorkByCloudId,
      viewerHandle,
      viewerStatesByWorkId,
      tabName: 'following',
    });

    const isColdEmpty = wallPosters.length === 0 && recItems.length === 0 && folItems.length === 0;
    const showColdEmpty = isColdEmpty && effectiveTab !== 'following';
    const latestItemsCount = recItems.length;
    const followingItemsCount = folItems.length;
    const activeItemsCount = effectiveTab === 'following' ? followingItemsCount : latestItemsCount;

    const reviewCountByWork = new Map<string, number>();
    for (const rev of impressions) {
      reviewCountByWork.set(rev.workId, (reviewCountByWork.get(rev.workId) || 0) + 1);
    }

    const searchEmptyCardHtml = `<div class="study-card tp-discover-search-empty" data-discover-search-empty hidden><p class="tp-discover-search-empty-text" data-default-text="${escapeHtml(t('wave2.discoverSearchEmpty'))}">${escapeHtml(t('wave2.discoverSearchEmpty'))}</p><button type="button" class="tp-btn-outline" data-discover-search-reset>${escapeHtml(t('wave2.clearSearch'))}</button></div>`;
    const followingEmptyAttrs = `data-following-count="${followingCount}" data-empty-zero="${escapeHtml(t('discover.subsEmptyTitle'))}" data-empty-all="${escapeHtml(t('discover.followingEmptyAll'))}" data-empty-review="${escapeHtml(t('discover.followingEmptyReviews'))}" data-empty-article="${escapeHtml(t('discover.followingEmptyPosts'))}"`;
    const followingInitialEmptyTitle =
      followingCount > 0 ? t('discover.followingEmptyAll') : t('discover.subsEmptyTitle');
    const subsEmptyCardHtml = `
      <section class="study-card tp-subs-empty-card" data-discover-subs-empty ${followingEmptyAttrs} aria-label="${escapeHtml(t('discover.tabFollowing'))}">
        <span class="tp-subs-empty-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </span>
        <h2 class="serif-heading tp-subs-empty-title">${escapeHtml(followingInitialEmptyTitle)}</h2>
        <div class="tp-subs-empty-actions">
          <a href="${discoverTabHref('latest')}" class="tp-btn-solid" data-discover-tab-switch="latest" data-subs-switch-latest>${escapeHtml(t('discover.subsEmptyLatestCta'))}</a>
          <button type="button" class="tp-btn-outline" data-discover-focus-search>${escapeHtml(t('discover.subsEmptySearchCta'))}</button>
        </div>
      </section>`;

    const coldEmptyHtml = `
    <section class="study-card tp-discover-empty" data-discover-empty aria-label="${t('discover')}">
      <div class="tp-discover-empty-inner">
        <span class="badge-mono badge-accent">touched.page</span>
        <h1 class="serif-heading tp-discover-empty-title">${t('discover.emptyTitle')}</h1>
        <p class="tp-discover-empty-desc">${t('discover.emptyDesc')}</p>
        <div class="tp-discover-empty-actions">
          ${viewerHandle
            ? `<a href="/@${escapeHtml(viewerHandle)}?tab=library" class="tp-btn-solid">${t('discover.emptyOpenSpaceCta')}</a>`
            : `<a href="${resolveLoginPath()}" class="tp-btn-solid">${t('discover.emptySignInCta')}</a>`}
          <a href="/extension.zip" class="tp-btn-outline" download="touched-page-extension.zip">${t('downloadBrowserExtension')}</a>
        </div>
      </div>
    </section>`;

    const renderWorksRailCard = (): string => {
      if (wallPosters.length === 0) return '';
      const cloudContentBase = recommendedFeed?.cloudContentBase ?? followingFeed?.cloudContentBase;
      const workHref = (id: string) => discoverWorkHref(id, cloudContentBase,
        (recommendedFeed?.localWorkByCloudId?.[id] ?? followingFeed?.localWorkByCloudId?.[id])?.workId);
      if (wallPosters.length === 1) {
        const st = wallPosters[0];
        const work = works[st.workId];
        const fullTitle = localizedWorkTitle(work) || st.workTitle;
        const displayTitle = cleanWorkTitle(fullTitle);
        const globalCat = work?.category || st.category;
        const mediaLabel = getCategoryBadgeLabel(globalCat, work?.subtype || st.subtype);
        const effectiveTier = st.rating || Math.round(Number(work?.ratingAverage) || 5);
        const tierLabel = getRatingSemanticLabel(effectiveTier) ?? t('saved3');
        const tierKey = st.rating || work?.ratingAverage ? String(effectiveTier) : 'ready';
        const count = Math.max(1, work?.ratingCount || reviewCountByWork.get(st.workId) || 1);
        const ratingCountText = formatRatingCount(count);
        return `<section class="study-card tp-discover-works-card" data-discover-trending-section aria-label="${escapeHtml(t('discover.findByWorkTitle'))}">
          <h2 class="serif-heading tp-discover-rail-title">${escapeHtml(t('discover.findByWorkTitle'))}</h2>
          <div class="tp-discover-work-sparse" data-discover-works-mode="sparse" data-work-id="${escapeHtml(st.workId)}">
            ${renderWorkCoverBox({ tag: 'a', href: workHref(st.workId), wrapClass: 'tp-discover-sparse-cover', coverUrl: work?.coverUrl, fallbackTitle: displayTitle, fallbackCategory: globalCat, alt: fullTitle, loading: 'lazy', isNsfw: isWorkNsfw(work) })}
            <div class="tp-discover-sparse-meta">
              <h3 class="tp-discover-sparse-title">
                <a href="${escapeHtml(workHref(st.workId))}">${escapeHtml(displayTitle)}<span class="sr-only"> ${escapeHtml(fullTitle)}</span></a>
              </h3>
              <div class="tp-discover-sparse-badges">
                <span class="badge-mono badge-accent">${escapeHtml(mediaLabel)}</span>
                <span class="tp-discover-sparse-tier" data-tier="${escapeHtml(tierKey)}">${escapeHtml(tierLabel)}</span>
              </div>
              <div class="tp-discover-sparse-count">${escapeHtml(ratingCountText)}</div>
              <a href="${escapeHtml(workHref(st.workId))}" class="tp-discover-sparse-cta">${escapeHtml(t('discover.viewWorkReviewsCta'))}<span aria-hidden="true"> →</span></a>
            </div>
          </div>
        </section>`;
      }
      const gridLimit = wallPosters.length >= 6 ? 6 : wallPosters.length >= 4 ? 4 : wallPosters.length;
      return `<section class="study-card tp-discover-works-card" data-discover-trending-section aria-label="${escapeHtml(t('discover.findByWorkTitle'))}">
        <h2 class="serif-heading tp-discover-rail-title">${escapeHtml(t('discover.findByWorkTitle'))}</h2>
        <div class="tp-discover-works-grid" data-discover-works-mode="grid">
          ${wallPosters
            .slice(0, gridLimit)
            .map((st, idx) => {
              const work = works[st.workId];
              const mediaLabel = getCategoryBadgeLabel(work?.category || st.category, work?.subtype || st.subtype);
              const count = Math.max(1, work?.ratingCount || reviewCountByWork.get(st.workId) || 1);
              const metaSub = [formatRatingCount(count), mediaLabel].filter(Boolean).join(' · ');
              return renderPosterCard(st, works, idx, { subtitleOverride: metaSub, workHref: workHref(st.workId), ignorePersonalOverlay: true });
            })
            .join('')}
        </div>
      </section>`;
    };

    const followingPeopleCardHtml = showFollowingTab
      ? renderFollowingPeopleRailCard({
          people: followingPeople,
          followingCount,
          viewerHandle,
          works,
          visible: effectiveTab === 'following',
        })
      : '';
    const followingDialogHtml = showFollowingTab
      ? renderFollowingPeopleDialog({
          people: followingPeople,
          followingCount,
          viewerHandle,
        })
      : '';

    const externalNodesPanelHtml = showFollowingTab
      ? `<section class="study-card tp-ext-nodes-card is-collapsed" data-external-nodes-panel${effectiveTab === 'following' ? '' : ' hidden'} aria-label="${escapeHtml(t('protocol.extNodesTitle'))}">
          <button type="button" class="tp-ext-nodes-head-btn" data-ext-nodes-toggle aria-expanded="false" aria-label="${escapeHtml(t('protocol.extNodesTitle'))}">
            <span class="tp-ext-nodes-head-left">
              <span class="serif-heading tp-discover-rail-title">${escapeHtml(t('protocol.extNodesTitle'))}</span>
              <span class="tp-ext-nodes-meta" data-external-nodes-count hidden></span>
            </span>
            <svg class="tp-ext-nodes-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="tp-ext-nodes-body">
            <form class="tp-ext-nodes-form" data-external-node-form novalidate>
              <input type="url" name="nodeUrl" class="tp-ext-nodes-input" data-external-node-input placeholder="${escapeHtml(t('protocol.extNodesPlaceholder'))}" aria-label="${escapeHtml(t('protocol.extNodesTitle'))}" autocomplete="off" spellcheck="false" />
              <button type="submit" class="tp-btn-solid tp-btn-sm tp-ext-nodes-submit" data-external-node-submit>${escapeHtml(t('protocol.extNodesSubscribe'))}</button>
            </form>
            <p class="tp-ext-nodes-status" data-external-nodes-status role="status" aria-live="polite" hidden></p>
            <div class="tp-ext-nodes-list" data-external-nodes-list role="list"></div>
          </div>
        </section>`
      : '';

    const prefTooltip = personalizationEnabled
      ? t('feed.personalizationOnTooltip')
      : t('feed.personalizationOffTooltip');
    const personalizationToggleHtml = viewerHandle
      ? `<button type="button" class="tp-pref-toggle-pill${personalizationEnabled ? ' is-on' : ''}" data-personalization-toggle role="switch" aria-checked="${personalizationEnabled ? 'true' : 'false'}" title="${escapeHtml(prefTooltip)}" data-tooltip-on="${escapeHtml(t('feed.personalizationOnTooltip'))}" data-tooltip-off="${escapeHtml(t('feed.personalizationOffTooltip'))}"${effectiveTab === 'following' ? ' hidden' : ''}>
          <span class="tp-pref-dot" aria-hidden="true"></span>
          <span>${escapeHtml(t('feed.personalizationToggle'))}</span>
        </button>`
      : '';

    const viewerMutesScriptHtml =
      viewerHandle && viewerMuted
        ? `<script type="application/json" id="tp-viewer-mutes-data">${JSON.stringify(viewerMuted).replace(/</g, '\\u003c')}</script>`
        : '';
    const sanitizedFollowedNodes = showFollowingTab ? sanitizeFollowedDirectNodes(vm.followedDirectNodes ?? []) : [];
    const followedNodesScriptHtml =
      sanitizedFollowedNodes.length > 0
        ? `<script type="application/json" id="tp-followed-nodes-data">${JSON.stringify(sanitizedFollowedNodes).replace(/</g, '\\u003c')}</script>`
        : '';

    const searchClearIconSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    const searchIconSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
    const bodyHtml = showColdEmpty ? coldEmptyHtml : `
    <div class="tp-discover-layout" data-discover-lang="${escapeHtml(vm.activeLang || 'all')}">
      <h1 class="sr-only">${escapeHtml(t('discover'))}</h1>
      <div class="tp-discover-main">
        <div class="tp-discover-sticky-head tp-mobile-smart-sticky" data-mobile-smart-sticky>
          <form method="GET" action="/works/search" role="search" class="np-search-input-wrap tp-discover-search-wrap tp-discover-mob-search" data-discover-search-form>
            <input type="hidden" name="from" value="discover" />
            <button type="submit" class="tp-discover-search-submit" aria-label="${escapeHtml(t('catalog.searchSubmitBtn'))}">${searchIconSvg}</button>
            <input type="search" name="q" class="np-search-input" data-discover-search-mob placeholder="${escapeHtml(t('discover.searchPlaceholder'))}" aria-label="${escapeHtml(t('discover.searchAria'))}" enterkeyhint="search" autocomplete="off" />
            <button type="button" class="pn-search-clear tp-discover-search-clear" data-discover-search-clear hidden aria-label="${escapeHtml(t('wave2.clearSearch'))}">${searchClearIconSvg}</button>
          </form>
          <div class="tp-discover-filter-bar">
            <div class="np-feed-filter-group pill-bar" role="group" aria-label="${t('filter')}">
              <button type="button" class="pill is-active" data-feed-filter="all" aria-pressed="true">${t('all')}</button>
              <button type="button" class="pill" data-feed-filter="review" aria-pressed="false">${t('logs')}</button>
              <button type="button" class="pill" data-feed-filter="article" aria-pressed="false">${t('article')}</button>
            </div>
            <div class="tp-discover-filter-right">
              ${personalizationToggleHtml}
              <span class="badge-mono tp-discover-live-count" data-discover-live-count aria-live="polite">${activeItemsCount}</span>
            </div>
          </div>
        </div>

        ${showFollowingTab ? `<div data-tab-panel="following" data-np-tab-panel="following" style="${effectiveTab === 'following' ? '' : 'display:none;'}" data-discover-panel="following" data-feed-tab="following" ${followingEmptyAttrs} data-feed-next-cursor="${escapeHtml(folNextCursor)}" data-feed-has-more="${folHasMore ? 'true' : 'false'}" data-feed-last-day="${escapeHtml(folRendered.lastDayKey)}">
          ${followingItemsCount > 0
            ? `<div class="tp-discover-stream" data-following-stream data-feed-stream="following">${folRendered.html}</div>${searchEmptyCardHtml}${renderInfiniteFooter({ panelKey: 'following', hasMore: folHasMore, hasItems: true })}`
            : `<div class="tp-discover-stream" data-following-stream data-feed-stream="following" hidden></div>${subsEmptyCardHtml}${searchEmptyCardHtml}${renderInfiniteFooter({ panelKey: 'following', hasMore: false, hasItems: false })}`}
        </div>` : ''}

        <div data-tab-panel="latest" data-np-tab-panel="latest" style="${effectiveTab === 'latest' ? '' : 'display:none;'}" data-discover-panel="recommended" data-feed-tab="recommended" data-feed-next-cursor="${escapeHtml(recNextCursor)}" data-feed-has-more="${recHasMore ? 'true' : 'false'}" data-feed-last-day="${escapeHtml(recRendered.lastDayKey)}" data-feed-personalized="${personalizationEnabled ? '1' : '0'}">
          ${latestItemsCount > 0
            ? `<div class="tp-discover-stream" data-feed-stream="latest">${recRendered.html}</div>${searchEmptyCardHtml}${renderInfiniteFooter({ panelKey: 'latest', hasMore: recHasMore, hasItems: true })}`
            : `<div class="tp-discover-stream" data-feed-stream="latest" hidden></div><div class="tp-quiet-empty-row" data-discover-empty-row><p>${t('discover.emptyStreamHint')}</p></div>${searchEmptyCardHtml}${renderInfiniteFooter({ panelKey: 'latest', hasMore: false, hasItems: false })}`}
        </div>
      </div>

      <aside class="tp-discover-rail" aria-label="${escapeHtml(t('discover.findByWorkTitle'))}">
        <form method="GET" action="/works/search" role="search" class="np-search-input-wrap tp-discover-search-wrap" data-discover-search-form>
          <input type="hidden" name="from" value="discover" />
          <button type="submit" class="tp-discover-search-submit" aria-label="${escapeHtml(t('catalog.searchSubmitBtn'))}">${searchIconSvg}</button>
          <input type="search" id="np-discover-search" name="q" class="np-search-input" placeholder="${escapeHtml(t('discover.searchPlaceholder'))}" aria-label="${escapeHtml(t('discover.searchAria'))}" enterkeyhint="search" autocomplete="off" />
          <button type="button" class="pn-search-clear tp-discover-search-clear" data-discover-search-clear hidden aria-label="${escapeHtml(t('wave2.clearSearch'))}">${searchClearIconSvg}</button>
        </form>
        ${followingPeopleCardHtml}
        ${renderWorksRailCard()}
        ${externalNodesPanelHtml}
      </aside>
      ${followingDialogHtml}${viewerMutesScriptHtml}${followedNodesScriptHtml}
    </div>`;

    const customSpaceTabs: CustomSpaceTabItem[] | undefined = viewerHandle && !showColdEmpty
      ? [
          {
            id: 'latest',
            label: t('discover.pillHome'),
            href: discoverTabHref('latest'),
            active: effectiveTab === 'latest',
            role: 'tab',
            ariaSelected: effectiveTab === 'latest',
            discoverTab: 'latest',
          },
          {
            id: 'following',
            label: t('discover.pillFollowing'),
            href: discoverTabHref('following'),
            active: effectiveTab === 'following',
            role: 'tab',
            ariaSelected: effectiveTab === 'following',
            discoverTab: 'following',
          },
        ]
      : undefined;

    return renderPageLayout({
      title: t('discoverMeetThroughWorksAndWords'),
      activeNav: 'discover',
      customSpaceTabs,
      customSpaceTabsLabel: t('discover'),
      bodyHtml,
      locale: display.locale,
      currentUser: display.viewer,
      tierLabels: display.tierLabels,
      avatars: display.avatars,
      og: buildDiscoverOpenGraph({ origin: vm.siteOrigin || 'https://touched.page', wallPosters, works }),
    });
  });
}
