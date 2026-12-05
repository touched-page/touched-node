import { escapeHtml } from '@touched/widgets';
import { isQualifyingReviewState, type DemoArticle, type DemoFootprint, type DemoUserState, type DemoWork } from '../data.js';
import type { CommunityWorkTag, ReviewerSocialContext } from '../data/repository.js';
import { workImageUrl, cleanWorkTitle as cleanTitle, formatRatingCount, formatWorkTitleRef, t, getBaseRatingSemanticLabel, getRatingSemanticLabel, getCategoryBadgeLabel, getSystemList, localizedWorkTitle, resolveWorkOriginalSubtitle, localizedCreator, withDisplayContext } from '../i18n.js';
import { isWorkNsfw, shouldBlurNsfwCover } from '../utils/nsfw.js';
import {
  resolvePersonalBackdropUrl,
  resolvePersonalCategory,
  resolvePersonalCreator,
  resolvePersonalNsfw,
  resolvePersonalReleaseYear,
  resolvePersonalSubtype,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import { buildLoginHref, resolveLoginPath } from '../utils/auth-path.js';
import { buildWorkOpenGraph } from '../utils/opengraph.js';
import { splitReviewQuoteAndBody } from '../utils/limits.js';
import { renderReviewInlineHtml } from '../utils/review-inline.js';
import { resolveWorkSortParam } from '../utils/taste-affinity.js';
import {
  buildWorkFilterHref,
  computeWorkTierBreakdown,
  effectiveReviewTier,
  parseWorkTabParam,
  parseWorkTierParam,
  WORK_TIER_LEVELS,
  type WorkDetailTab,
  type WorkTierFilter,
} from '../utils/work-discovery.js';
import { renderPosterCard, renderFootprintCard, renderArticleCard } from './cards.view.js';
import { renderGroupedSourcePillsHtml } from './space-library.view.js';
import { filterPublicSourceRefs } from '../utils/verified-sources.js';
import { renderWorkCoverBox, resolveWorkCoverUrl } from './work-cover.js';

export interface WorkPageViewModel {
  display: RenderDisplayContext;
  siteOrigin?: string;
  work: DemoWork;
  relatedWorks: Array<{ work: DemoWork; relationLabel: string }>;
  impressions: DemoFootprint[];
  articles: DemoArticle[];
  alsoLikedStates: DemoUserState[];
  communityTags?: CommunityWorkTag[];
  worksMap: Record<string, DemoWork>;
  viewerWorkState: DemoUserState | null;
  viewerRatedCount?: number;
  viewerMutedWorkId?: string | null;
  reviewerContextByHandle?: Record<string, ReviewerSocialContext>;
  langParam: string;
  sort?: string;
  tierParam?: WorkTierFilter;
  tabParam?: WorkDetailTab;
}

export function renderWorkPageHtml(vm: WorkPageViewModel): string {
  return withDisplayContext(vm.display, () => {
    const {
      work,
      relatedWorks,
      impressions,
      articles,
      alsoLikedStates,
      worksMap,
      viewerWorkState,
      reviewerContextByHandle = {},
    } = vm;
    const activeTier = parseWorkTierParam(vm.tierParam);
    const activeTab = parseWorkTabParam(vm.tabParam);
    const viewerHandle = vm.display.viewer?.handle ?? null;
    const activeSort = resolveWorkSortParam(vm.sort, Boolean(viewerHandle));
    const seenReviewAuthors = new Set<string>();
    const uniqueReviews = impressions.filter(item => {
      const key = (item.userHandle || item.id).toLowerCase();
      if (seenReviewAuthors.has(key)) return false;
      seenReviewAuthors.add(key);
      return true;
    });
    const tierBreakdown = computeWorkTierBreakdown(uniqueReviews);
    const filteredReviews =
      activeTier === 'all'
        ? uniqueReviews
        : uniqueReviews.filter(review => String(effectiveReviewTier(review) ?? '') === activeTier);
    const currentWorkHref = buildWorkFilterHref(work.id, { sort: activeSort, tier: activeTier, tab: activeTab });
    const resetHref = buildWorkFilterHref(work.id, {
      sort: activeSort,
      tier: 'all',
      tab: 'reviews',
    });
    const reviewsTabHref = buildWorkFilterHref(work.id, { sort: activeSort, tier: activeTier, tab: 'reviews' });
    const postsTabHref = buildWorkFilterHref(work.id, { sort: activeSort, tier: 'all', tab: 'posts' });
    const tasteHref = buildWorkFilterHref(work.id, { sort: 'taste', tier: activeTier, tab: activeTab });
    const tasteLinkHref = viewerHandle ? tasteHref : buildLoginHref(tasteHref);
    const latestHref = buildWorkFilterHref(work.id, { sort: 'latest', tier: activeTier, tab: activeTab });
    const topHref = buildWorkFilterHref(work.id, { sort: 'top', tier: activeTier, tab: activeTab });
    const writePostHref = viewerHandle
      ? `/@${encodeURIComponent(viewerHandle)}/blog/new?workId=${encodeURIComponent(work.id)}`
      : buildLoginHref(`/write?work=${encodeURIComponent(work.id)}`);
    const gridIconSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/></svg>';
    const listIconSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>';
    const isCollectedByViewer = Boolean(viewerHandle && viewerWorkState && getSystemList(viewerWorkState) !== 'archive');
    const workFullTitle = localizedWorkTitle(work);
    const globalCleanTitle = cleanTitle(workFullTitle);
    const workDisplayTitle = isCollectedByViewer
      ? resolvePersonalTitle(viewerWorkState, globalCleanTitle)
      : globalCleanTitle;
    const originalSubtitle = resolveWorkOriginalSubtitle(work, workDisplayTitle);
    const effectiveCategory = isCollectedByViewer ? resolvePersonalCategory(viewerWorkState, work) : work.category;
    const effectiveSubtype = isCollectedByViewer ? resolvePersonalSubtype(viewerWorkState, work) : work.subtype;
    const workCreator = (
      isCollectedByViewer
        ? (resolvePersonalCreator(viewerWorkState, work, localizedCreator(work)) || '')
        : localizedCreator(work)
    ).trim();
    const effectiveReleaseYear = isCollectedByViewer
      ? (resolvePersonalReleaseYear(viewerWorkState, work) ?? 0)
      : (work.releaseYear || 0);
    const globalWorkNsfw = isWorkNsfw(work);
    const workNsfw = isCollectedByViewer
      ? resolvePersonalNsfw({ state: viewerWorkState, work, isOwner: true })
      : globalWorkNsfw;
    const coverNoProxy = globalWorkNsfw || workNsfw;
    const workCover = resolveWorkCoverUrl({
      customCoverUrl: isCollectedByViewer ? viewerWorkState?.customCoverUrl : undefined,
      coverUrl: work.coverUrl,
      isOwner: isCollectedByViewer,
      fallbackTitle: workDisplayTitle,
      fallbackCategory: effectiveCategory,
      isNsfw: workNsfw,
      noProxy: coverNoProxy,
    });
    const backdropSrc = isCollectedByViewer
      ? (resolvePersonalBackdropUrl({
          customBackdropUrl: viewerWorkState?.customBackdropUrl,
          globalBackdropUrl: work.backdropUrl,
          isOwner: true,
        }) || workCover.rawUrl)
      : (work.backdropUrl || workCover.rawUrl);
    const ratedReviewScores = uniqueReviews
      .map(item => effectiveReviewTier(item))
      .filter((tier): tier is 1 | 2 | 3 | 4 | 5 => tier !== undefined);
    const effectiveRatingCount = work.ratingCount > 0 ? work.ratingCount : ratedReviewScores.length;
    const effectiveRatingAvgNum =
      work.ratingCount > 0 && Number(work.ratingAverage) > 0
        ? Number(work.ratingAverage)
        : ratedReviewScores.length > 0
          ? ratedReviewScores.reduce((sum, score) => sum + score, 0) / ratedReviewScores.length
          : 0;
    const effectiveTierBadge = effectiveRatingAvgNum > 0 ? Math.min(5, Math.max(1, Math.round(effectiveRatingAvgNum))) : 0;
    const effectiveRatingSummary = effectiveRatingAvgNum > 0 ? effectiveRatingAvgNum.toFixed(1) : work.ratingAverage;
    const leadQuote =
      viewerHandle && viewerWorkState && isQualifyingReviewState(viewerWorkState)
        ? splitReviewQuoteAndBody(viewerWorkState.summaryNote || '').quote
        : '';
    const showTasteZeroHint = Boolean(
      viewerHandle && activeSort === 'taste' && vm.viewerRatedCount === 0 && uniqueReviews.length > 0,
    );
    const reviewSecDensityClass =
      filteredReviews.length === 1
        ? ' is-single-review'
        : filteredReviews.length === 2
          ? ' is-two-reviews'
          : '';
    const reviewsListClass =
      filteredReviews.length === 1
        ? 'tp-reviews-single'
        : filteredReviews.length === 2
          ? 'tp-reviews-two'
          : 'np-masonry';

    const workCategoryLabel = getCategoryBadgeLabel(effectiveCategory, effectiveSubtype).trim();
    const heroMetaParts = [
      formatRatingCount(effectiveRatingCount),
      workCategoryLabel,
      effectiveReleaseYear > 0 ? String(effectiveReleaseYear) : '',
      workCreator,
      workNsfw && shouldBlurNsfwCover() ? 'NSFW' : '',
    ].filter(Boolean);
    const editWorkHref = viewerHandle
      ? `/@${encodeURIComponent(viewerHandle)}/works/${encodeURIComponent(work.id)}/edit?from=work`
      : buildLoginHref(currentWorkHref);
    const editPenSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
    const heroPrimaryBtnHtml = viewerHandle
      ? isCollectedByViewer
        ? `<a href="${escapeHtml(editWorkHref)}" class="pn-btn-primary emby-primary-cta" data-work-hero-primary="edit">${editPenSvg}<span>${escapeHtml(t('work.editMyReview'))}</span></a>`
        : `<button type="button" id="pn-stage-collect-btn" class="pn-btn-primary emby-primary-cta" data-pn-collect-work="${escapeHtml(work.id)}" data-collect-title="${escapeHtml(workDisplayTitle)}" data-collect-surface="work" data-collected="false" data-work-hero-primary="collect">+ ${t('library.collectToMyLib')}</button>`
      : `<a href="${escapeHtml(buildLoginHref(currentWorkHref))}" class="pn-btn-primary emby-primary-cta" data-work-hero-primary="collect">+ ${t('library.collectToMyLib')}</a>`;
    const heroQuickEditIconHtml = viewerHandle && !isCollectedByViewer
      ? `<a href="${escapeHtml(editWorkHref)}" class="emby-pill-btn tp-icon-btn" title="${escapeHtml(t('recordThoughts'))}" aria-label="${escapeHtml(t('recordThoughts'))}">${editPenSvg}<span class="sr-only">${t('recordThoughts')}</span></a>`
      : '';
    const ambientBgHtml = coverNoProxy
      ? `<div class="emby-ambient-bg is-nsfw-neutral" aria-hidden="true"></div>`
      : `<div class="emby-ambient-bg" style="background-image:url(${escapeHtml(JSON.stringify(workImageUrl(backdropSrc, false)))});" aria-hidden="true"></div>`;
    const confirmedPublicSourceRefs = filterPublicSourceRefs(work.sourceRefs);
    const visibleSourceRefs = filterPublicSourceRefs(work.sourceRefs, { includePending: isCollectedByViewer });
    const communityTags = (vm.communityTags ?? []).slice(0, 5);
    const communityTagsHtml =
      communityTags.length > 0
        ? `<div class="tp-work-community-tags" data-work-community-tags>${communityTags
            .map(
              (ct) =>
                `<span class="tp-work-community-tag" data-community-tag="${escapeHtml(ct.tag)}" title="${escapeHtml(t('work.communityTagTitle', { count: ct.count }))}">#${escapeHtml(ct.tag)}</span>`,
            )
            .join('')}</div>`
        : '';

    const bodyHtml = `
      <div class="tp-work-page-shell">
      <section class="emby-ambient-shell" data-part-ref="Episode 11" data-discussion-policy="${t('discussionPolicy')}">
        ${ambientBgHtml}
        <div class="emby-hero-stage">
          ${renderWorkCoverBox({ tag: 'div', wrapClass: 'emby-poster-frame', wrapAttrs: 'data-work-cover', src: workCover.src, alt: t('coverTitle', { title: escapeHtml(workDisplayTitle) }), rawAlt: true, isNsfw: workNsfw, noProxy: coverNoProxy, lightbox: true })}
          <div>
            <h1 class="serif-heading" style="font-size:2.35rem;color:var(--tp-ink);margin:0 0 ${originalSubtitle ? '0.24rem' : '0.65rem'};">
              ${escapeHtml(workDisplayTitle)}${workDisplayTitle !== workFullTitle ? `<span class="sr-only"> ${escapeHtml(workFullTitle)}</span>` : ''}
            </h1>
            ${originalSubtitle ? `<p class="tp-work-original-subtitle" data-work-original-subtitle>${escapeHtml(originalSubtitle)}</p>` : ''}

            <!-- Emby Unified 1-Line Unboxed Metadata Ribbon -->
            <div class="emby-meta-ribbon" data-rating-summary="${escapeHtml(effectiveRatingSummary)}">
              ${effectiveTierBadge > 0 ? `<span class="np-ruby-badge" data-tier="${effectiveTierBadge}">${escapeHtml(getRatingSemanticLabel(effectiveTierBadge) ?? t('unforgettable'))}</span>` : ''}
              ${heroMetaParts.map((part) => `<span class="emby-meta-part">${escapeHtml(part)}</span>`).join('')}
            </div>

            ${communityTagsHtml}

            ${work.topicTags.length > 0 ? `<div class="pill-bar emby-pov-bar">${work.topicTags.map((tag) => `<a href="/pov/${encodeURIComponent(tag)}" class="badge-mono badge-topic">#${escapeHtml(tag)}</a>`).join('')}</div>` : ''}

            <!-- Emby Unified 36px Action Bar -->
            <div class="emby-action-bar">
              ${heroPrimaryBtnHtml}
              <span class="sr-only">${t('revisit')}${viewerWorkState?.reconsumeCount ? ` (${t('revisitCount', { count: viewerWorkState.reconsumeCount })})` : ''}</span>
              <div class="emby-action-icons">
                ${heroQuickEditIconHtml}
                ${renderGroupedSourcePillsHtml(visibleSourceRefs, 'emby-pill-btn')}
                <a href="/studio?workId=${encodeURIComponent(work.id)}${confirmedPublicSourceRefs[0]?.canonicalUrl ? `&amp;url=${encodeURIComponent(confirmedPublicSourceRefs[0].canonicalUrl)}` : ''}" class="emby-pill-btn tp-icon-btn" title="${escapeHtml(t('embed'))} · ${escapeHtml(t('embedHint'))}" aria-label="${escapeHtml(t('embed'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg><span class="sr-only">${t('embed')}</span></a>
                ${viewerHandle ? `<button type="button" class="emby-pill-btn tp-icon-btn tp-work-mute-btn${vm.viewerMutedWorkId ? ' is-muted' : ''}" data-work-page-mute-btn data-work-id="${escapeHtml(work.id)}" data-work-title="${escapeHtml(workDisplayTitle)}" data-mute-id="${escapeHtml(vm.viewerMutedWorkId || '')}" aria-pressed="${vm.viewerMutedWorkId ? 'true' : 'false'}" title="${escapeHtml(vm.viewerMutedWorkId ? t('mute.unmuteThisWork') : t('mute.hideThisWork'))}" aria-label="${escapeHtml(vm.viewerMutedWorkId ? t('mute.unmuteThisWork') : t('mute.hideThisWork'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg><span class="sr-only">${escapeHtml(t('mute.hideThisWork'))}</span></button><button type="button" class="emby-pill-btn tp-icon-btn tp-work-report-btn" data-report-trigger data-report-target-type="work" data-report-target-id="${escapeHtml(work.id)}" data-report-work-id="${escapeHtml(work.id)}" data-report-label="${escapeHtml(formatWorkTitleRef(workDisplayTitle))}" title="${escapeHtml(t('guardrails.reportAction'))}" aria-label="${escapeHtml(t('guardrails.reportAction'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg><span class="sr-only">${escapeHtml(t('guardrails.reportAction'))}</span></button>` : ''}
              </div>
            </div>

            ${
              leadQuote
                ? `<!-- Emby Synopsis / Resonance Quote Directly on Blurred Ambient Background -->
            <blockquote class="pn-editorial-quote" style="max-width:820px;margin:0.85rem 0 0;">
              ${renderReviewInlineHtml(leadQuote)}
            </blockquote>`
                : ''
            }
          </div>
        </div>

        ${
          relatedWorks.length > 0
            ? `<div style="position:relative;z-index:2;margin-top:2.25rem;padding-top:1.5rem;border-top:1px solid var(--tp-border-strong);">
                <h2 class="serif-heading" style="font-size:1.18rem;color:var(--tp-ink);margin-bottom:0.9rem;">${t('relatedWorks')}</h2>
                <div class="emby-poster-wall" style="grid-template-columns:repeat(auto-fill,minmax(145px,160px));">
                  ${relatedWorks
                    .map(({ work: rw, relationLabel: rawRelationLabel }, idx) => {
                      const rwFullTitle = localizedWorkTitle(rw);
                      const rwTier = Math.round(Number(rw.ratingAverage) || 5);
                      const relationLabel = rawRelationLabel.replace(/\s*·\s*[A-Z_]+$/g, '').trim();
                      const localizedRelation = relationLabel === '原声集' ? t('work.relation.soundtrack')
                        : relationLabel === '同好电波' ? t('work.relation.resonantWorks') : relationLabel;
                      return `
                        <article class="poster-card" style="--stagger-index:${idx};">
                          ${renderWorkCoverBox({ tag: 'a', href: `/works/${rw.id}`, wrapClass: 'poster-art-wrap', wrapAttrs: 'style="text-decoration:none;"', coverUrl: rw.coverUrl, fallbackTitle: cleanTitle(rwFullTitle), fallbackCategory: rw.category, alt: rwFullTitle, loading: 'lazy', isNsfw: isWorkNsfw(rw), beforeImgHtml: `<span class="poster-badge-tr" data-tier="${rwTier}">${escapeHtml(getRatingSemanticLabel(rwTier) ?? t('unforgettable'))}</span>` })}
                          <div class="poster-meta">
                            <h3 class="poster-title"><a href="/works/${escapeHtml(rw.id)}" style="color:var(--tp-ink);">${escapeHtml(cleanTitle(rwFullTitle))}<span class="sr-only"> ${escapeHtml(rwFullTitle)}</span></a></h3>
                            <div class="poster-sub" style="color:var(--tp-ink-secondary);">${escapeHtml(localizedRelation)}</div>
                          </div>
                        </article>
                      `;
                    })
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </section>

      <section class="section-panel tp-work-reviews-sec${reviewSecDensityClass}" data-work-reviews-region data-work-active-tab="${activeTab}" data-work-layout="grid" data-work-id="${escapeHtml(work.id)}" data-work-sort-active="${activeSort}" data-work-tier-active="${activeTier}" data-work-has-viewer="${viewerHandle ? '1' : '0'}" data-work-login-path="${escapeHtml(resolveLoginPath())}" aria-label="${escapeHtml(t('work.tabsAria'))}">
        <div class="section-title-row tp-work-tabs-toolbar">
          <div class="tp-work-dual-tabs" role="tablist" aria-label="${escapeHtml(t('work.tabsAria'))}">
            <a role="tab" aria-selected="${activeTab === 'reviews' ? 'true' : 'false'}" class="tp-work-dual-tab${activeTab === 'reviews' ? ' is-active' : ''}" href="${escapeHtml(reviewsTabHref)}" data-work-tab="reviews"><span>${escapeHtml(t('logs'))}</span><span class="tp-work-tab-count" data-work-tab-count="reviews">${uniqueReviews.length}</span></a>
            <a role="tab" aria-selected="${activeTab === 'posts' ? 'true' : 'false'}" class="tp-work-dual-tab${activeTab === 'posts' ? ' is-active' : ''}" href="${escapeHtml(postsTabHref)}" data-work-tab="posts"><span>${escapeHtml(t('article'))}</span><span class="tp-work-tab-count" data-work-tab-count="posts">${articles.length}</span></a>
          </div>
          <div class="tp-work-toolbar-right">
            <nav class="pill-bar tp-work-sort-bar" data-work-sort-bar aria-label="${escapeHtml(t('shortReviews'))}">
              <a class="pill ${activeSort === 'taste' ? 'is-active' : ''}" href="${escapeHtml(tasteLinkHref)}" data-work-sort="taste"${!viewerHandle ? ' data-work-sort-guest' : ''} aria-pressed="${activeSort === 'taste' ? 'true' : 'false'}"${activeSort === 'taste' ? ' aria-current="true"' : ''}>${escapeHtml(t('work.sortTaste'))}</a>
              <a class="pill ${activeSort === 'latest' ? 'is-active' : ''}" href="${escapeHtml(latestHref)}" data-work-sort="latest" aria-pressed="${activeSort === 'latest' ? 'true' : 'false'}"${activeSort === 'latest' ? ' aria-current="true"' : ''}>${escapeHtml(t('work.sortLatest'))}</a>
              <a class="pill ${activeSort === 'top' ? 'is-active' : ''}" href="${escapeHtml(topHref)}" data-work-sort="top" aria-pressed="${activeSort === 'top' ? 'true' : 'false'}"${activeSort === 'top' ? ' aria-current="true"' : ''}>${escapeHtml(t('work.sortTop'))}</a>
            </nav>
            <div class="tp-work-layout-toggle" role="group" aria-label="${escapeHtml(t('work.layoutGrid'))}" data-work-layout-toggle>
              <button type="button" class="tp-work-layout-btn is-active" data-work-layout-btn="grid" aria-pressed="true" title="${escapeHtml(t('work.layoutGrid'))}" aria-label="${escapeHtml(t('work.layoutGrid'))}">${gridIconSvg}<span class="sr-only">${escapeHtml(t('work.layoutGrid'))}</span></button>
              <button type="button" class="tp-work-layout-btn" data-work-layout-btn="list" aria-pressed="false" title="${escapeHtml(t('work.layoutList'))}" aria-label="${escapeHtml(t('work.layoutList'))}">${listIconSvg}<span class="sr-only">${escapeHtml(t('work.layoutList'))}</span></button>
            </div>
          </div>
        </div>
        <div class="tp-work-tab-panel" role="tabpanel" data-work-tab-panel="reviews"${activeTab === 'reviews' ? '' : ' hidden'}>
          <nav class="pill-bar tp-work-tier-bar" data-work-tier-filter aria-label="${escapeHtml(t('work.tierFilterLabel'))}">
            <a class="pill tp-work-tier-pill ${activeTier === 'all' ? 'is-active' : ''}" href="${escapeHtml(buildWorkFilterHref(work.id, { sort: activeSort, tier: 'all', tab: 'reviews' }))}" data-work-tier-pill="all"${activeTier === 'all' ? ' aria-current="true"' : ''}><span>${escapeHtml(t('all'))}</span><span class="tp-tier-pill-count" data-tier-count="all">${tierBreakdown.total}</span></a>
            ${WORK_TIER_LEVELS.map(level => {
              const key = String(level) as '5' | '4' | '3' | '2' | '1';
              const count = tierBreakdown.counts[key];
              const isActive = activeTier === key;
              const label = getBaseRatingSemanticLabel(level) ?? '';
              return `<a class="pill tp-work-tier-pill${isActive ? ' is-active' : ''}${count === 0 ? ' is-zero' : ''}" href="${escapeHtml(buildWorkFilterHref(work.id, { sort: activeSort, tier: key, tab: 'reviews' }))}" data-work-tier-pill="${key}"${isActive ? ' aria-current="true"' : ''}><span>${escapeHtml(label)}</span><span class="tp-tier-pill-count" data-tier-count="${key}">${count}</span></a>`;
            }).join('')}
          </nav>
          <div class="tp-work-inline-loader" data-work-inline-loader="reviews" aria-hidden="true"><span class="tp-work-loader-track"><span class="tp-work-loader-shimmer"></span></span></div>
          <div class="tp-work-panel-body" data-work-panel-body="reviews">
          ${showTasteZeroHint ? `<p class="tp-taste-zero-hint" data-work-taste-zero-hint>${escapeHtml(t('work.tasteZeroRatedHint'))}</p>` : ''}
          ${
            filteredReviews.length > 0
              ? `<div data-impressions-list class="tp-work-cards-grid ${reviewsListClass}">
            ${filteredReviews
              .map(review =>
                renderFootprintCard(review, worksMap, {
                  showWorkTitle: false,
                  viewerHandle,
                  returnTo: currentWorkHref,
                  reviewerSocial: {
                    context: reviewerContextByHandle[review.userHandle],
                    returnTo: currentWorkHref,
                    showInlineSubscribe: true,
                  },
                }),
              )
              .join('')}
          </div>`
              : `<div data-impressions-list>
            <div class="study-card tp-work-tier-empty" data-work-tier-empty>
              <p class="tp-work-tier-empty-text">${escapeHtml(activeTier !== 'all' ? t('work.tierEmptyDesc') : t('noLogsYet'))}</p>
              ${activeTier !== 'all' ? `<a href="${escapeHtml(resetHref)}" class="tp-btn-outline" data-work-tier-reset>${escapeHtml(t('work.tierEmptyReset'))}</a>` : ''}
            </div>
          </div>`
          }
          </div>
        </div>
        <div class="tp-work-tab-panel" role="tabpanel" data-work-tab-panel="posts"${activeTab === 'posts' ? '' : ' hidden'}>
          <div class="tp-work-inline-loader" data-work-inline-loader="posts" aria-hidden="true"><span class="tp-work-loader-track"><span class="tp-work-loader-shimmer"></span></span></div>
          <div class="tp-work-panel-body" data-work-panel-body="posts">
          ${viewerHandle && activeSort === 'taste' && vm.viewerRatedCount === 0 && articles.length > 0 ? `<p class="tp-taste-zero-hint" data-work-posts-taste-zero-hint>${escapeHtml(t('work.tasteZeroRatedHint'))}</p>` : ''}
          ${
            articles.length > 0
              ? `<div data-articles-list class="tp-work-cards-grid${articles.length === 1 ? ' tp-reviews-single' : ''}">
            ${articles
              .map(art =>
                renderArticleCard(art, worksMap, {
                  viewerHandle,
                  returnTo: postsTabHref,
                  hideCover: true,
                  excludeWorkId: work.id,
                  reviewerSocial: {
                    context: reviewerContextByHandle[art.userHandle],
                    returnTo: postsTabHref,
                    showInlineSubscribe: true,
                  },
                }),
              )
              .join('')}
          </div>`
              : `<div data-articles-list>
            <div class="study-card tp-work-tier-empty" data-work-posts-empty>
              <p class="tp-work-tier-empty-text">${escapeHtml(t('work.noPostsYet'))}</p>
              <a href="${escapeHtml(writePostHref)}" class="tp-btn-outline" data-work-write-first-post>${escapeHtml(t('work.writeFirstPostCta'))}</a>
            </div>
          </div>`
          }
          </div>
        </div>
      </section>
      ${alsoLikedStates.length > 0 ? `<section data-also-liked class="section-panel" style="margin-top:2rem;"><div class="section-title-row"><h2 class="serif-heading" style="font-size:1.2rem;">${t('alsoLiked')}</h2></div><div class="poster-grid">${alsoLikedStates.map((st, i) => renderPosterCard(st, worksMap, i, { ignorePersonalOverlay: true })).join('')}</div></section>` : ''}
      </div>
    `;

    return renderPageLayout({
      title: localizedWorkTitle(work),
      activeNav: 'work',
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      og: buildWorkOpenGraph({ origin: vm.siteOrigin || 'https://touched.page', work, impressions }),
    });
  });
}

export interface PovPageViewModel {
  display: RenderDisplayContext;
  tag: string;
  description: string;
  rankedItems: Array<{
    workId: string;
    workTitle: string;
    topicScore: number;
    globalRating: number;
    contextNote: string;
  }>;
  posterStates: DemoUserState[];
  worksMap: Record<string, DemoWork>;
}

export function renderPovTagPage(vm: PovPageViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { tag, description, rankedItems, posterStates, worksMap } = vm;
    const bodyHtml = `
      <section class="study-card" style="margin-bottom:1.25rem;">
        <div class="pill-bar" style="margin-bottom:0.4rem;">
          <span class="badge-mono badge-topic">${t('pov')}</span>
          <span class="badge-mono">${t('crossMediaCount', { count: posterStates.length })}</span>
        </div>
        <h1 class="serif-heading" style="font-size:1.65rem;margin-bottom:0.35rem;">#${escapeHtml(tag)}</h1>
        ${description ? `<p style="font-size:0.9rem;color:var(--tp-ink-secondary);margin:0;">${escapeHtml(description)}</p>` : ''}
      </section>

      <div class="grid-2">
        <section class="study-card" style="margin-bottom:0;">
          <h2 class="serif-heading" style="font-size:1.12rem;margin-bottom:0.75rem;">${t('themeRanking')}</h2>
          <div style="display:flex;flex-direction:column;gap:0.65rem;">
            ${rankedItems.length > 0
              ? rankedItems
                  .map(
                    (item) => `
                  <div style="padding:0.65rem 0;border-bottom:1px solid var(--tp-border);">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
                      <strong><a href="/works/${escapeHtml(item.workId)}" style="color:var(--tp-ink);">${escapeHtml(item.workTitle)}</a></strong>
                      <div class="pill-bar">
                        <span class="badge-mono badge-topic">${escapeHtml(getRatingSemanticLabel(item.topicScore) || '')}</span>
                        <span class="badge-mono badge-amber">${escapeHtml(getRatingSemanticLabel(item.globalRating) ?? t('unforgettable'))}</span>
                      </div>
                    </div>
                    <p style="margin:0.35rem 0 0;font-size:0.84rem;color:var(--tp-ink-secondary);">${escapeHtml(item.contextNote)}</p>
                  </div>`,
                  )
                  .join('')
              : `<p style="color:var(--tp-ink-muted);">${t('noLogsYet')}</p>`}
          </div>
        </section>

        <section class="study-card" style="margin-bottom:0;">
          <h2 class="serif-heading" style="font-size:1.12rem;margin-bottom:0.75rem;">${t('includedPosters')}</h2>
          ${posterStates.length > 0
            ? `<div class="poster-grid">${posterStates.map((st, idx) => renderPosterCard(st, worksMap, idx, { ignorePersonalOverlay: true })).join('')}</div>`
            : `<p style="color:var(--tp-ink-muted);">${t('library.noWorksFound')}</p>`}
        </section>
      </div>
    `;

    return renderPageLayout({
      title: `#${tag} · ${t('pov')}`,
      activeNav: 'discover',
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
    });
  });
}
