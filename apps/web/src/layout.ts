import { escapeHtml } from '@touched/widgets';
import { GLOBAL_STUDY_CSS } from './styles/index.js';
import { renderClientScript } from './client/index.js';
import { LANGUAGE_OPTIONS } from './locales/language-options.js';
import { cleanPersonName, currentThemeMode, getAuthorMonogram, getRatingSemanticLabel, proxyImageUrl, resolveUserAvatarUrl, t, withDisplayContext, type CustomTierLabels, type ThemePreference } from './i18n.js';
import { renderOpenGraphHeadTags, type PageOpenGraphMeta } from './utils/opengraph.js';
import { normalizeNsfwMode, type NsfwDisplayMode } from './utils/nsfw.js';
import type { DefaultWorkVisibility } from './utils/work-visibility.js';
import {
  currentPersonalNodeState,
  personalNodeContext,
  resolveLoginPath,
  type PersonalNodeLayoutState,
} from './utils/auth-path.js';

export { GLOBAL_STUDY_CSS } from './styles/index.js';
export type { PageOpenGraphMeta } from './utils/opengraph.js';
export { personalNodeContext, resolveLoginPath, buildLoginHref, type PersonalNodeLayoutState } from './utils/auth-path.js';

export interface LayoutUser {
  handle: string;
  displayName: string;
  avatarUrl?: string;
  canPublishPublicly?: boolean;
  nsfwMode?: NsfwDisplayMode;
  defaultWorkVisibility?: DefaultWorkVisibility;
}

export interface RenderDisplayContext {
  locale: string;
  viewer: LayoutUser | null;
  tierLabels?: CustomTierLabels;
  avatars: Record<string, string>;
  nsfwMode?: NsfwDisplayMode;
}

export interface CustomSpaceTabItem {
  id: string;
  label: string;
  badge?: string | number;
  href?: string;
  active?: boolean;
  role?: string;
  ariaSelected?: boolean;
  discoverTab?: string;
  attrs?: string;
}

export interface PageLayoutOptions {
  title: string;
  activeNav?: 'discover' | 'study' | 'work' | 'studio' | 'settings' | 'write';
  activeProfileTab?: 'me' | 'blog' | 'library' | string;
  customSpaceTabs?: CustomSpaceTabItem[];
  customSpaceTabsLabel?: string;
  studyHandle?: string;
  bodyHtml: string;
  locale?: string;
  themeMode?: ThemePreference;
  currentUser?: LayoutUser | null;
  tierLabels?: CustomTierLabels;
  avatars?: Record<string, string>;
  og?: PageOpenGraphMeta;
  robots?: string;
  alternateLinks?: Array<{ type: string; title: string; href: string }>;
  personalNode?: PersonalNodeLayoutState | null;
  hideFooter?: boolean;
}

export function renderPageLayout(options: PageLayoutOptions): string {
  const nsfwMode = normalizeNsfwMode(options.currentUser?.nsfwMode);
  return withDisplayContext(
    { locale: options.locale || 'zh-CN', tierLabels: options.tierLabels, avatars: options.avatars, nsfwMode },
    () => renderLocalizedPageLayout(options),
  );
}

function renderLocalizedPageLayout(options: PageLayoutOptions): string {
  const { title, activeNav, bodyHtml } = options;
  const locale = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'].includes(options.locale || '') ? options.locale! : 'zh-CN';
  const settings = t('settings');
  const theme = t('theme');
  const dark = t('dark');
  const light = t('light');
  const language = t('language');
  const signIn = t('signIn');
  const countSuffix = t('items');
  const nav = [t('discover'), t('mediaLibrary'), t('work'), t('cardMaker'), t('writePost'), t('settings')];
  const [meLabel, blogLabel, libLabel] = [t('me'), t('notes.tab'), t('library')];
  const rawUser: PageLayoutOptions['currentUser'] = options.currentUser ?? null;
  const currentUser = rawUser && ['ko', 'en'].includes(locale) && /\p{Script=Han}/u.test(rawUser.displayName)
    ? { ...rawUser, displayName: /\(([^)]+)\)/.exec(rawUser.displayName)?.[1] || rawUser.displayName } : rawUser;
  const pnState = currentPersonalNodeState(options.personalNode);
  const loginPath = resolveLoginPath(pnState);
  const unlockLabel = locale === 'en' ? 'Unlock' : locale === 'ja' ? 'ロック解除' : locale === 'ko' ? '잠금 해제' : locale === 'zh-TW' ? '主人解鎖' : '主人解锁';
  const cloudBridgeLabel = locale === 'en' ? 'Cloud Sync' : locale === 'ja' ? 'クラウド同期' : locale === 'ko' ? '클라우드 동기화' : locale === 'zh-TW' ? '雲端橋接' : '云端桥接';
  const lockNodeLabel = locale === 'en' ? 'Lock Node' : locale === 'ja' ? 'ロック' : locale === 'ko' ? '잠그기' : locale === 'zh-TW' ? '鎖定節點' : '锁定节点';
  const studyUrl = pnState ? (currentUser ? '/' : loginPath) : (currentUser ? `/@${escapeHtml(currentUser.handle)}` : loginPath);
  const userAvatarSrc = currentUser ? proxyImageUrl(resolveUserAvatarUrl(currentUser.handle, currentUser.avatarUrl)) : '';
  const guestSilhouetteSvg = '<svg class="tp-guest-avatar-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  const userMonogram = currentUser ? escapeHtml(getAuthorMonogram(currentUser.displayName)) : '';
  const userAvatarMarkup = userAvatarSrc
    ? `<img class="tp-avatar-img" referrerpolicy="no-referrer" src="${escapeHtml(userAvatarSrc)}" alt="" /><span class="sr-only">${userMonogram}</span>`
    : currentUser ? userMonogram : guestSilhouetteSvg;
  const guestDotCls = currentUser ? '' : ' is-guest';
  const navHandle = options.studyHandle || currentUser?.handle || pnState?.ownerHandle || null;
  const activeProfileTab = options.activeProfileTab || 'me';
  const isVisitingOther = Boolean(!pnState && options.studyHandle && options.studyHandle !== currentUser?.handle);
  const settingsHref = activeNav === 'discover' && !pnState ? '/settings?from=discover' : '/settings';
  const firstTabLabel = isVisitingOther ? escapeHtml(t('space.visitorTab')) : meLabel;
  const firstTabAriaAttrs = isVisitingOther
    ? ` aria-label="@${escapeHtml(options.studyHandle!)}" title="@${escapeHtml(options.studyHandle!)}"`
    : '';
  const clientScript = renderClientScript({
    locale, darkLabel: dark, lightLabel: light, countSuffix,
    loginPath,
    currentUserHandle: currentUser?.handle || '',
    currentUserAvatarUrl: userAvatarSrc,
    tierNames: { '5': getRatingSemanticLabel(5)!, '4': getRatingSemanticLabel(4)!, '3': getRatingSemanticLabel(3)!, '2': getRatingSemanticLabel(2)!, '1': getRatingSemanticLabel(1)!, ready: t('saved'), archive: t('archive') },
    i18nStrings: {
      copiedHtml: t('htmlCopied'),
      replyMarkup: `<span><strong>${escapeHtml(cleanPersonName(currentUser?.displayName || currentUser?.handle || ''))}</strong>: </span><span style="font-size:0.76rem;color:var(--tp-ink-muted);">${t('justNow')}</span>`,
      replyLabel: t('comments.replyAction'),
      deleteCommentLabel: t('workEdit.deleteFootprintBtn'),
      untitledPost: t('untitledPost'),
      previewUnavailable: t('previewUnavailableYourTextIsStillInTheEditor'),
      savedList: t('saved'),
      returnedToPool: t('returnedToPoolSaveToApply'),
      saved: t('saved2'),
      saveFailed: t('saveFailed'),
      generatingPoster: t('generatingPoster'),
      tasteBoardSuffix: t('tasteBoard'),
      posterExported: t('pngPosterExported'),
      archiveLabel: t('archive'),
      rowExpandLabel: t('library.expand'),
      rowCollapseLabel: t('library.collapseUp'),
      expandAllLabel: t('library.expandAllRows'),
      collapseAllLabel: t('library.collapseToOneRow'),
      globalPoolLabel: t('library.unrankedSaved'),
      candidatePoolLabel: t('library.candidatePoolForTopic'),
      stageCollectedLabel: t('library.inMyLibrary'),
      stageUncollectedLabel: t('library.collectToMyLib'),
      mobCollectedLabel: t('library.inMyLibShort'),
      inThemePrefix: t('library.inThemePrefix'),
      rankShort: t('library.rankShort'),
      justNow: t('justNow'),
      quickPublishing: t('notes.quickPublishing'),
      quickPublished: t('notes.quickPublished'),
      quickFailed: t('notes.quickFailed'),
      visibilityPublic: t('notes.visibilityPublic'),
      visibilityPrivate: t('notes.visibilityPrivate'),
      removeWork: t('notes.removeWork'),
      activeDaysTpl: t('activeD'),
      checkedInTodayTpl: t('checkedInToday'),
      copiedDiscourseMd: t('growth.copiedDiscourseMd'),
      copyFailed: t('growth.copyFailed'),
      sourceNames: {
        steam: t('source.steam'), douban: t('source.douban'), bangumi: t('source.bangumi'),
        vndb: t('source.vndb'), erogamescape: t('source.erogamescape'), goodreads: t('source.goodreads'),
        imdb: t('source.imdb'), letterboxd: t('source.letterboxd'), mal: t('source.mal'),
        howlongtobeat: t('source.howlongtobeat'), taptap: t('source.taptap'), igdb: t('source.igdb'),
        qidian: t('source.qidian'), tmdb: t('source.tmdb'), bilibili: t('source.bilibili'),
        weread: t('source.weread'), rym: t('source.rym'), musicbrainz: t('source.musicbrainz'),
      },
      wave2: {
        addToLibBtn: t('wave2.addToLibBtn'),
        addedToLib: t('wave2.addedToLib'),
        adding: t('wave2.adding'),
        titleRequired: t('wave2.titleRequired'),
        addWorkFailed: t('wave2.addWorkFailed'),
        createSubmitBtn: t('wave2.createSubmitBtn'),
        undo: t('wave2.undo'),
        undone: t('wave2.undone'),
        mediaTypeLabels: {
          game: t('wave2.mediaTypeGame'),
          anime: t('wave2.mediaTypeAnime'),
          book: t('wave2.mediaTypeBook'),
          movie: t('wave2.mediaTypeMovie'),
          screen: t('wave2.mediaTypeMovie'),
          music: t('wave2.mediaTypeMusic'),
          audio: t('wave2.mediaTypeMusic'),
          other: t('wave2.mediaTypeOther'),
        },
      },
      discovery: {
        subscribe: t('work.subscribe'),
        subscribed: t('work.subscribed'),
        likeReview: t('discover.likeReview'),
        unlikeReview: t('discover.unlikeReview'),
        likePost: t('discover.likePost'),
        unlikePost: t('discover.unlikePost'),
      },
      social: {
        follow: t('follow'),
        following: t('following2'),
        followBack: t('social.followBack'),
        unfollow: t('social.unfollow'),
        followedToast: t('social.followedToast'),
        unfollowedToast: t('social.unfollowedToast'),
        followFailed: t('social.followFailed'),
        collectedToast: t('social.collectedToast'),
        collectedToLibToast: t('social.collectedToLibToast'),
        goReviewCta: t('social.goReviewCta'),
        collectFailed: t('social.collectFailed'),
        likeFailed: t('social.likeFailed'),
        commentSubmitFailed: t('social.commentSubmitFailed'),
        commentEligibilityRequired: t('social.commentEligibilityRequired'),
        commentReviewDisabled: t('social.commentReviewDisabled'),
        commentAuthorDisabled: t('social.commentAuthorDisabled'),
        commentDeleteFailed: t('social.commentDeleteFailed'),
        commentLikeFailed: t('social.commentLikeFailed'),
        feedInLibrary: t('feed.inLibrary'),
        feedCollect: t('feed.collect'),
        feedToday: t('feed.today'),
        feedYesterday: t('feed.yesterday'),
      },
      externalNodes: {
        meta: t('protocol.extNodesMeta'),
        subscribe: t('protocol.extNodesSubscribe'),
        subscribing: t('protocol.extNodesSubscribing'),
        refresh: t('protocol.extNodesRefresh'),
        remove: t('protocol.extNodesRemove'),
        badgePrefix: t('protocol.extNodesBadgePrefix'),
        directBadgePrefix: t('protocol.directNodeBadgePrefix'),
        invalidUrl: t('protocol.extNodesInvalidUrl'),
        invalidPayload: t('protocol.extNodesInvalidPayload'),
        fetchFailed: t('protocol.extNodesFetchFailed'),
        limitReached: t('protocol.extNodesLimitReached'),
        subscribedOk: t('protocol.extNodesSubscribedOk'),
        refreshedOk: t('protocol.extNodesRefreshedOk'),
        errorTag: t('protocol.extNodesErrorTag'),
        loadingTag: t('protocol.extNodesLoadingTag'),
        readMore: t('protocol.extNodesReadMore'),
        expandFull: t('review.expandFull'),
        collapse: t('review.collapse'),
      },
      infiniteFeed: {
        prefEnabledToast: t('feed.personalizationEnabledToast'),
        prefDisabledToast: t('feed.personalizationDisabledToast'),
        prefSaveFailed: t('feed.personalizationSaveFailed'),
        hideWorkTpl: t('mute.hideWork'),
        hideThisWork: t('mute.hideThisWork'),
        unmuteThisWork: t('mute.unmuteThisWork'),
        hiddenWorkToast: t('mute.hiddenWorkToast'),
        mutedUserToast: t('mute.mutedUserToast'),
        unmutedToast: t('mute.unmutedToast'),
        muteFailed: t('mute.actionFailed'),
      },
      nsfw: {
        veilRevealAria: t('nsfw.veilRevealAria'),
        veilHideAria: t('nsfw.veilHideAria'),
        prefSavedToast: t('nsfw.prefSavedToast'),
      },
      guardrails: {
        dialogTitle: t('guardrails.reportDialogTitle'),
        reasonLabel: t('guardrails.reportReasonLabel'),
        reasonNsfw: t('guardrails.reasonNsfw'),
        reasonSpam: t('guardrails.reasonSpam'),
        reasonAbuse: t('guardrails.reasonAbuse'),
        reasonOther: t('guardrails.reasonOther'),
        detailLabel: t('guardrails.reportDetailLabel'),
        detailPlaceholder: t('guardrails.reportDetailPlaceholder'),
        cancel: t('guardrails.reportCancel'),
        submit: t('guardrails.reportSubmit'),
        submitting: t('guardrails.reportSubmitting'),
        submittedToast: t('guardrails.reportSubmittedToast'),
        rateLimited: t('guardrails.reportRateLimited'),
        failed: t('guardrails.reportFailed'),
      },
      topicPage: {
        linkCopied: t('topicPage.linkCopied'),
        copyFailed: t('growth.copyFailed'),
      },
      catalog: {
        mediaAll: t('catalog.mediaAll'), mediaGame: t('catalog.mediaGame'), mediaFilm: t('catalog.mediaFilm'), mediaBook: t('catalog.mediaBook'), mediaAudio: t('catalog.mediaAudio'),
        searchExternalBtn: t('catalog.searchExternalBtn'), searchingExternal: t('catalog.searchingExternal'), externalSectionTitle: t('catalog.externalSectionTitle'), localSectionTitle: t('catalog.localSectionTitle'),
        addBtn: t('catalog.addBtn'), addingBtn: t('catalog.addingBtn'), addedBadge: t('catalog.addedBadge'), addedToast: t('catalog.addedToast'), openWorkCta: t('catalog.openWorkCta'),
        externalEmpty: t('catalog.externalEmpty'), externalQueryRequired: t('catalog.externalQueryRequired'), externalFailed: t('catalog.externalFailed'), externalUnavailable: t('catalog.externalUnavailable'),
        materializeFailed: t('catalog.materializeFailed'), partialDegraded: t('catalog.partialDegraded'), localEmpty: t('catalog.localEmpty'), modalExternalPrompt: t('catalog.modalExternalPrompt'),
        byokStatusEmpty: t('catalog.byokStatusEmpty'), byokStatusActive: t('catalog.byokStatusActive'), byokSavedToast: t('catalog.byokSavedToast'), byokClearedToast: t('catalog.byokClearedToast'),
        studioTitle: t('catalog.studioTitle'), tabSearch: t('catalog.tabSearch'), tabCreate: t('catalog.tabCreate'), backToLibrary: t('catalog.backToLibrary'),
        linkExistingBtn: t('catalog.linkExistingBtn'), linkingBtn: t('catalog.linkingBtn'), linkedBadge: t('catalog.linkedBadge'), linkProposedBadge: t('catalog.linkProposedBadge'),
        linkPopoverTitle: t('catalog.linkPopoverTitle'), linkInLibraryTag: t('catalog.linkInLibraryTag'), linkedToast: t('catalog.linkedToast'), linkProposedToast: t('catalog.linkProposedToast'), linkBlockedToast: t('catalog.linkBlockedToast'),
        linkFailed: t('catalog.linkFailed'), linkSearchPlaceholder: t('catalog.linkSearchPlaceholder'), linkSearching: t('catalog.linkSearching'), linkNoDirectMatchHint: t('catalog.linkNoDirectMatchHint'),
        linkMatchedGroup: t('catalog.linkMatchedGroup'), linkCurrentResultsGroup: t('catalog.linkCurrentResultsGroup'), linkOtherCurrentGroup: t('catalog.linkOtherCurrentGroup'), linkSearchPrompt: t('catalog.linkSearchPrompt'), manualCreateHint: t('catalog.manualCreateHint'),
      },
    },
  });
  const ogTags = renderOpenGraphHeadTags(options.og);
  const altLinkTags = (options.alternateLinks ?? [])
    .map(
      link =>
        `<link rel="alternate" type="${escapeHtml(link.type)}" title="${escapeHtml(link.title)}" href="${escapeHtml(link.href)}" />`,
    )
    .join('\n  ');
  const rawThemeMode = options.themeMode ?? currentThemeMode();
  const ssrThemeMode: ThemePreference = rawThemeMode === 'light' || rawThemeMode === 'dark' || rawThemeMode === 'system' ? rawThemeMode : 'dark';
  const ssrResolvedTheme: 'light' | 'dark' = ssrThemeMode === 'light' ? 'light' : 'dark';
  const ssrColorScheme = ssrResolvedTheme === 'light' ? 'only light' : 'dark';
  const ssrThemeColor = ssrResolvedTheme === 'light' ? '#F4F5F8' : '#09090B';
  const viewerNsfwMode = normalizeNsfwMode(options.currentUser?.nsfwMode);
  return `<!DOCTYPE html>
<html lang="${locale}" data-theme="${ssrResolvedTheme}" data-theme-mode="${ssrThemeMode}" data-hl="${locale}" data-nsfw-mode="${escapeHtml(viewerNsfwMode)}" style="color-scheme:${ssrColorScheme};">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="referrer" content="same-origin" />
  ${options.robots ? `<meta name="robots" content="${escapeHtml(options.robots)}" />` : ''}
  <meta name="color-scheme" content="${ssrColorScheme}" id="tp-color-scheme-meta" />
  <meta name="theme-color" content="${ssrThemeColor}" id="tp-theme-color-meta" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="touched" />
  <title>${escapeHtml(title)} — ${pnState?.siteTitle ? escapeHtml(pnState.siteTitle) : `touched.page · ${escapeHtml(t('meetThroughWorksAndWords'))}`}</title>
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  ${altLinkTags}
  ${ogTags}
  <script>
    try {
      var validThemes = ['system', 'dark', 'light'];
      var urlTheme = new URLSearchParams(location.search).get('theme');
      if (validThemes.includes(urlTheme)) {
        localStorage.setItem('tp-theme', urlTheme);
        document.cookie = 'tp_theme=' + urlTheme + '; path=/; max-age=31536000; SameSite=Lax';
      }
      var rawSavedTheme = localStorage.getItem('tp-theme');
      var ssrMode = document.documentElement.getAttribute('data-theme-mode') || 'dark';
      var savedTheme = validThemes.includes(rawSavedTheme) ? rawSavedTheme : (validThemes.includes(ssrMode) ? ssrMode : 'dark');
      if (!validThemes.includes(rawSavedTheme) && validThemes.includes(ssrMode) && ssrMode !== 'dark') {
        localStorage.setItem('tp-theme', ssrMode);
      }
      var resolvedTheme = (savedTheme === 'light' || savedTheme === 'dark')
        ? savedTheme
        : (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
      var schemeVal = resolvedTheme === 'light' ? 'only light' : 'dark';
      document.documentElement.setAttribute('data-theme', resolvedTheme);
      document.documentElement.setAttribute('data-theme-mode', savedTheme);
      document.documentElement.style.colorScheme = schemeVal;
      var colorSchemeMeta = document.getElementById('tp-color-scheme-meta');
      if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', schemeVal);
      var themeColorMeta = document.getElementById('tp-theme-color-meta');
      if (themeColorMeta) themeColorMeta.setAttribute('content', resolvedTheme === 'light' ? '#F4F5F8' : '#09090B');
      if (window.TouchedNative && typeof window.TouchedNative.setStatusBarTheme === 'function') {
        window.TouchedNative.setStatusBarTheme(resolvedTheme);
      }
      var cookieMatch = /(?:^|;\\s*)tp_theme=([^;]+)/.exec(document.cookie);
      if (!cookieMatch || cookieMatch[1] !== savedTheme) {
        document.cookie = 'tp_theme=' + savedTheme + '; path=/; max-age=31536000; SameSite=Lax';
      }
      var validLocales = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'];
      var explicitLocale = new URLSearchParams(location.search).get('hl');
      var savedLocale = localStorage.getItem('tp-hl');
      if (validLocales.includes(explicitLocale)) localStorage.setItem('tp-hl', explicitLocale);
      else if (validLocales.includes(savedLocale) && savedLocale !== document.documentElement.lang) {
        var localizedUrl = new URL(location.href); localizedUrl.searchParams.set('hl', savedLocale); location.replace(localizedUrl.href);
      }
    } catch (error) { console.warn('[touched.page] Fallback:', error); }
  </script>
  <style>${GLOBAL_STUDY_CSS}</style>
  <script type="module" src="/widgets.js" defer></script>
</head>
<body>
  <header class="site-header">
    <div class="site-header-inner">
      <div class="brand-identity">
        <a href="/" class="brand-logo${activeNav === 'discover' ? ' is-active' : ''}" title="${pnState?.siteTitle ? escapeHtml(pnState.siteTitle) : (pnState ? t('personalSpace') : nav[0])}"><svg class="brand-discover-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pnState ? '<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>' : '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'}</svg><img class="brand-logo-icon" src="/favicon.svg" alt="" width="24" height="24" /><span class="brand-logo-text">${pnState?.siteTitle ? escapeHtml(pnState.siteTitle) : 'touched<span class="tp-brand-dot-accent">.</span><span class="tp-brand-page">page</span>'}</span></a>
      </div>
      ${options.customSpaceTabs !== undefined ? (options.customSpaceTabs.length > 0 ? `<nav class="site-nav header-space-tabs is-study-space" aria-label="${escapeHtml(options.customSpaceTabsLabel || t('personalSpace'))}"${options.customSpaceTabs.some(tab => tab.role === 'tab') ? ' role="tablist"' : ''}>
        <span class="liquid-nav-glider" data-liquid-glider aria-hidden="true"></span>
        ${options.customSpaceTabs.map(tab => {
          const roleAttr = tab.role ? ` role="${escapeHtml(tab.role)}"` : '';
          const selectedAttr = typeof tab.ariaSelected === 'boolean' ? ` aria-selected="${tab.ariaSelected ? 'true' : 'false'}"` : '';
          const discoverAttr = tab.discoverTab ? ` data-discover-tab-switch="${escapeHtml(tab.discoverTab)}"` : '';
          const extraAttrs = tab.attrs ? ` ${tab.attrs.trim()}` : '';
          const hrefAttr = tab.href ? ` href="${escapeHtml(tab.href)}"` : '';
          const badgeHtml = tab.badge !== undefined && String(tab.badge) !== '' ? `<span class="np-tab-count">${escapeHtml(String(tab.badge))}</span>` : '';
          return `<a${hrefAttr} draggable="false" class="nav-link np-tab-trigger ${tab.active ? 'is-active' : ''}" data-np-tab-btn="${escapeHtml(tab.id)}"${roleAttr}${selectedAttr}${discoverAttr}${extraAttrs}>${escapeHtml(tab.label)}${badgeHtml}</a>`;
        }).join('\n        ')}
      </nav>` : '') : navHandle ? `<nav class="site-nav header-space-tabs ${activeNav === 'study' ? 'is-study-space' : 'is-global-page'}" aria-label="${t('personalSpace')}">
        <span class="liquid-nav-glider" data-liquid-glider aria-hidden="true"></span>
        <a href="/@${escapeHtml(navHandle)}?tab=me" draggable="false" class="nav-link np-tab-trigger ${activeNav === 'study' && activeProfileTab === 'me' ? 'is-active' : ''}" data-np-tab-btn="me"${firstTabAriaAttrs}>${firstTabLabel}</a>
        <a href="/@${escapeHtml(navHandle)}?tab=blog" draggable="false" class="nav-link np-tab-trigger ${activeNav === 'study' && activeProfileTab === 'blog' ? 'is-active' : ''}" data-np-tab-btn="blog">${blogLabel}</a>
        <a href="/@${escapeHtml(navHandle)}?tab=library" draggable="false" class="nav-link np-tab-trigger ${activeNav === 'study' && activeProfileTab === 'library' ? 'is-active' : ''}" data-np-tab-btn="library">${libLabel}</a>
      </nav>` : ''}
      <div class="header-actions">
        <div class="header-user-capsule">
          <a href="${studyUrl}" class="header-user-chip" data-header-avatar><span class="header-user-dot${guestDotCls}">${userAvatarMarkup}</span><span>${escapeHtml(currentUser?.displayName.replace(/\s*\(.*?\)\s*/g, '') || (pnState ? unlockLabel : signIn))}</span></a>
          <details class="header-dropdown" data-header-dropdown>
            <summary class="header-dropdown-trigger" aria-label="${t('userMenu')}">
              <span class="header-mob-avatar-dot${guestDotCls}" aria-hidden="true">${userAvatarMarkup}</span>
              <svg class="header-dropdown-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <div class="header-dropdown-menu">
              <a href="${studyUrl}" class="dropdown-user-header">
                <span class="header-user-dot${guestDotCls}">${userAvatarMarkup}</span>
                <div class="dropdown-user-meta">
                  <span class="dropdown-user-name">${escapeHtml(currentUser?.displayName.replace(/\s*\(.*?\)\s*/g, '') || t('guest'))}</span>
                  <span class="dropdown-user-handle">${currentUser ? `@${escapeHtml(currentUser.handle)}` : (pnState ? unlockLabel : signIn)}</span>
                </div>
              </a>
              ${currentUser ? `<a href="${settingsHref}" class="dropdown-menu-item" data-header-settings-link>
                <span class="dropdown-item-left">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                  <span>${settings}</span>
                </span>
                <span class="dropdown-item-meta">↗</span>
              </a>` : ''}
              ${pnState && currentUser ? `<a href="/cloud" class="dropdown-menu-item" data-header-cloud-link>
                <span class="dropdown-item-left">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>
                  <span>${escapeHtml(cloudBridgeLabel)}</span>
                </span>
                <span class="dropdown-item-meta">↗</span>
              </a>
              <a href="/discover" class="dropdown-menu-item" data-header-discover-link>
                <span class="dropdown-item-left">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
                  <span>${nav[0]}</span>
                </span>
                <span class="dropdown-item-meta">↗</span>
              </a>` : ''}
              <div class="dropdown-menu-item">
                <span class="dropdown-item-left">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
                  <span>${theme}</span>
                </span>
                <select name="theme" class="dropdown-lang-select dropdown-theme-select" data-theme-select data-tp-select aria-label="${theme}">
                  <option value="system"${ssrThemeMode === 'system' ? ' selected' : ''}>${t('themeSystem')}</option>
                  <option value="dark"${ssrThemeMode === 'dark' ? ' selected' : ''}>${dark}</option>
                  <option value="light"${ssrThemeMode === 'light' ? ' selected' : ''}>${light}</option>
                </select>
              </div>
              <div class="dropdown-menu-item">
                <span class="dropdown-item-left">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                  <span>${language}</span>
                </span>
                <select name="lang" class="hl-selector dropdown-lang-select" data-hl-select data-tp-select aria-label="${language}">${LANGUAGE_OPTIONS.map(([value, label]) => `<option value="${value}" ${value === locale ? 'selected' : ''}>${label}</option>`).join('')}</select>
              </div>
              <button type="button" class="dropdown-menu-item" data-pwa-install-menu-item data-pwa-install-btn hidden>
                <span class="dropdown-item-left">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  <span>${escapeHtml(t('pwa.installMenuLabel'))}</span>
                </span>
              </button>
              <button type="button" class="dropdown-menu-item" data-native-server-switcher hidden>
                <span class="dropdown-item-left">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><line x1="6" y1="7" x2="6.01" y2="7"/><line x1="6" y1="17" x2="6.01" y2="17"/></svg>
                  <span>${escapeHtml(t('pwa.nativeSwitchServer'))}</span>
                </span>
              </button>
              ${pnState ? (
                currentUser && pnState.hasOwnerKey
                  ? `<div class="dropdown-divider"></div><form method="POST" action="/unlock/logout" class="dropdown-logout-form"><button type="submit" class="dropdown-menu-item dropdown-menu-danger" data-header-lock-btn><span class="dropdown-item-left"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>${escapeHtml(lockNodeLabel)}</span></span></button></form>`
                  : (!currentUser && pnState.hasOwnerKey
                    ? `<div class="dropdown-divider"></div><a href="/unlock" class="dropdown-menu-item" data-header-auth-link><span class="dropdown-item-left"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg><span>${escapeHtml(unlockLabel)}</span></span><span class="dropdown-item-meta">→</span></a>`
                    : '')
              ) : `<div class="dropdown-divider"></div>
              <a href="/login" class="dropdown-menu-item" data-header-auth-link>
                <span class="dropdown-item-left">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/></svg>
                  <span>${currentUser ? t('switchAccount') : t('wave2.loginOrRegister')}</span>
                </span>
                <span class="dropdown-item-meta">→</span>
              </a>
              ${currentUser ? `<form method="POST" action="/api/auth/logout" class="dropdown-logout-form"><button type="submit" class="dropdown-menu-item dropdown-menu-danger" data-header-logout-btn><span class="dropdown-item-left"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg><span>${t('logout')}</span></span></button></form>` : ''}`}
            </div>
          </details>
        </div>
      </div>
    </div>
  </header>
  <main class="page-container">
    ${bodyHtml}
  </main>
  ${!options.hideFooter && !pnState ? `<footer class="tp-site-footer" data-site-footer>
    <div class="tp-site-footer-inner">
      <span class="tp-site-footer-brand">touched.page</span>
      <span class="tp-site-footer-sep" aria-hidden="true">·</span>
      <a href="/docs" class="tp-site-footer-link" target="_blank" rel="noopener noreferrer" data-footer-docs-link>${escapeHtml(t('guardrails.docsLink'))}</a>
      <span class="tp-site-footer-sep" aria-hidden="true">·</span>
      <a href="/guidelines" class="tp-site-footer-link" data-footer-guidelines-link>${escapeHtml(t('guardrails.footerLink'))}</a>
    </div>
  </footer>` : ''}
  <div class="tp-web-scrollbar" data-web-scrollbar aria-hidden="true"><div class="tp-web-scrollbar-thumb" data-web-scrollbar-thumb></div></div>
  <script>
${clientScript}
  </script>
</body>
</html>`;
}
