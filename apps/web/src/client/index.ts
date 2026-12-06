import { createStaticRuntimeConfig } from './runtime-config.js';
import { renderNavGlider } from './nav-glider.js';
import { renderLibraryWorkbench } from './library-workbench.js';
import { renderTiermakerBoard } from './tiermaker-board.js';
import { renderCommentsWriter } from './comments-writer.js';
import { renderBlogReader } from './blog-reader.js';
import { renderArticleScrollSpyScript } from './article-scroll-spy.js';
import { renderQuickNoteScript } from './quick-note.js';
import { renderWorkEditSources } from './work-edit-sources.js';
import { renderWorkEditMetaPreviewScript } from './work-edit-meta-preview.js';
import { renderWorkEditConsensusScript } from './work-edit-consensus.js';
import { renderWorkEditMergeScript } from './work-edit-merge.js';
import { renderWorkEditorCreateScript } from './work-editor-create.js';
import { renderDiscourseCopyClickHandler } from './discourse-copy.js';
import { renderWave2ClientScript } from './library-add-work.js';
import { renderCatalogByokScript } from './catalog-byok.js';
import { renderCatalogSearchSharedScript } from './catalog-search-shared.js';
import { renderDiscoverySocialScript } from './discovery-social.js';
import { renderDiscoverInfiniteScript } from './discover-infinite.js';
import { renderDiscoverMutesScript } from './discover-mutes.js';
import { renderReviewDisplayScript } from './review-display.js';
import { renderExternalNodesRuntimeScript } from './external-nodes.js';
import { renderExternalNodesFeedScript } from './external-nodes-feed.js';
import { renderPwaInstallScript } from './pwa-install.js';
import { renderPwaShareScript } from './pwa-share.js';
import { renderAppNotificationsScript } from './app-notifications.js';
import { renderAppDesktopTrayScript } from './app-desktop-tray.js';
import { renderAppShortcutsScript } from './app-shortcuts.js';
import { renderAppNodeSwitcherScript } from './app-node-switcher.js';
import { renderAppOfflineSyncScript } from './app-offline-sync.js';
import { renderAppUpdateCheckScript } from './app-update-check.js';
import { renderAppGameLaunchScript } from './app-game-launch.js';
import { renderAppWindowChromeScript } from './app-window-chrome.js';
import { renderAuthNativeScript } from './auth-native.js';
import { renderSettingsNavScript } from './settings-nav.js';
import { renderSettingsInvitesScript } from './settings-invites.js';
import { renderSettingsDeleteAccountScript } from './settings-delete-account.js';
import { renderToastScript } from './toast.js';
import { renderLocalFetchBridgeScript } from './local-fetch-bridge.js';
import { renderPopoverControllerScript } from './popover-controller.js';
import { renderAjaxActionScript } from './ajax-action.js';
import { renderNsfwClientScript } from './nsfw-reveal.js';
import { renderCoverLightboxScript } from './cover-lightbox.js';
import { renderReportDialogScript } from './report-dialog.js';
import { renderWorkReviewsSwitchScript } from './work-reviews-switch.js';
import { renderTopicPageScript } from './topic-page.js';
import { renderNotificationsClientScript } from './notifications.js';
import { renderMobileSmartStickyScript } from './mobile-smart-sticky.js';
import { renderSpaceLiveSyncScript } from './space-live-sync.js';
import { renderSoftNavScript } from './soft-nav.js';
import { renderSourcePopoverScript } from './source-popover.js';
import { renderStickerPickerScript } from './sticker-picker.js';
import { renderAudioPreviewClientScript } from './audio-preview-player.js';
import { renderClientSourceBadgeHelpers } from '../utils/verified-sources.js';

/** Server-resolved labels and identity used by the inline browser script. */
export interface ClientScriptConfig {
  locale: string;
  darkLabel: string;
  lightLabel: string;
  countSuffix: string;
  loginPath?: string;
  currentUserHandle: string;
  currentUserAvatarUrl?: string;
  catalogByokSyncEnabled?: boolean;
  tierNames: Record<string, string | undefined>;
  i18nStrings: {
    copiedHtml: string;
    replyMarkup: string;
    replyLabel: string;
    deleteCommentLabel: string;
    untitledPost: string;
    previewUnavailable: string;
    savedList: string;
    returnedToPool: string;
    saved: string;
    saveFailed: string;
    generatingPoster: string;
    tasteBoardSuffix: string;
    posterExported: string;
    archiveLabel: string;
    rowExpandLabel: string;
    rowCollapseLabel: string;
    expandAllLabel: string;
    collapseAllLabel: string;
    globalPoolLabel: string;
    candidatePoolLabel: string;
    stageCollectedLabel: string;
    stageUncollectedLabel: string;
    mobCollectedLabel: string;
    inThemePrefix: string;
    rankShort: string;
    justNow: string;
    quickPublishing: string;
    quickPublished: string;
    quickFailed: string;
    visibilityPublic: string;
    visibilityPrivate: string;
    removeWork: string;
    activeDaysTpl: string;
    checkedInTodayTpl: string;
    copiedDiscourseMd: string;
    copyFailed: string;
    emptyHistory?: string;
    replyTargetTpl?: string;
    showMoreRepliesTpl?: string;
    expandAllRepliesTpl?: string;
    collapseAllRepliesTpl?: string;
    accountDeletedToast?: string;
    sourceNames: Record<
      'steam' | 'douban' | 'bangumi' | 'vndb' | 'erogamescape' | 'goodreads' | 'imdb' |
      'letterboxd' | 'mal' | 'howlongtobeat' | 'taptap' | 'igdb' |
      'qidian' | 'tmdb' | 'bilibili' | 'weread' | 'rym' | 'musicbrainz' |
      'naverseries' | 'novelpia' | 'bookwalker' | 'ranobedb' | 'openlibrary' |
      'syosetsu' | 'gog' | 'anilist' | 'applepodcasts' | 'neodb' | 'xbox', string
    >;
    wave2: {
      addToLibBtn: string;
      addedToLib: string;
      adding: string;
      titleRequired: string;
      addWorkFailed: string;
      createSubmitBtn: string;
      undo: string;
      undone: string;
      mediaTypeLabels: Record<string, string>;
    };
    discovery: {
      subscribe: string;
      subscribed: string;
      likeReview: string;
      unlikeReview: string;
      likePost: string;
      unlikePost: string;
    };
    social: {
      follow: string;
      following: string;
      followBack: string;
      unfollow: string;
      followedToast: string;
      unfollowedToast: string;
      followFailed: string;
      collectedToast: string;
      collectedToLibToast: string;
      goReviewCta: string;
      collectFailed: string;
      likeFailed: string;
      commentSubmitFailed: string;
      commentEligibilityRequired?: string;
      commentReviewDisabled?: string;
      commentAuthorDisabled?: string;
      commentDeleteFailed: string;
      commentLikeFailed: string;
      feedInLibrary: string;
      feedCollect: string;
      feedToday: string;
      feedYesterday: string;
    };
    externalNodes: {
      meta: string;
      subscribe: string;
      subscribing: string;
      refresh: string;
      remove: string;
      badgePrefix: string;
      directBadgePrefix: string;
      invalidUrl: string;
      invalidPayload: string;
      fetchFailed: string;
      limitReached: string;
      subscribedOk: string;
      refreshedOk: string;
      errorTag: string;
      loadingTag: string;
      readMore: string;
      expandFull: string;
      collapse: string;
      ratedWork?: string;
    };
    infiniteFeed: {
      prefEnabledToast: string;
      prefDisabledToast: string;
      prefSaveFailed: string;
      hideWorkTpl: string;
      hideThisWork: string;
      unmuteThisWork: string;
      hiddenWorkToast: string;
      mutedUserToast: string;
      unmutedToast: string;
      muteFailed: string;
    };
    nsfw: {
      veilRevealAria: string;
      veilHideAria: string;
      prefSavedToast: string;
    };
    coverLightbox?: {
      openAria: string;
      dialogAria: string;
      closeAria: string;
    };
    guardrails: {
      dialogTitle: string;
      reasonLabel: string;
      reasonNsfw: string;
      reasonNsfwReview: string;
      reasonSpam: string;
      reasonAbuse: string;
      reasonOther: string;
      targetTypes: Record<'work' | 'review' | 'article' | 'user' | 'comment', string>;
      detailLabel: string;
      detailPlaceholder: string;
      cancel: string;
      submit: string;
      submitting: string;
      submittedToast: string;
      rateLimited: string;
      failed: string;
    };
    topicPage?: {
      linkCopied: string;
      copyFailed: string;
    };
    notifications?: {
      title: string;
      bellAria: string;
      bellUnreadAria: string;
      markAllRead: string;
      markedAllReadToast: string;
      markReadFailed: string;
      empty: string;
      emptyDesc: string;
      loadFailed: string;
      retry: string;
      loadMore: string;
      actionComment: string;
      actionReply: string;
      actionFollow: string;
      unreadLabel: string;
      relMinutes: string;
      relHours: string;
      relDays: string;
      appNativeEnabledToast?: string;
      appNativeDisabledToast?: string;
      appNativeDeniedToast?: string;
      appNativeFailedToast?: string;
      appTrayEnabledToast?: string;
      appTrayDisabledToast?: string;
      appTrayFailedToast?: string;
    };
    appClient?: {
      nodeInvalidToast?: string;
      nodeHealthFailedToast?: string;
      nodeSwitchedToast?: string;
      nodeRestoredToast?: string;
      nodeSwitchFailedToast?: string;
      offlineNotSynced?: string;
      offlineMetaTpl?: string;
      offlineSyncedToast?: string;
      offlineSyncFailedToast?: string;
      offlineOpenFailedToast?: string;
      shortcutEnabledToast?: string;
      shortcutDisabledToast?: string;
      shortcutFailedToast?: string;
      upToDateToast?: string;
      updateAvailableLink?: string;
      updateCheckFailedToast?: string;
    };
    catalog?: {
      mediaAll: string;
      mediaGame: string;
      mediaFilm: string;
      mediaBook: string;
      mediaAudio: string;
      searchExternalBtn: string;
      searchingExternal: string;
      externalSectionTitle: string;
      localSectionTitle: string;
      addBtn: string;
      addingBtn: string;
      addedBadge: string;
      addedToast: string;
      openWorkCta: string;
      externalEmpty: string;
      externalQueryRequired: string;
      externalFailed: string;
      externalUnavailable: string;
      materializeFailed: string;
      partialDegraded: string;
      localEmpty: string;
      modalExternalPrompt: string;
      byokStatusEmpty?: string;
      byokStatusActive?: string;
      byokStatusActiveSynced?: string;
      byokSavedToast?: string;
      byokSavedSyncedToast?: string;
      byokSyncEnabledToast?: string;
      byokSyncDisabledToast?: string;
      byokSyncFailedToast?: string;
      byokClearedToast?: string;
      byokClearedSyncedToast?: string;
      byokLocalNote?: string;
      byokSyncedNote?: string;
      byokClearBtn?: string;
      byokClearSyncedBtn?: string;
      studioTitle?: string;
      tabSearch?: string;
      tabCreate?: string;
      backToLibrary?: string;
      linkExistingBtn?: string;
      linkingBtn?: string;
      linkedBadge?: string;
      linkProposedBadge?: string;
      linkPopoverTitle?: string;
      linkInLibraryTag?: string;
      linkedToast?: string;
      linkProposedToast?: string;
      linkBlockedToast?: string;
      linkFailed?: string;
      linkSearchPlaceholder?: string;
      linkSearching?: string;
      linkNoDirectMatchHint?: string;
      linkMatchedGroup?: string;
      linkCurrentResultsGroup?: string;
      linkOtherCurrentGroup?: string;
      linkSearchPrompt?: string;
      manualCreateHint?: string;
      searchInputPlaceholder?: string;
      urlExtractSectionTitle?: string;
      urlExtracting?: string;
      urlExtractBlocked?: string;
      urlExtractFailed?: string;
      urlExtractUnavailable?: string;
      urlExtractManualBtn?: string;
      personalLinkTag?: string;
      guestExternalHint?: string;
      guestUrlExtractHint?: string;
      sourceQidian?: string;
      localFetchSavedAuto?: string;
      localFetchSavedOnly?: string;
      urlExtractLocalOnlyHint?: string;
    };
    stickers?: {
      spoilerRevealHint: string;
      spoilerPlaceholder: string;
      pickerAria: string;
      packEmoji: string;
      packKaomoji: string;
      addPackTitle: string;
      urlPlaceholder: string;
      addBtn: string;
      addingBtn: string;
      removeBtn: string;
      emptySavedPacks: string;
      invalidUrl: string;
      loadFailed: string;
      emptyPack: string;
      addedOk: string;
      loading: string;
    };
    audioPreview?: {
      regionAria: string; play30s: string; playPodcast: string; loading: string; playAria: string; pauseAria: string;
      scrubAria: string; tracksToggle: string; notFound: string; podcastCorsFallback: string; openPodcastLink: string;
      playbackError: string; spotifyEmbed: string; neteaseEmbed: string;
    };
  };
}

/** Fragments share one script scope and the original delegated event handlers. */
export interface ClientScriptParts {
  setup: string;
  clicks: Record<string, string>;
  submit?: string;
  after: string;
  writer?: string;
}

export function renderClientScript(config: ClientScriptConfig): string {
  const nav = renderNavGlider(config);
  const workbench = renderLibraryWorkbench(config);
  const tiermaker = renderTiermakerBoard(config);
  const comments = renderCommentsWriter(config);
  const blogReader = renderBlogReader(config);
  const articleScrollSpy = renderArticleScrollSpyScript();
  const quickNote = renderQuickNoteScript(config);
  const workEditSources = renderWorkEditSources(config);
  const discourseCopyClick = renderDiscourseCopyClickHandler(config);
  const catalogByok = renderCatalogByokScript(config);
  const catalogSearch = renderCatalogSearchSharedScript(config);
  const wave2 = renderWave2ClientScript(config);
  const discoverySocial = renderDiscoverySocialScript(config);
  const discoverInfinite = renderDiscoverInfiniteScript(config);
  const discoverMutes = renderDiscoverMutesScript(config);
  const reviewDisplay = renderReviewDisplayScript();
  const externalNodesRuntime = renderExternalNodesRuntimeScript();
  const externalNodesFeed = renderExternalNodesFeedScript(config);
  const nsfwClient = renderNsfwClientScript(config);
  const coverLightbox = renderCoverLightboxScript(config);
  const reportDialog = renderReportDialogScript(config);
  const workReviews = renderWorkReviewsSwitchScript();
  const topicPage = renderTopicPageScript(config);
  const notifications = renderNotificationsClientScript(config);
  const sourcePopover = renderSourcePopoverScript();
  const stickerPicker = renderStickerPickerScript(config);
  const audioPreview = renderAudioPreviewClientScript(config);
  // Preserve short-circuit ordering, including outside-click dismissal before actions.
  const clicks = [
    nsfwClient.clicks.nsfw,
    coverLightbox.clicks.coverLightbox,
    reportDialog.clicks.report || '',
    nav.clicks.header, '      if (handlePopoverOutsideClick(e.target)) return;\n', sourcePopover.clicks.sourcePopover, stickerPicker.clicks.stickerPicker, audioPreview.clicks.audioPreview, notifications.clicks.notifications, workbench.clicks.filters, nav.clicks.theme,
    topicPage.clicks.topicPage, discourseCopyClick, reviewDisplay.clicks.reviewExpand, catalogByok.clicks.byok, catalogSearch.clicks.catalog, wave2.clicks.wave2, discoverMutes.clicks.mutes || '', discoverInfinite.clicks.infinite || '', workReviews.clicks.workReviews, discoverySocial.clicks.discovery, workbench.clicks.work, comments.clicks.carousel, articleScrollSpy.clicks.articleScrollSpy, nav.clicks.tabs,
    workbench.clicks.library, blogReader.clicks.blog, quickNote.clicks.quickNote,
    comments.clicks.discover, tiermaker.clicks.share, comments.clicks.copy,
  ].join('');
  return `    const tpDeferInitToMount = true;
${renderToastScript()}${renderPopoverControllerScript()}${renderAjaxActionScript(config)}${renderClientSourceBadgeHelpers()}${renderLocalFetchBridgeScript(config)}${sourcePopover.setup}${stickerPicker.setup}${audioPreview.setup}${nsfwClient.setup}${coverLightbox.setup}${reportDialog.setup}${nav.setup}${articleScrollSpy.setup}${notifications.setup}${reviewDisplay.setup}${externalNodesRuntime}${discoverMutes.setup}${discoverInfinite.setup}${workReviews.setup}${workbench.setup}${catalogByok.setup}${catalogSearch.setup}${wave2.setup}${blogReader.setup}${quickNote.setup}
    document.addEventListener('click', (e) => {
${clicks}
    });
    document.addEventListener('submit', (e) => {
${stickerPicker.submit || ''}${reportDialog.submit || ''}${discoverySocial.submit || ''}${catalogSearch.submit || ''}${wave2.submit || ''}${tiermaker.submit}${quickNote.submit || ''}${comments.submit}
    });
${sourcePopover.after}${stickerPicker.after}${audioPreview.after}${nsfwClient.after}${coverLightbox.after}${reportDialog.after}${notifications.after}${comments.after}${tiermaker.after}${blogReader.after}${quickNote.after}${reviewDisplay.after}${catalogByok.after}${catalogSearch.after}${wave2.after}${nav.after}${discoverMutes.after}${discoverInfinite.after}${workReviews.after}${externalNodesFeed.after}${workEditSources}${renderWorkEditMetaPreviewScript()}${renderWorkEditorCreateScript(config)}${renderWorkEditMergeScript()}${renderWorkEditConsensusScript(config)}${renderPwaInstallScript()}${renderPwaShareScript()}${renderAppNotificationsScript(config)}${renderAppDesktopTrayScript(config)}${renderAppShortcutsScript(config)}${renderAppNodeSwitcherScript(config)}${renderAppOfflineSyncScript(config)}${renderAppUpdateCheckScript(config)}${renderAppGameLaunchScript(config)}${renderAppWindowChromeScript()}${renderAuthNativeScript()}${renderSettingsNavScript()}${renderSettingsInvitesScript()}${renderSettingsDeleteAccountScript(config)}${renderMobileSmartStickyScript()}${renderSpaceLiveSyncScript()}${renderSoftNavScript()}${comments.writer || ''}`;
}

export function renderStaticClientScript(): string {
  const body = renderClientScript(createStaticRuntimeConfig());
  return `(() => {
  if (typeof window !== 'undefined' && window.__TP_APP_BOOTED__) return;
  if (typeof window !== 'undefined') window.__TP_APP_BOOTED__ = true;
  const __tpReadClientConfig = () => {
    const el = typeof document !== 'undefined' ? document.getElementById('tp-client-config') : null;
    if (el && el.textContent) {
      try {
        return JSON.parse(el.textContent);
      } catch (error) {
        console.warn('[touched.page] Client config parse fallback:', error);
      }
    }
    return (typeof window !== 'undefined' && window.__TP_CLIENT_CONFIG__) || {};
  };
  const TP_CFG = Object.assign({
    locale: 'zh-CN',
    darkLabel: 'Dark',
    lightLabel: 'Light',
    countSuffix: '',
    loginPath: '/login',
    currentUserHandle: '',
    currentUserAvatarUrl: '',
    catalogByokSyncEnabled: false,
    tierNames: {},
    i18nStrings: {},
  }, __tpReadClientConfig());
  if (typeof window !== 'undefined') {
    window.__TP_CLIENT_CONFIG__ = TP_CFG;
    window.__tpSyncClientConfig = (nextDoc) => {
      const src = nextDoc && nextDoc.getElementById ? nextDoc.getElementById('tp-client-config') : null;
      if (!src || !src.textContent) return;
      try {
        const parsed = JSON.parse(src.textContent);
        if (parsed && typeof parsed === 'object') {
          Object.assign(TP_CFG, parsed);
          const cur = document.getElementById('tp-client-config');
          if (cur) cur.textContent = src.textContent;
        }
      } catch (error) {
        console.warn('[touched.page] Soft-nav client config sync fallback:', error);
      }
    };
  }
${body}
})();
`;
}
