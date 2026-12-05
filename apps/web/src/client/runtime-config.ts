import type { ClientScriptConfig } from './index.js';

export const STATIC_RUNTIME_CONFIG = Symbol('touched.staticRuntimeConfig');

export type RuntimeClientScriptConfig = ClientScriptConfig & {
  [STATIC_RUNTIME_CONFIG]?: true;
};

export function createStaticRuntimeConfig(): RuntimeClientScriptConfig {
  const emptyObj = {};
  return {
    [STATIC_RUNTIME_CONFIG]: true,
    locale: 'zh-CN',
    darkLabel: '',
    lightLabel: '',
    countSuffix: '',
    loginPath: '/login',
    currentUserHandle: '',
    currentUserAvatarUrl: '',
    catalogByokSyncEnabled: false,
    tierNames: {},
    i18nStrings: {
      copiedHtml: '',
      replyMarkup: '',
      replyLabel: '',
      deleteCommentLabel: '',
      untitledPost: '',
      previewUnavailable: '',
      savedList: '',
      returnedToPool: '',
      saved: '',
      saveFailed: '',
      generatingPoster: '',
      tasteBoardSuffix: '',
      posterExported: '',
      archiveLabel: '',
      rowExpandLabel: '',
      rowCollapseLabel: '',
      expandAllLabel: '',
      collapseAllLabel: '',
      globalPoolLabel: '',
      candidatePoolLabel: '',
      stageCollectedLabel: '',
      stageUncollectedLabel: '',
      mobCollectedLabel: '',
      inThemePrefix: '',
      rankShort: '',
      justNow: '',
      quickPublishing: '',
      quickPublished: '',
      quickFailed: '',
      visibilityPublic: '',
      visibilityPrivate: '',
      removeWork: '',
      activeDaysTpl: '',
      checkedInTodayTpl: '',
      copiedDiscourseMd: '',
      copyFailed: '',
      emptyHistory: '',
      replyTargetTpl: '',
      showMoreRepliesTpl: '',
      expandAllRepliesTpl: '',
      collapseAllRepliesTpl: '',
      accountDeletedToast: '',
      sourceNames: emptyObj as ClientScriptConfig['i18nStrings']['sourceNames'],
      wave2: {
        addToLibBtn: '',
        addedToLib: '',
        adding: '',
        titleRequired: '',
        addWorkFailed: '',
        createSubmitBtn: '',
        undo: '',
        undone: '',
        mediaTypeLabels: {},
      },
      discovery: {
        subscribe: '',
        subscribed: '',
        likeReview: '',
        unlikeReview: '',
        likePost: '',
        unlikePost: '',
      },
      social: {
        follow: '',
        following: '',
        followBack: '',
        unfollow: '',
        followedToast: '',
        unfollowedToast: '',
        followFailed: '',
        collectedToast: '',
        collectedToLibToast: '',
        goReviewCta: '',
        collectFailed: '',
        likeFailed: '',
        commentSubmitFailed: '',
        commentEligibilityRequired: '',
        commentReviewDisabled: '',
        commentAuthorDisabled: '',
        commentDeleteFailed: '',
        commentLikeFailed: '',
        feedInLibrary: '',
        feedCollect: '',
        feedToday: '',
        feedYesterday: '',
      },
      externalNodes: {
        meta: '',
        subscribe: '',
        subscribing: '',
        refresh: '',
        remove: '',
        badgePrefix: '',
        directBadgePrefix: '',
        invalidUrl: '',
        invalidPayload: '',
        fetchFailed: '',
        limitReached: '',
        subscribedOk: '',
        refreshedOk: '',
        errorTag: '',
        loadingTag: '',
        readMore: '',
        expandFull: '',
        collapse: '',
        ratedWork: '',
      },
      infiniteFeed: {
        prefEnabledToast: '',
        prefDisabledToast: '',
        prefSaveFailed: '',
        hideWorkTpl: '',
        hideThisWork: '',
        unmuteThisWork: '',
        hiddenWorkToast: '',
        mutedUserToast: '',
        unmutedToast: '',
        muteFailed: '',
      },
      nsfw: {
        veilRevealAria: '',
        veilHideAria: '',
        prefSavedToast: '',
      },
      coverLightbox: {
        openAria: '',
        dialogAria: '',
        closeAria: '',
      },
      guardrails: {
        dialogTitle: '',
        reasonLabel: '',
        reasonNsfw: '',
        reasonNsfwReview: '',
        reasonSpam: '',
        reasonAbuse: '',
        reasonOther: '',
        targetTypes: { work: '', review: '', article: '', user: '', comment: '' },
        detailLabel: '',
        detailPlaceholder: '',
        cancel: '',
        submit: '',
        submitting: '',
        submittedToast: '',
        rateLimited: '',
        failed: '',
      },
      topicPage: {
        linkCopied: '',
        copyFailed: '',
      },
      notifications: {
        title: '',
        bellAria: '',
        bellUnreadAria: '',
        markAllRead: '',
        markedAllReadToast: '',
        markReadFailed: '',
        empty: '',
        emptyDesc: '',
        loadFailed: '',
        retry: '',
        loadMore: '',
        actionComment: '',
        actionReply: '',
        actionFollow: '',
        unreadLabel: '',
        relMinutes: '',
        relHours: '',
        relDays: '',
      },
      catalog: {} as NonNullable<ClientScriptConfig['i18nStrings']['catalog']>,
      stickers: {
        spoilerRevealHint: '',
        spoilerPlaceholder: '',
        pickerAria: '',
        packEmoji: '',
        packKaomoji: '',
        addPackTitle: '',
        urlPlaceholder: '',
        addBtn: '',
        addingBtn: '',
        removeBtn: '',
        emptySavedPacks: '',
        invalidUrl: '',
        loadFailed: '',
        emptyPack: '',
        addedOk: '',
        loading: '',
      },
    },
  };
}

export function isStaticRuntimeConfig(config: unknown): boolean {
  return Boolean(config && typeof config === 'object' && STATIC_RUNTIME_CONFIG in config);
}

/**
 * Emits a runtime JS expression reading `TP_CFG` when compiling the shared
 * content-hashed static JS bundle, or a literal `JSON.stringify(staticVal)`
 * when direct unit tests invoke individual client fragment renderers.
 */
export function cfgJs(config: unknown, runtimeExpr: string, staticVal: unknown): string {
  return isStaticRuntimeConfig(config) ? `(${runtimeExpr})` : JSON.stringify(staticVal);
}

export function serializeJsonForScriptTag(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
