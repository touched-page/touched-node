import { escapeHtml } from '@touched/widgets';
import type { DemoArticle, DemoUserState, DemoUserStudy, DemoWork } from '../data.js';
import { isQualifyingReviewState, stateToReview } from '../data/review-mapper.js';
import { proxyImageUrl, workImageUrl, cleanWorkTitle, cleanPersonName, shouldShowProfileHandle, t, getSystemList, localizedPersonName, localizedWorkTitle, localizedCreator, getBaseRatingSemanticLabel, getRatingSemanticLabel, getCategoryBadgeLabel, getAuthorMonogram, renderUserAvatarHtml, resolveUserAvatarUrl, withDisplayContext } from '../i18n.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import {
  resolvePersonalCategory,
  resolvePersonalCreator,
  resolvePersonalNsfw,
  resolvePersonalSubtype,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { renderArticleCard, renderPosterCard, renderHomeTimelineItem, computeHeatmapActivity, renderCheckinCalendarHtml, formatArticleDate, estimateReadingMinutes } from './cards.view.js';
import { renderWorkMiniThumb, resolveWorkCoverUrl } from './work-cover.js';
import { deriveNoteExcerpt, isTitlelessArticle } from '../utils/article-text.js';
import { formatEditorialDate, sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import { currentPersonalNodeState, resolveLoginPath } from '../utils/auth-path.js';
import { buildProfileOpenGraph } from '../utils/opengraph.js';
import { renderPublicProfileLinksHtml } from '../utils/public-bindings.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';
import type { BlogQueryOptions } from './blog-index.view.js';
import { getSourcePlatformName, renderSpaceLibrary } from './space-library.view.js';
import { renderSpacePanels, resolveStageHeroBackdrop, type SpaceViewModel } from './space-panels.view.js';
import { filterPublicSourceRefs, resolveSourceBadge } from '../utils/verified-sources.js';
import { renderReportTriggerButton } from './report-trigger.js';
import { renderSidebarAudioPreviewAttr } from './work-audio-preview.js';

export interface StudyPageQuery {
  tab?: string;
  view?: string;
  category?: string;
  status?: string;
  tag?: string;
  topic?: string;
  work?: string;
  resonance?: string;
  q?: string;
  time?: string;
  sort?: 'desc' | 'asc';
  page?: number;
  perPage?: number;
}

export interface StudyPageViewModel {
  display: RenderDisplayContext;
  siteOrigin?: string;
  study: DemoUserStudy;
  archiveStates: DemoUserState[];
  blogArticles: DemoArticle[];
  works: Record<string, DemoWork>;
  followingUsers: DemoUserStudy[];
  followerUsers: DemoUserStudy[];
  viewerStudy: DemoUserStudy | null;
  viewerFollowingHandles: string[];
  activeDays: number;
  checkinDays: string[];
  query: StudyPageQuery;
}

export function renderStudyPage(vm: StudyPageViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { works, followingUsers, followerUsers, query } = vm;
    const viewerHandle = vm.display.viewer?.handle ?? null;
    const isOwner = viewerHandle === vm.study.handle;
    const privateWorkIds = isOwner
      ? new Set<string>()
      : new Set([...vm.study.states, ...vm.archiveStates].filter(st => st.visibility === 'private').map(st => st.workId));
    const archiveStates = vm.archiveStates.filter(st => isOwner || st.visibility !== 'private');
    const archiveIds = new Set(vm.archiveStates.map(st => st.workId));
    const blogArticles = vm.blogArticles.filter(a => (isOwner || a.visibility !== 'private') && !privateWorkIds.has(a.workId));
    const activeStates = vm.study.states.filter(st => (isOwner || st.visibility !== 'private') && !archiveIds.has(st.workId) && getSystemList(st) !== 'archive');
    const explicitReviews = vm.study.footprints.filter(fp => (isOwner || fp.visibility !== 'private') && !privateWorkIds.has(fp.workId) && !archiveIds.has(fp.workId));
    const derivedReviews = explicitReviews.length > 0
      ? explicitReviews
      : activeStates
          .filter(st => isQualifyingReviewState(st))
          .map(st => stateToReview(st, vm.study, works[st.workId]));
    const study: DemoUserStudy = {
      ...vm.study,
      displayName: localizedPersonName(vm.study.displayName, vm.study.handle),
      states: activeStates,
      footprints: derivedReviews,
      articles: vm.study.articles.filter(a => (isOwner || a.visibility !== 'private') && !privateWorkIds.has(a.workId) && !archiveIds.has(a.workId)),
      topics: vm.study.topics.map(tp => ({ ...tp, items: tp.items.filter(i => !privateWorkIds.has(i.workId) && !archiveIds.has(i.workId)) })),
    };
    const renderFollowUsers = (users: DemoUserStudy[], panelType: 'following' | 'followers') => users.length ? users.map(user => {
      const fullName = localizedPersonName(user.displayName, user.handle);
      const displayName = cleanPersonName(fullName);
      const isFollowingUser = Boolean(viewerHandle && vm.viewerFollowingHandles.includes(user.handle));
      const isFollowBack = Boolean(isOwner && panelType === 'followers');
      const btnLabel = isFollowingUser ? t('following2') : isFollowBack ? t('social.followBack') : t('follow');
      return `
      <div class="np-follow-user" data-follow-row="${escapeHtml(user.handle)}">
        <a href="/@${escapeHtml(user.handle)}" class="np-follow-avatar-link" style="text-decoration:none;flex-shrink:0;" aria-hidden="true">${renderUserAvatarHtml({ handle: user.handle, name: displayName, avatarUrl: user.avatarUrl, className: 'author-avatar np-follow-avatar' })}</a>
        <div class="np-follow-user-copy">
          <div class="np-follow-user-head">
            <a href="/@${escapeHtml(user.handle)}" class="np-follow-user-name"><strong>${escapeHtml(displayName)}</strong>${displayName !== fullName ? `<span class="sr-only"> ${escapeHtml(fullName)}</span>` : ''}</a>
          </div>
          ${user.bio ? `<p class="np-follow-user-bio">${escapeHtml(user.bio)}</p>` : ''}
        </div>
        ${viewerHandle && viewerHandle !== user.handle ? `<form method="POST" action="/@${escapeHtml(user.handle)}/follow" class="tp-follow-ajax-form" data-follow-ajax-form data-target-handle="${escapeHtml(user.handle)}" data-target-name="${escapeHtml(displayName)}"><button type="submit" class="pill tp-follow-btn ${isFollowingUser ? 'is-following' : 'is-active'}" data-follow-toggle-btn data-target-handle="${escapeHtml(user.handle)}" data-target-name="${escapeHtml(displayName)}" data-following="${isFollowingUser ? 'true' : 'false'}" data-follow-back="${isFollowBack ? 'true' : 'false'}" data-unfollow-label="${escapeHtml(t('social.unfollow'))}" aria-pressed="${isFollowingUser ? 'true' : 'false'}"><span class="tp-follow-btn-text" data-follow-btn-text>${escapeHtml(btnLabel)}</span></button></form>` : ''}
      </div>`;
    }).join('') : `<p class="np-follow-empty">${escapeHtml(panelType === 'following' ? t('social.emptyFollowing') : t('social.emptyFollowers'))}</p>`;
    const categoryFilter = query.category || 'all';
    const statusFilter = query.status || 'all';

    const filteredStates = study.states.filter((st) => {
      if (categoryFilter !== 'all' && resolvePersonalCategory(st, works[st.workId]) !== categoryFilter) return false;
      if (statusFilter !== 'all' && st.status !== statusFilter) return false;
      if (query.tag && !st.tags?.includes(query.tag)) return false;
      return true;
    }).sort((a, b) => (a.tierOrder ?? 0) - (b.tierOrder ?? 0));

    const readyPoolStates = filteredStates.filter((st) => getSystemList(st) === 'ready');
    const tier5States = filteredStates.filter((st) => getSystemList(st) === '5');
    const tier4States = filteredStates.filter((st) => getSystemList(st) === '4');
    const tier3States = filteredStates.filter((st) => getSystemList(st) === '3');
    const archivedStates = filteredStates.filter((st) => ['2', '1'].includes(getSystemList(st)));
    const tier2Count = archivedStates.filter((st) => st.rating === 2).length;
    const tier1Count = archivedStates.filter((st) => st.rating === 1).length;
    const goldenCount = tier5States.length + tier4States.length + tier3States.length;
    const tier5List = study.states.filter(st => getSystemList(st) === '5' && (isOwner || st.visibility !== 'private'));
    const requestedTab = query.tab || 'me';
    const activeProfileTab = ['library', 'stage', 'tier'].includes(requestedTab)
      ? 'library'
      : requestedTab === 'notes'
        ? 'blog'
        : requestedTab === 'footprints'
          ? 'me'
          : requestedTab;
    const rawView = query.view;
    const libraryView = requestedTab === 'tier' || rawView === 'tiermaker' ? 'tiermaker' : rawView === 'inbox' ? 'inbox' : 'workbench';
    const resonanceFilter = query.resonance || 'all';
    const requestedTopicParam = query.topic || '';
    const requestedTagParam = (query.tag || '').trim();
    const viewer = viewerHandle ? vm.viewerStudy ?? undefined : undefined;
    const viewerWorkIdsSet = new Set((viewer?.states ?? []).map(s => s.workId));
    const viewerRatedWorkIdsSet = new Set<string>();
    const viewerTier5WorkIdsSet = new Set<string>();
    for (const v of viewer?.states ?? []) {
      const sys = getSystemList(v);
      if (/^[1-5]$/.test(sys)) {
        viewerRatedWorkIdsSet.add(v.workId);
        if (sys === '5') viewerTier5WorkIdsSet.add(v.workId);
      }
    }
    const topicIdsByWorkId = new Map<string, string[]>();
    for (const tp of study.topics) {
      const seen = new Set<string>();
      for (const item of tp.items) {
        if (seen.has(item.workId)) continue;
        seen.add(item.workId);
        const list = topicIdsByWorkId.get(item.workId);
        if (list) list.push(tp.id);
        else topicIdsByWorkId.set(item.workId, [tp.id]);
      }
    }
    const articlesByWorkId = new Map<string, DemoArticle[]>();
    for (const art of study.articles) {
      const ids = new Set<string>();
      if (art.workId) ids.add(art.workId);
      for (const wid of art.workIds ?? []) if (wid) ids.add(wid);
      for (const wid of ids) {
        const list = articlesByWorkId.get(wid);
        if (list) list.push(art);
        else articlesByWorkId.set(wid, [art]);
      }
    }
    const hostRatedStates = study.states.filter(st => (isOwner || st.visibility !== 'private') && /^[1-5]$/.test(getSystemList(st)));
    const overlap = hostRatedStates.filter(st => viewerRatedWorkIdsSet.has(st.workId));
    const sharedFavorites = overlap.filter(st => getSystemList(st) === '5' && viewerTier5WorkIdsSet.has(st.workId));
    const unseenCount = study.states.filter(st => (isOwner || st.visibility !== 'private') && !viewerWorkIdsSet.has(st.workId)).length;
    const heatmapRecords = { articles: study.articles, states: study.states };
    const activeDays = computeHeatmapActivity(vm.checkinDays, heatmapRecords).activeDays;
    const isZeroOverlapDiscovery = Boolean(viewer && overlap.length === 0 && hostRatedStates.length > 0);
    const overlapHref = !viewer
      ? resolveLoginPath()
      : isZeroOverlapDiscovery
        ? `/@${escapeHtml(study.handle)}?tab=library&resonance=unseen`
        : `/@${escapeHtml(study.handle)}?tab=library&resonance=shared`;
    const overlapMode = !viewer ? 'guest' : isZeroOverlapDiscovery ? 'unseen' : 'shared';
    const overlapText = !viewer
      ? t('signInToSeeSharedWorks')
      : isZeroOverlapDiscovery
        ? t('wave2.exploreUnseenGems', { handle: study.handle, count: unseenCount })
        : sharedFavorites.length > 0
          ? t('worksRatedInCommonWithSharedUnforgettableWorks', { overlaplength: overlap.length, sharedFavoriteslength: sharedFavorites.length, tier5Label: getBaseRatingSemanticLabel(5) || 'S' })
          : t('worksRatedInCommonOnly', { overlaplength: overlap.length });
    const recentReviews = [...study.footprints]
      .filter(fp => typeof fp.ratingAtLog === 'number' && fp.ratingAtLog >= 1 && fp.ratingAtLog <= 5)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4);
    const selectedWorkId = query.work || '';
    const defaultVisitorState =
      tier5States[0] ??
      tier4States[0] ??
      tier3States[0] ??
      archivedStates.find((s) => s.rating === 2) ??
      archivedStates.find((s) => s.rating === 1) ??
      readyPoolStates[0] ??
      study.states[0];
    const stageState: DemoUserState = (selectedWorkId ? study.states.find((s) => s.workId === selectedWorkId) : undefined) ?? (!isOwner ? defaultVisitorState : study.states[0]) ?? { id: '', workId: '', workTitle: '', category: 'game', systemList: 'ready', summaryNote: '', status: 'wish', partContext: '', reconsumeCount: 0, workUrl: '', discussUrl: '', updatedAt: '' };
    const stageWork: DemoWork = works[stageState.workId] ?? { id: '', primaryTitle: '', titlesI18n: {}, category: 'game', subtype: '', releaseYear: 0, creatorText: '', ratingAverage: '', ratingCount: 0, sourceRefs: [], topicTags: [], impressions: [], articles: [] };
    const stageArticles = (workId: string) => (articlesByWorkId.get(workId) ?? []).map(art => {
      const titleless = isTitlelessArticle(art);
      const readMins = estimateReadingMinutes(art);
      const rawSum = (art.summary || '').replace(/\s+/g, ' ').trim();
      const shortSum = rawSum.length > 96 ? `${rawSum.slice(0, 96).trim()}…` : rawSum;
      const noteExcerpt = titleless ? deriveNoteExcerpt(art, 140) || shortSum : shortSum;
      const extUrl = art.originalUrl && /^https?:\/\//i.test(art.originalUrl) ? art.originalUrl : '';
      const metaText = `${escapeHtml(formatArticleDate(art.publishedAt))}${!titleless || readMins > 1 ? ` · ${readMins} ${t('minRead')}` : ''}`;
      return `
        <article class="pn-stage-essay-card${titleless ? ' is-quick-note' : ''}" lang="${escapeHtml(art.language)}" data-lang="${escapeHtml(art.language)}" data-article-id="${escapeHtml(art.id)}">
          <div class="pn-stage-essay-head">
            ${titleless
              ? `<p class="pn-stage-essay-summary is-quick-note-excerpt"><a href="/articles/${encodeURIComponent(art.id)}" class="pn-stage-note-link">${escapeHtml(noteExcerpt)}</a></p>`
              : `<h4 class="pn-stage-essay-title"><a href="/articles/${encodeURIComponent(art.id)}">${escapeHtml(art.title)}</a></h4>`}
            <span class="pn-stage-essay-meta">${metaText}</span>
          </div>
          ${!titleless && shortSum ? `<p class="pn-stage-essay-summary">${escapeHtml(shortSum)}</p>` : ''}
          ${extUrl ? `<a href="${escapeHtml(extUrl)}" target="_blank" rel="noopener noreferrer" class="pn-stage-essay-ext">${t('originalPost')}</a>` : ''}
        </article>`;
    }).join('') || `<p style="color:var(--tp-ink-muted);">${t('noPostsYet')}</p>`;

    const renderSidebarGroup = (groupTitle: string, list: DemoUserState[], defaultOpen = true, compact = false) => `
      <details class="pn-tree-group" ${defaultOpen && list.length > 0 ? 'open' : ''}>
        <summary class="pn-group-title">
          <span class="pn-tree-sign" aria-hidden="true"></span>
          <span class="pn-group-name">${groupTitle}</span>
          <span class="pn-group-count" data-pn-group-count>(${list.length})</span>
        </summary>
        <div class="pn-group-items">
          ${list
            .map((st) => {
              const w = works[st.workId];
              const fullTitle = localizedWorkTitle(w) || st.workTitle;
              const displayTitle = resolvePersonalTitle(st, cleanWorkTitle(fullTitle));
              const effCat = resolvePersonalCategory(st, w);
              const effSubtype = resolvePersonalSubtype(st, w);
              const effCreator = resolvePersonalCreator(st, w, w ? localizedCreator(w) : undefined) || '';
              const effNsfw = resolvePersonalNsfw({ state: st, work: w, isOwner });
              const resolvedCov = resolveWorkCoverUrl({ customCoverUrl: st.customCoverUrl, coverUrl: w?.coverUrl, isOwner, fallbackTitle: cleanWorkTitle(fullTitle), fallbackCategory: effCat, isNsfw: effNsfw, noProxy: isWorkNsfw(w) });
              const cov = resolvedCov.rawUrl;
              const noProxy = resolvedCov.noProxy;
              const inViewerLib = viewerWorkIdsSet.has(st.workId);
              const isSharedRated = Boolean(/^[1-5]$/.test(getSystemList(st)) && viewerRatedWorkIdsSet.has(st.workId));
              const sidebarResonance = isSharedRated ? 'shared' : inViewerLib ? 'collected' : 'unseen';
              const thumbHtml = renderWorkMiniThumb({ coverUrl: cov, className: 'pn-list-thumb', loading: 'lazy', isNsfw: effNsfw, noProxy });
              const privLockHtml = isOwner && st.visibility === 'private'
                ? `<span class="pn-list-private-icon" title="${escapeHtml(t('private'))}" aria-label="${escapeHtml(t('private'))}"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>`
                : '';
              const titleHtml = `<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;">${escapeHtml(displayTitle)}<span class="sr-only"> ${escapeHtml(fullTitle)}</span></span>${privLockHtml}`;
              if (compact) {
                return `
                <button
                  type="button"
                  class="pn-list-item ${st.workId === stageState.workId ? 'is-active' : ''}"
                  data-pn-work-select="${escapeHtml(st.workId)}"
                  data-pn-resonance="${sidebarResonance}"
                  data-pn-in-my-lib="${inViewerLib ? 'true' : 'false'}"
                >
                  ${thumbHtml}
                   ${titleHtml}
                </button>`;
              }
              const { backdropSrc: bdrop, hasDedicatedBackdrop: hasBackdrop } = resolveStageHeroBackdrop(st, w, cov, isOwner);
              const tLabel = st.rating ? (study.tierLabels?.[String(st.rating) as '5'] || getRatingSemanticLabel(st.rating) || t('unforgettable')) : t('saved');
              const stLabel = sanitizeEditorialStatus(st.statusText) || sanitizeEditorialStatus(st.partContext);
              const workTopics = topicIdsByWorkId.get(st.workId) ?? [];
              const workAliases = getAllWorkTitleAliases(w).join(' ');
              return `
                <button
                  type="button"
                  class="pn-list-item ${st.workId === stageState.workId ? 'is-active' : ''}"
                  data-pn-work-select="${escapeHtml(st.workId)}"
                  data-pn-resonance="${sidebarResonance}"
                  data-pn-in-my-lib="${inViewerLib ? 'true' : 'false'}"
                  data-pn-title="${escapeHtml(displayTitle)}"
                  data-pn-full-title="${escapeHtml(fullTitle)}"
                  data-pn-aliases="${escapeHtml(workAliases)}"
                  data-pn-category="${escapeHtml(effCat)}"
                  data-pn-tier="${getSystemList(st)}"
                  data-pn-topics="${escapeHtml(JSON.stringify(workTopics))}"
                  data-pn-cover="${escapeHtml(workImageUrl(cov, noProxy))}"
                  data-pn-backdrop="${escapeHtml(workImageUrl(bdrop, noProxy))}"
                  data-pn-nsfw="${effNsfw ? 'true' : 'false'}"
                  data-pn-has-backdrop="${hasBackdrop ? 'true' : 'false'}"
                  data-pn-tier-label="${escapeHtml(tLabel)}"
                  data-pn-status="${escapeHtml(stLabel)}"
                  data-pn-creator="${escapeHtml(effCreator)}"
                  data-pn-cat="${escapeHtml(getCategoryBadgeLabel(effCat, effSubtype))}"
                  data-pn-note="${escapeHtml(st.summaryNote)}"
                  data-pn-updated="${escapeHtml(formatEditorialDate(st.updatedAt))}"
                  data-pn-tags="${escapeHtml(JSON.stringify(st.tags || []))}"
                  data-pn-sources="${escapeHtml(JSON.stringify(filterPublicSourceRefs(w?.sourceRefs || [], { includeUnverified: isOwner }).map(sr => { const resolved = resolveSourceBadge(sr); return { ns: sr.namespace, label: `${sr.namespace}:${sr.externalId}`, url: sr.canonicalUrl, name: getSourcePlatformName(sr.namespace, sr.canonicalUrl) || resolved.displayName || sr.label || sr.namespace, badge: resolved.badge }; })))}"${renderSidebarAudioPreviewAttr({ workId: st.workId, category: effCat, subtype: effSubtype, title: displayTitle, primaryTitle: w?.primaryTitle, creator: effCreator, sourceRefs: filterPublicSourceRefs(w?.sourceRefs || [], { includeUnverified: isOwner, includePending: isOwner }) })}
                >
                  ${thumbHtml}
                   ${titleHtml}
                </button>`;
            })
            .join('')}
        </div>
      </details>
    `;

    const timeBuckets = new Map<string, DemoUserState[]>();
    [...filteredStates].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).forEach((st) => {
      const ym = (formatEditorialDate(st.updatedAt) || '2026-10').slice(0, 7);
      const [y, m] = ym.split('-');
      const label = t('monthHeading', { year: y, month: Number(m || 1) });
      if (!timeBuckets.has(label)) timeBuckets.set(label, []);
      timeBuckets.get(label)!.push(st);
    });
    const allStudyTags = [...new Set(study.states.flatMap((st) => st.tags || []))].slice(0, 50);

    const avatarCover = study.avatarUrl || resolveUserAvatarUrl(study.handle);
    const blogQuery: BlogQueryOptions = {
      q: query.q || '',
      time: query.time || 'all',
      sort: (query.sort === 'asc' ? 'asc' : 'desc') as 'desc' | 'asc',
      page: Number(query.page) || 1,
      perPage: Number(query.perPage) || 5,
    };

    const model: SpaceViewModel = {
      study,
      works,
      viewerHandle,
      viewerStudy: vm.viewerStudy,
      checkinDays: vm.checkinDays,
      categoryFilter,
      activeProfileTab,
      libraryView,
      resonanceFilter,
      requestedTopicParam,
      requestedTagParam,
      stageState,
      stageWork,
      renderSidebarGroup,
      timeBuckets,
      allStudyTags,
      tier5States,
      tier4States,
      tier3States,
      archivedStates,
      archiveStates,
      readyPoolStates,
      filteredStates,
      stageArticles,
      tier2Count,
      tier1Count,
      goldenCount,
      blogQuery,
      siteOrigin: vm.siteOrigin || 'https://touched.page',
    };
    const trimmedBio = (study.bio || '').trim();
    const rawAboutProse = (study.aboutMe || study.bio || '').trim();
    const aboutProseHtml = rawAboutProse
      ? `<p class="gh-about-prose">${escapeHtml(rawAboutProse)}</p>`
      : isOwner
        ? `<p class="gh-about-prose"><a href="/settings#settings-profile" class="tp-inline-link gh-about-edit-link" style="margin-left:0;" data-complete-profile-link>${escapeHtml(t('profile.completeProfileCta'))}</a></p>`
        : '';
    const cleanStudyName = cleanPersonName(study.displayName);
    const isFollowingStudy = Boolean(viewerHandle && vm.viewerFollowingHandles.includes(study.handle));
    const isLiveSyncOwner = isOwner && !currentPersonalNodeState();
    const bodyHtml = `
      <div class="np-profile-layout backdrop-hero" lang="${escapeHtml(study.preferredLanguages[0] || 'zh')}" data-np-tabs-root data-profile-handle="${escapeHtml(study.handle)}" data-is-profile-owner="${isOwner ? 'true' : 'false'}"${isLiveSyncOwner ? ' data-space-live-sync="owner"' : ''} style="background:transparent;border:none;box-shadow:none;padding:0;" data-cache-mode="${t('snapshotCache', { date: escapeHtml(study.snapshotGeneratedAt) })}">
        <div class="np-profile-panels">
          <section data-np-tab-panel="me" style="${activeProfileTab === 'me' ? '' : 'display:none;'}">
            <header class="np-profile-card">
              <div class="gh-identity-col">
                <div class="np-profile-tier1">
                  <div class="np-profile-head">
                    <div class="np-profile-identity">
                      <div class="np-avatar-ring">
                        ${avatarCover ? `<img referrerpolicy="no-referrer" src="${escapeHtml(proxyImageUrl(avatarCover))}" alt="${escapeHtml(study.displayName)}" />` : `<span class="np-avatar-fallback" aria-hidden="true">${escapeHtml(getAuthorMonogram(cleanPersonName(study.displayName || study.handle)))}</span>`}
                      </div>
                      <div class="np-profile-copy">
                        <div class="np-profile-name">
                          <h1 class="serif-heading"><span class="np-desktop-name">${escapeHtml(cleanStudyName)}</span><span class="np-mobile-name">${escapeHtml(cleanStudyName)}</span><span class="sr-only">${escapeHtml(study.displayName)}</span></h1>
                          ${shouldShowProfileHandle(cleanStudyName, study.handle) ? `<span class="np-profile-handle">@${escapeHtml(study.handle)}</span>` : ''}
                        </div>
                      </div>
                    </div>
                    ${viewerHandle && viewerHandle !== study.handle ? `<div class="np-profile-primary-action"><form method="POST" action="/@${escapeHtml(study.handle)}/follow" class="tp-follow-ajax-form" data-follow-ajax-form data-target-handle="${escapeHtml(study.handle)}" data-target-name="${escapeHtml(cleanStudyName)}"><button type="submit" class="pill tp-follow-btn np-profile-follow-btn ${isFollowingStudy ? 'is-following' : 'is-active'}" data-follow-toggle-btn data-target-handle="${escapeHtml(study.handle)}" data-target-name="${escapeHtml(cleanStudyName)}" data-following="${isFollowingStudy ? 'true' : 'false'}" data-unfollow-label="${escapeHtml(t('social.unfollow'))}" aria-pressed="${isFollowingStudy ? 'true' : 'false'}"><span class="tp-follow-btn-text" data-follow-btn-text>${escapeHtml(isFollowingStudy ? t('following2') : t('follow'))}</span></button></form>${renderReportTriggerButton({ targetType: 'user', targetId: study.handle, label: `@${study.handle}`, className: 'pill tp-icon-pill np-profile-report-btn' })}</div>` : ''}
                  </div>
                  ${renderPublicProfileLinksHtml(study)}
                </div>
                ${trimmedBio ? `<blockquote class="gh-signature-box" aria-label="${t('signature')}">${escapeHtml(trimmedBio)}</blockquote>` : ''}
                <div class="np-profile-stats" data-profile-stats>
                  <button type="button" class="np-stat-trigger" data-open-follow-dialog="following">${t('profile.followingCount')} <strong class="np-stat-num" data-profile-following-count>${followingUsers.length}</strong></button>
                  <span class="np-inline-sep" aria-hidden="true">·</span>
                  <button type="button" class="np-stat-trigger" data-open-follow-dialog="followers">${t('profile.followersCount')} <strong class="np-stat-num" data-profile-followers-count>${followerUsers.length}</strong></button>
                  <span class="np-inline-sep" aria-hidden="true">·</span>
                  <button type="button" class="np-stat-trigger np-stat-activity" data-checkin-badge data-heatmap-active-days="${activeDays}" onclick="const d=this.closest('[data-np-tab-panel=&quot;me&quot;]').querySelector('.np-calendar-drawer');if(d){d.toggleAttribute('open');const open=d.hasAttribute('open');this.setAttribute('aria-expanded',String(open));this.classList.toggle('is-active',open);const g=d.querySelector('.np-months-grid');if(open&&g)g.scrollLeft=g.scrollWidth;}" aria-expanded="false"><span>${t('activeD', { activeDays: activeDays })}</span><svg class="np-stat-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button>
                </div>
                ${viewerHandle !== study.handle && hostRatedStates.length > 0 ? `<a href="${overlapHref}" data-taste-overlap data-taste-overlap-mode="${overlapMode}" class="np-resonance-strip"><span>${escapeHtml(overlapText)}</span><span class="np-resonance-arrow" aria-hidden="true">→</span></a>` : ''}
              </div>
              <div class="gh-about-card" aria-label="${escapeHtml(t('profile.aboutHeading'))}">
                <div class="gh-readme-bar">
                  <span class="gh-about-heading"><strong>${escapeHtml(t('profile.aboutHeading'))}</strong></span>
                  <span>${t('works')} <strong>${study.states.length}</strong> · ${t('posts')} <strong data-profile-article-count>${study.articles.length}</strong> · ${t('logs')} <strong>${study.footprints.length}</strong></span>
                </div>
                ${aboutProseHtml}
                <div class="gh-about-footer">
                  <div class="pill-bar">
                    ${study.topics.filter((tp) => (tp.visibility ?? 'public') === 'public').slice(0, 3).map((tp) => `<a href="/t/${encodeURIComponent(tp.id)}" class="badge-mono badge-topic tp-bio-topic-link" data-bio-topic-link="${escapeHtml(tp.id)}">${escapeHtml(tp.title)}</a>`).join('')}
                  </div>
                  <a href="/@${escapeHtml(study.handle)}/rss.xml" class="badge-mono tp-icon-btn" title="RSS" aria-label="RSS" style="color:var(--tp-ink-secondary);"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg><span class="sr-only">RSS ↗</span></a>
                </div>
              </div>
            </header>
            <dialog id="np-follow-dialog" class="pn-mob-dialog np-follow-dialog" aria-labelledby="np-follow-dialog-title">
              <div class="pn-sheet-grabber" aria-hidden="true"></div>
              <div class="np-follow-dialog-head">
                <div class="np-follow-dialog-tabs" role="tablist" aria-label="${escapeHtml(study.displayName)}">
                  <h2 id="np-follow-dialog-title" class="sr-only">${escapeHtml(study.displayName)}</h2>
                  <button type="button" class="pill is-active" data-open-follow-dialog="following" data-follow-tab="following">${t('profile.followingCount')} <span class="badge-mono" data-profile-following-count>${followingUsers.length}</span></button>
                  <button type="button" class="pill" data-open-follow-dialog="followers" data-follow-tab="followers">${t('profile.followersCount')} <span class="badge-mono" data-profile-followers-count>${followerUsers.length}</span></button>
                </div>
                <form method="dialog"><button type="submit" class="tp-close-btn np-follow-close-btn" aria-label="${t('common.close')}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></form>
              </div>
              <section data-follow-panel="following" aria-labelledby="np-following-title">
                <h3 id="np-following-title" class="sr-only">${t('profile.followingCount')} <span class="badge-mono" data-profile-following-count>${followingUsers.length}</span></h3>
                <div class="np-follow-list">${renderFollowUsers(followingUsers, 'following')}</div>
              </section>
              <section data-follow-panel="followers" aria-labelledby="np-followers-title" style="display:none;">
                <h3 id="np-followers-title" class="sr-only">${t('profile.followersCount')} <span class="badge-mono" data-profile-followers-count>${followerUsers.length}</span></h3>
                <div class="np-follow-list">${renderFollowUsers(followerUsers, 'followers')}</div>
              </section>
            </dialog>
            <details class="quick-mark-drawer np-calendar-drawer"><summary class="sr-only">${t('checkInCalendar')}</summary>${renderCheckinCalendarHtml(vm.checkinDays, study.handle, heatmapRecords)}</details>
            <section data-me-unforgettable${tier5List.length === 1 ? ' class="is-sparse-1"' : tier5List.length === 2 ? ' class="is-sparse-2"' : ''}>${
              tier5List.length > 0
                ? `<div class="gh-carousel-shell ${tier5List.length > 2 ? 'has-carousel-nav' : 'is-centered-static'} ${tier5List.length <= 6 ? 'is-desktop-static' : ''}" data-carousel-root>
                ${tier5List.length > 2 ? `<button type="button" class="gh-carousel-btn gh-carousel-prev" data-carousel-prev aria-label="${t('previous')}">‹</button>` : ''}
                <div class="poster-grid gh-carousel-track" data-carousel-track>
                  ${tier5List.map((st,i) => renderPosterCard(st, works, i, { isOwner })).join('')}
                </div>
                ${tier5List.length > 2 ? `<button type="button" class="gh-carousel-btn gh-carousel-next" data-carousel-next aria-label="${t('next')}">›</button><div class="gh-carousel-dots"><button type="button" class="gh-carousel-dot is-active" data-carousel-dot="0" aria-label="1"></button><button type="button" class="gh-carousel-dot" data-carousel-dot="1" aria-label="2"></button></div>` : ''}
              </div>`
                : ''
            }</section>
            ${
              isOwner && study.states.length === 0 && study.articles.length === 0
                ? `<section class="study-card tp-me-onboarding-card" data-me-owner-onboarding>
              <h2 class="serif-heading tp-me-onboarding-title">${escapeHtml(t('profile.emptyOwnerTitle'))}</h2>
              <p class="tp-me-onboarding-desc">${escapeHtml(t('profile.emptyOwnerDesc'))}</p>
              <div class="tp-me-onboarding-actions">
                <a href="/works/search?from=library" class="tp-btn-solid" data-add-work-link data-me-onboarding-add-work>${escapeHtml(t('profile.emptyOwnerAddWork'))}</a>
                <a href="/@${escapeHtml(study.handle)}/blog/new" class="tp-btn-outline" data-me-onboarding-write-post>${escapeHtml(t('profile.emptyOwnerWritePost'))}</a>
                <a href="/" class="tp-link-muted tp-me-onboarding-discover" data-me-onboarding-discover>${escapeHtml(t('profile.emptyOwnerDiscover'))}</a>
              </div>
            </section>`
                : study.articles.length === 0 && recentReviews.length === 0
                  ? `<div class="tp-quiet-empty-row">
              <p>${escapeHtml(t('notes.emptyVisitor'))}</p>
              ${isOwner ? `<a href="/@${escapeHtml(study.handle)}/blog/new" class="pill">${escapeHtml(t('profile.emptyOwnerWritePost'))}</a>` : ''}
            </div>`
                  : (() => {
                      const hasLeftColumn = recentReviews.length > 0;
                      const hasRightColumn = study.articles.length > 0 || isOwner;
                      const isSingleCol = !hasLeftColumn || !hasRightColumn;
                      return `<div class="gh-home-split${isSingleCol ? ' is-single-col' : ''}">
              ${hasLeftColumn ? `<section class="gh-footprints-col" aria-label="${escapeHtml(t('recentLogs'))}"><div class="gh-timeline-rail">${recentReviews.map(fp => renderHomeTimelineItem(fp, works)).join('')}</div></section>` : ''}
              ${hasRightColumn ? `<section class="gh-thoughts-col">${
                study.articles.length > 0
                  ? study.articles.slice(0, 3).map(a => renderArticleCard(a, works, { compactAuthor: true, showCommentMeta: true, viewerHandle, returnTo: `/@${encodeURIComponent(study.handle)}` })).join('')
                  : `<div class="tp-quiet-empty-inline"><p>${escapeHtml(t('notes.emptyVisitor'))}</p><a href="/@${escapeHtml(study.handle)}/blog/new" class="pill">${escapeHtml(t('notes.writeFirstCta'))}</a></div>`
              }</section>` : ''}
            </div>`;
                    })()
            }
          </section>
${renderSpaceLibrary(model)}
 ${renderSpacePanels({ ...model, study: { ...study, articles: blogArticles } })}
    `;

    return renderPageLayout({
      title: cleanStudyName,
      activeNav: 'study',
      activeProfileTab,
      studyHandle: study.handle,
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      og: buildProfileOpenGraph({ origin: vm.siteOrigin || 'https://touched.page', study, works }),
      alternateLinks: [
        { type: 'application/rss+xml', title: 'RSS', href: `/@${encodeURIComponent(study.handle)}/rss.xml` },
        { type: 'application/json', title: 'touched.json', href: `/@${encodeURIComponent(study.handle)}/touched.json` },
      ],
    });
  });
}
