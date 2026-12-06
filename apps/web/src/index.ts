import { createWebAppContext, type CreateWebAppOptions } from './context.js';
import { createBodyLimitMiddleware } from './utils/limits.js';
import { buildHealthzPayload, type StorageEngine } from './utils/self-host.js';
import { createRobotsNoindexMiddleware } from './utils/robots.js';
import { registerSpaceRoutes } from './routes/space.routes.js';
import { registerWorksRoutes } from './routes/works.routes.js';
import { registerBlogRoutes } from './routes/blog.routes.js';
import { registerAuthSettingsRoutes } from './routes/auth-settings.routes.js';
import { registerPwaRoutes } from './routes/pwa.routes.js';
import { registerGuidelinesRoutes } from './routes/guidelines.routes.js';
import { registerLegalRoutes } from './routes/legal.routes.js';
import { registerNotificationWebRoutes } from './routes/notifications.routes.js';
import { registerStandaloneDiscoverMutesRoutes } from './routes/discover-mutes.routes.js';
import { registerStandalonePublicApiRoutes } from './routes/stickers.routes.js';
import { registerAppAssetRoutes } from './assets.js';

export {
  extractFromHtmlAndUrl,
  parseSourceAlias,
  parseSourceShorthand,
  type ExtractedWorkCandidate,
} from './site-rules/index.js';
export {
  escapeHtml,
  generateWorkCardHtml,
  normalizeRating,
  normalizeStatus,
  type ConsumptionStatus,
  type WorkCategory,
} from '@touched/widgets';
export * from './data.js';
export * from './layout.js';
export { getAppCss, getAppCssHash, getAppCssPath, getAppJs, getAppJsHash, getAppJsPath, getAppAssetsMeta, registerAppAssetRoutes, IMMUTABLE_ASSET_CACHE_CONTROL, type AppAssetsMeta } from './assets.js';
export type { ConsensusVoteAction, ConsensusVoteChoice, WorkMergeAction, WorkMergeContext, WorkMergeRepository, WorkMergeResult, WorkMergeReviewChoice, WorkPendingConsensusProposal } from './data/work-merge.js';
export { renderArticleMarkdownHtml, renderCommentInlineHtml } from './views/cards.view.js';
export { renderReviewInlineHtml } from './utils/review-inline.js';
export { renderDiscoverFeedItemsHtml } from './views/discover-infinite-cards.js';
export { renderDiscoverPage, type DiscoverViewModel } from './views/discover.view.js';
export { buildAudioPreviewConfig, buildNeteaseEmbedUrl, buildSpotifyEmbedUrl, parseAudioPreviewSources, parsePodcastRssFirstAudio, renderWorkAudioPreviewHtml } from './views/work-audio-preview.js';
export type { CreateWebAppOptions, PersonalNodeWebConfig, WebAppContext } from './context.js';
export { createMemoryWebRepository, httpUrl, type MemoryRepoOptions } from './data/memory-repository.js';
export type {
  WebRepository,
  ViewerSummary,
  RegisterStudyInput,
  UpdateProfileInput,
  SetOAuthVisibilityInput,
  UnbindOAuthInput,
  UnbindOAuthResult,
  ChangeHandleResult,
  DeleteAccountResult,
  SettingsPageData,
  SpacePageData,
  RssFeedData,
  RssMarkItem,
  ReviewerSocialContext,
  WorkEditPageData,
  WorkEditMutationInput,
  WorkEditMutationResult,
  AddWorkAliasResult,
  DeleteWorkAliasResult,
  PosterStudioData,
  TopicPageData,
  TopicPageItemData,
  TopicEditPageData,
  SaveTopicInput,
  SaveTopicResult,
  TierBatchResult,
  TierMoveResult,
  WorkKeyResolution,
  LinkWorkSourceInput,
  LinkWorkSourceResult,
  UnlinkWorkSourceResult,
  WorkPageData,
  CommunityWorkTag,
  PovPageData,
  PovRankedItem,
  WebMarkWorkInput,
  WebMarkWorkResult,
  CatalogOverlayEntry,
  CreateWorkTopicEntryInput,
  CreateWorkFromWebInput,
  CreateWorkFromWebResult,
  DiscoverPageData,
  DiscoverFeedQueryInput,
  AddUserMuteInput,
  ArticleReaderData,
  AuthorWorkStateSummary,
  NotificationActor,
  NotificationArticleSummary,
  NotificationEventType,
  NotificationItem,
  NotificationsPageResult,
  WriterPageDataResult,
  PublishArticleInput,
  PublishArticleResult,
} from './data/repository.js';
export type { WebUserProfile, LinkedOAuthAccount, OAuthProviderAvailability } from './persistence.js';
export { fetchPublic, fetchPinnedHttpsNode, publicDnsResolver, strictHttpsTransport, fetchWorkHtml, resolveArticleLinkedWorks, unquoteCorruptedText, type FetchPublicOptions, type PinnedFetchAddress, type PinnedHttpsTransport } from './persistence-net.js';
export {
  buildPosterStudioPayload,
  filterPosterRows,
  formatPosterRankedCount,
  isPosterProxyPath,
  resolvePosterCoverSource,
  type PosterCoverFetchSpec,
  type PosterFilterState,
  type PosterFilteredResult,
  type PosterNsfwMode,
  type PosterStudioPayload,
  type PosterTierRow,
  type PosterTopicPayloadItem,
  type PosterWorkPayloadItem,
} from './utils/poster-data.js';
export { POSTER_MOBILE_BREAKPOINT_PX, resolvePosterColumns } from './client/poster-canvas.js';
export { collectInlineWorkCardKeys, extractWorkKeyFromCardUrl, resolveWorkForCard } from './utils/work-card-match.js';
export { normalizeDateIso, calcReadingMinutes, networkErrorText } from './persistence-rss.js';
export {
  t,
  cleanWorkTitle,
  formatWorkTitleRef,
  wrapWorkTitleHtml,
  formatRatingCount,
  localizedWorkTitle,
  resolveWorkOriginalSubtitle,
  parseLangFilter,
  proxyImageUrl,
  workImageUrl,
  withDisplayContext,
  type CustomTierLabels,
  type ThemePreference,
} from './i18n.js';
export {
  VALID_NSFW_MODES,
  ADULT_WORK_NAMESPACES,
  nsfwModeContext,
  currentNsfwMode,
  normalizeNsfwMode,
  parseNsfwModeStrict,
  isAdultNamespace,
  isWorkNsfw,
  isArticleNsfw,
  shouldHideNsfwOnDiscover,
  shouldHideNsfwOnSpace,
  shouldBlurNsfwCover,
  resolveSafeWorkImageUrl,
  renderNsfwBadgeHtml,
  renderNsfwMiniThumbHtml,
  buildNsfwCoverPresentation,
  type NsfwDisplayMode,
  type NsfwWorkLike,
  type NsfwArticleLike,
  type NsfwCoverPresentation,
} from './utils/nsfw.js';
export * from './utils/work-visibility.js';
export {
  DISCOVER_FEED_DEFAULT_LIMIT,
  DISCOVER_FEED_MAX_LIMIT,
  clampDiscoverFeedLimit,
  parseDiscoverFeedTab,
  parseDiscoverFeedKind,
  parseExcludeIdsParam,
  encodeFeedCursor,
  decodeFeedCursor,
  feedDayKeyFromIso,
  compareChronoEntriesDesc,
  workSourceKeys,
  collapseSameDayBatchRatings,
  articleToFeedEntry,
  scoreRecommendedCandidate,
  buildWhiteBoxReason,
  formatFeedReasonText,
  interleaveByAuthorDiversity,
  type DecodedFeedCursor,
  type TastePeerProfile,
} from './utils/discover-feed-helpers.js';
export { renderLinuxDoLogoSvg } from './utils/public-bindings.js';
export * from './utils/verified-sources.js';
export * from './utils/work-titles.js';
export {
  SHORT_ID_ALPHABET,
  SHORT_ID_LENGTH,
  SHORT_ID_RE,
  generateShortId,
  isShortId,
  insertWithUniqueShortId,
} from './short-id.js';
export {
  stripArticlePlainText,
  decodeBasicEntities,
  isTitlelessArticle,
  deriveNoteExcerpt,
  resolveRssArticleTitle,
  resolveArticleDisplayLabel,
} from './utils/article-text.js';
export {
  foldFootprintsByUserWork,
  renderFoldedEarlierLogsHtml,
  resolveMediaTypeSelection,
  isSilentCollectInput,
  type FoldedFootprintGroup,
} from './utils/footprint-fold.js';
export { sanitizeEditorialStatus } from './utils/format-editorial.js';
export { parseRssScope, renderRssFeedXml, type RssScope } from './utils/rss-feed.js';
export * from './utils/touched-protocol.js';
export {
  parseWorkTierParam,
  effectiveGroupTier,
  computeWorkTierBreakdown,
  buildWorkFilterHref,
  sanitizeSafeRelativePath,
  type WorkTierFilter,
} from './utils/work-discovery.js';
export {
  resolveWorkSortParam,
  pairRatingAffinity,
  computeTasteAffinityScore,
  computePeerTasteDamping,
  sortWorkReviews,
  sortWorkArticles,
  type WorkSortMode,
  type PeerTasteDistribution,
} from './utils/taste-affinity.js';
export * from './utils/verified-image-hosts.js';
export { matchesCatalogSourceIdentity } from './utils/catalog-source-identity.js';
export { resolveCatalogEdgeUrl } from './utils/catalog-edge-config.js';
export {
  CATALOG_EDGE_AUTH_DOMAIN,
  CATALOG_EDGE_AUTH_DEFAULT_TTL_SEC,
  CATALOG_EDGE_AUTH_MAX_TTL_SEC,
  mintCatalogEdgeAuthToken,
  verifyCatalogEdgeAuthToken,
  type MintCatalogEdgeAuthTokenInput,
  type MintedCatalogEdgeAuthToken,
  type VerifyCatalogEdgeAuthTokenResult,
} from './utils/catalog-edge-auth.js';
export * from './utils/personal-overlay.js';
export * from './utils/work-equivalence-i18n.js';
export {
  isUrlLikeCreator,
  sanitizeCreatorText,
  areWorkSetsEquivalenceCompatible,
  assertWorkEquivalenceCompatible,
  checkWorkEquivalenceCompatibility,
  isWorkEquivalenceErrorCode,
  resolveSourceEquivalenceSignature,
  resolveWorkSetEquivalenceProfile,
  WorkEquivalenceError,
  WORK_EQUIVALENCE_ERROR_CODES,
  type EquivalenceCategory,
  type EquivalenceGranularity,
  type WorkEquivalenceCheckResult,
  type WorkEquivalenceErrorCode,
  type WorkEquivalenceProfile,
  type WorkEquivalenceSetInput,
  type WorkEquivalenceSourceLike,
} from '@touched/shared';
export * from './utils/invite-codes.js';
export * from './auth-utils.js';
export {
  DiskImageCache,
  createImageProxyHandler,
  matchesIfNoneMatch,
  sniffImageContentType,
  type ImageCacheOptions,
  type CachedImageMeta,
  type CachedImageEntry,
} from './utils/image-cache.js';
export {
  extractClientIp,
  parsePositiveIntEnv,
  SlidingWindowRateLimiter,
  createRateLimitMiddleware,
  type RateLimitResult,
  type SlidingWindowOptions,
  type RateLimitRuleOptions,
} from './utils/rate-limit.js';
export {
  REVIEW_NOTE_MAX,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_CJK,
  REVIEW_QUOTE_MAX_WEIGHT,
  STATUS_TEXT_MAX,
  COMMENT_BODY_MAX,
  POST_TITLE_MAX,
  POST_SUMMARY_MAX,
  POST_MARKDOWN_MAX,
  POST_CONTENT_HTML_MAX,
  TOPIC_MAX_COUNT,
  TOPIC_TITLE_MAX,
  TOPIC_DESC_MAX,
  TOPIC_CONTEXT_NOTE_MAX,
  HANDLE_MIN_LEN,
  HANDLE_MAX_LEN,
  HANDLE_RE,
  DISPLAY_NAME_MAX,
  DISPLAY_NAME_MAX_WEIGHT,
  BIO_MAX,
  TIER_LABEL_MAX,
  TIER_LABEL_MAX_WEIGHT,
  URL_MAX,
  API_KEYS_MAX_ACTIVE,
  API_KEY_NAME_MAX,
  WORK_TITLE_MAX,
  SORT_TITLE_MAX,
  BODY_LIMIT_DEFAULT_BYTES,
  BODY_LIMIT_CONTENT_BYTES,
  BODY_LIMIT_IMPORT_BYTES,
  VALID_TIER_LABEL_KEYS,
  codePointLength,
  isWithinCodePoints,
  weightedTextLength,
  isWithinWeightedLength,
  getFirstReviewLine,
  truncateToVisualWeight,
  normalizePreviewMultilineNote,
  splitReviewQuoteAndBody,
  shouldClampStageBody,
  shouldClampCardReview,
  estimateDiscoverReviewDensity,
  classifyDiscoverReviewDensity,
  formatReviewCounter,
  truncateByWeight,
  truncateCodePoints,
  isWithinUrlLimit,
  validateTierLabelsRecord,
  parseValidatedTierLabelsInput,
  isContentBodyLimitPath,
  isImportBodyLimitPath,
  createBodyLimitMiddleware,
  type DiscoverReviewDensity,
  type DiscoverReviewDensityMetrics,
  type SplitReviewResult,
  type ValidTierLabelKey,
  type ValidatedTierLabels,
} from './utils/limits.js';
export {
  resolvePublicOrigin,
  resolveAbsoluteOgImageUrl,
  buildWorkOpenGraph,
  buildArticleOpenGraph,
  buildProfileOpenGraph,
  buildTopicOpenGraph,
  buildDiscoverOpenGraph,
  renderOpenGraphHeadTags,
  type PageOpenGraphMeta,
} from './utils/opengraph.js';
export {
  formatDiscourseMarkdown,
  buildDiscourseExportPayload,
  buildPosterWatermarkSignature,
  type DiscourseMarkdownWorkItem,
  type FormatDiscourseMarkdownInput,
  type SerializedDiscourseExport,
} from './utils/discourse-markdown.js';
export { getDefaultOgPngBuffer } from './utils/og-default-png.js';
export { isPubliclyDisplayableProvider, buildPublicBinding, renderPublicBindingIconSvg, renderPublicProfileLinksHtml, type PublicDisplayProvider } from './utils/public-bindings.js';
export {
  BRAND_ICON_CACHE_CONTROL,
  PWA_ICON_CACHE_CONTROL,
  getFaviconSvg,
  getAppleTouchIconPng,
  getFavicon32Png,
  getPwaIcon192Png,
  getPwaIcon512Png,
  getPwaIcon192MaskablePng,
  getPwaIcon512MaskablePng,
  registerBrandIconRoutes,
} from './utils/brand-icons.js';
export {
  extractFirstHttpUrl,
  parseShareTargetQuery,
  normalizeUrlForMatch,
  extractTouchedWorkKeyFromUrl,
  inferMediaTypeFromUrlOnly,
  workMatchesSourceUrl,
  type ParsedSharePayload,
} from './utils/pwa-share-parse.js';
export {
  PWA_CACHE_NAME,
  PWA_PRECACHE_URLS,
  buildWebAppManifest,
  buildServiceWorkerScript,
} from './utils/pwa-sw.js';
export {
  EXTERNAL_NODES_STORAGE_KEY,
  EXTERNAL_NODES_CACHE_KEY,
  EXTERNAL_NODES_MAX,
  EXTERNAL_NODE_ITEMS_MAX,
  EXTERNAL_NODE_CACHE_TTL_MS,
  EXTERNAL_NODE_FETCH_TIMEOUT_MS,
  sanitizeExternalHttpUrl,
  normalizeExternalNodeUrl,
  deriveNodeSpaceUrl,
  parseExternalTouchedPayload,
  createStoredExternalNode,
  readExternalNodesStore,
  writeExternalNodesStore,
  upsertStoredExternalNode,
  removeStoredExternalNode,
  readExternalNodeCache,
  writeExternalNodeCache,
  buildExternalFeedItems,
  mergeFeedItemsChronologically,
  filterFeedItems,
  mergeFollowingJsonWithExternalNodes,
  mergeFollowingOpmlWithExternalNodes,
  normalizeDedupTitle,
  collectDedupWorkTitles,
  extractNormalizedSourceKeys,
  sanitizeFollowedDirectNodes,
  isDirectItemMatchingHubCard,
  computeDirectNodeMergePlan,
  type FollowedDirectNode,
  type DirectNodeDedupHubCard,
  type DirectNodeDedupIncoming,
  type DirectNodeMuteFilter,
  type DirectNodeMergePlan,
  type ExternalNodeProfile,
  type ExternalNodeReview,
  type ExternalNodePost,
  type ParsedExternalNodePayload,
  type StoredExternalNode,
  type CachedExternalNodeEntry,
  type ExternalNodesCacheMap,
  type ExternalFeedItem,
  type StorageLike,
} from './utils/external-nodes.js';
export {
  TOUCHED_JSON_CORS_HEADERS,
  isEmailAuthAllowed,
  isSelfHostMode,
  getSignupPolicyMode,
  isSignupAllowedForUserCount,
  getSelfHostOwnerHandle,
  getHomeOwnerRedirectHandle,
  resolveConfiguredPublicOrigin,
  buildHealthzPayload,
  applyTouchedJsonCorsHeaders,
  type SignupPolicyMode,
  type RuntimeMode,
  type StorageEngine,
} from './utils/self-host.js';
export * from './utils/catalog-byok-crypto.js';
export { buildRobotsTxt, createRobotsNoindexMiddleware, isRobotsNoindexEnabled, resolveLayoutRobotsMeta, ROBOTS_NOINDEX_HEADER, ROBOTS_NOINDEX_META } from './utils/robots.js';
export {
  createBlogTemplateApp,
  createVercelBlogApp,
  createVercelNodeHandler,
  fetchPersonalSpace,
  createPersonalSpaceLoader,
  PersonalSpaceError,
  type PersonalSpaceErrorCode,
  type BlogTemplateOptions,
  type PersonalSpaceOptions,
  type PersonalSpaceLoaderOptions,
  type SpaceCacheStatus,
  type LoadedPersonalSpace,
  type SpacePayload,
} from './single-tenant/index.js';

export function createWebApp(options: CreateWebAppOptions = {}) {
  const ctx = createWebAppContext(options);
  ctx.app.use('*', createRobotsNoindexMiddleware());
  ctx.app.use('*', createBodyLimitMiddleware({ skipExternalApi: Boolean(ctx.options.apiFetch) }));
  ctx.app.use('*', ctx.middleware);
  if (!options.skipHealthz) {
    ctx.app.get('/healthz', c => {
      const storage: StorageEngine =
        options.storageEngine ?? (process.env.DATABASE_URL?.trim() && process.env.VITEST !== 'true' ? 'postgres' : 'pglite');
      c.header('Cache-Control', 'no-store');
      return c.json(buildHealthzPayload(storage));
    });
  }
  registerAppAssetRoutes(ctx.app);
  registerSpaceRoutes(ctx);
  registerWorksRoutes(ctx);
  registerBlogRoutes(ctx);
  registerAuthSettingsRoutes(ctx);
  registerPwaRoutes(ctx);
  registerGuidelinesRoutes(ctx);
  registerLegalRoutes(ctx);
  registerNotificationWebRoutes(ctx);
  registerStandaloneDiscoverMutesRoutes(ctx);
  options.registerExtraRoutes?.(ctx);
  if (ctx.options.apiFetch) {
    const apiFetch = ctx.options.apiFetch;
    ctx.app.all('/api/*', c => apiFetch(c.req.raw));
    ctx.app.all('/mcp', c => apiFetch(c.req.raw));
  } else {
    registerStandalonePublicApiRoutes(ctx);
  }
  return Object.assign(ctx.app, { store: ctx.store, repo: ctx.repo });
}
