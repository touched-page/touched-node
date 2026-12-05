import type { ConsumptionStatus } from '@touched/widgets';
import type { ExtractedWorkCandidate } from '../site-rules/index.js';
import type { CustomTierLabels } from '../i18n.js';
import type { LayoutUser } from '../layout.js';
import type { WebUserProfile } from '../persistence.js';
import type { ChangeHandleResult, DeleteAccountResult, UnbindOAuthInput, UnbindOAuthResult } from '../persistence-account.js';
export type { ChangeHandleResult, DeleteAccountResult, UnbindOAuthInput, UnbindOAuthResult };
import type { TouchedProtocolData } from '../utils/touched-protocol.js';
import type { FollowedDirectNode } from '../utils/direct-node-dedup.js';
import type { NsfwDisplayMode } from '../utils/nsfw.js';
import type { DefaultWorkVisibility } from '../utils/work-visibility.js';
import type { AdminInviteCodeItem, CreateAdminInviteInput, CreateAdminInviteResult, RedeemInviteResult, RevokeAdminInviteResult } from '../utils/invite-codes.js';
import type { ArticleReaderData, AuthorWorkStateSummary } from './article-reader-types.js';
export type { ArticleReaderData, AuthorWorkStateSummary };
import type { TopicPageData, TopicPageItemData } from './topic-page-types.js';
import type { WorkMergeRepository } from './work-merge.js';
import type { CatalogKeysRepository } from '../utils/catalog-byok-crypto.js';
export type { TopicPageData, TopicPageItemData };
import type {
  CommunityWorkTag, DemoArticle, DemoFootprint, DemoSourceRef, DemoTopic, DemoUserState, DemoUserStudy, DemoWork,
  DiscoverFeedKind, DiscoverFeedPageResult, DiscoverFeedTab, DiscoverFollowingPerson, DiscoverViewerWorkState,
  NotificationActor, NotificationArticleSummary, NotificationEventType, NotificationItem, NotificationsPageResult,
  UserMuteItem, UserMutesResult, ViewerMuteClientSummary,
} from './types.js';
export type { CommunityWorkTag, NotificationActor, NotificationArticleSummary, NotificationEventType, NotificationItem, NotificationsPageResult };

export interface ViewerSummary extends LayoutUser {
  checkinDaysCount: number;
  tierLabels?: CustomTierLabels;
}

export interface RegisterStudyInput {
  handle: string;
  displayName: string;
  email: string;
  authUserId: string;
}

export interface UpdateProfileInput {
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  blogUrl?: string;
  blogUrlPublic?: boolean;
  nodeUrl?: string;
  nodeUrlPublic?: boolean;
  rssUrl?: string;
  rssSyncMode?: 'all' | 'cards_only';
  email?: string;
  themeCssUrl?: string;
}

export interface SetOAuthVisibilityInput {
  provider: string;
  providerAccountId?: string;
  isPublic: boolean;
}

export interface SettingsPageData {
  study: DemoUserStudy;
  profile: WebUserProfile;
  canPublishPublicly: boolean;
  isAdmin?: boolean;
  adminInvites?: AdminInviteCodeItem[];
  personalizationEnabled?: boolean;
  nsfwMode?: NsfwDisplayMode;
  defaultWorkVisibility?: DefaultWorkVisibility;
  catalogByokSyncEnabled?: boolean;
  mutes?: UserMutesResult;
  avatars: Record<string, string>;
  extraProtocolHtml?: string;
}

export interface SpacePageData {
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
  tierLabels?: CustomTierLabels;
  avatars: Record<string, string>;
}

export interface RssMarkItem {
  id: string;
  workId: string;
  workTitle: string;
  rating?: number;
  statusText?: string;
  note: string;
  createdAt: string;
  kind: 'log' | 'state';
}

export interface RssFeedData {
  handle: string;
  displayName: string;
  bio: string;
  preferredLanguage: string;
  tierLabels?: CustomTierLabels;
  articles: DemoArticle[];
  marks: RssMarkItem[];
}

export interface WorkEditPageData {
  handle: string;
  study: DemoUserStudy;
  work: DemoWork;
  tierLabels?: CustomTierLabels;
  avatars: Record<string, string>;
  mergeLibraryWorks?: readonly DemoWork[];
  workEditGuard?: {
    isSharedWork: boolean;
    canManageGlobalMeta: boolean;
  };
}

export interface WorkEditMutationInput {
  body: Record<string, unknown>;
  isJson: boolean;
}

export type WorkEditMutationResult =
  | { kind: 'not_found' }
  | { kind: 'error'; status: 400 | 403 | 409; error: string }
  | { kind: 'deleted_footprint'; footprintId: string }
  | { kind: 'saved_footprint'; footprintId: string }
  | { kind: 'saved_state'; state: DemoUserState };

export type AddWorkAliasResult =
  | { ok: true; locale: string; badge: string; title: string; duplicate: boolean; pendingConsensus?: boolean; titlesI18n: Record<string, string[]>; message: string }
  | { ok: false; status: 400 | 403 | 404; error: string };

export type DeleteWorkAliasResult =
  | { ok: true; titlesI18n: Record<string, string[]>; message: string }
  | { ok: false; status: 400 | 403 | 404; error: string };

export interface PosterStudioData {
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
  tierLabels?: CustomTierLabels;
  avatars: Record<string, string>;
}

export interface TopicEditPageData {
  handle: string;
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
  topic?: DemoTopic;
  tierLabels?: CustomTierLabels;
  avatars: Record<string, string>;
}

export interface SaveTopicInput {
  body: Record<string, unknown>;
  isJson: boolean;
}

export type SaveTopicResult =
  | { kind: 'not_found' }
  | { kind: 'error'; status: 400; error: string }
  | { kind: 'saved_global'; tierLabels?: CustomTierLabels }
  | { kind: 'saved_topic'; topic: DemoTopic };

export type TierBatchResult =
  | { ok: true; topic?: DemoTopic }
  | { ok: false; status: 400 | 404; error: string };

export type TierMoveResult =
  | { ok: true; workId: string; targetTier: string; topicId?: string }
  | { ok: false; status: 400 | 404; error: string };

export interface WorkKeyResolution {
  canonicalKey: string;
  matchedVia: 'canonical' | 'merged' | 'alias';
}

export interface LinkWorkSourceInput {
  attachOnly?: boolean;
  sourceInput?: string;
  url?: string;
  namespace?: string;
  externalId?: string;
  canonicalUrl?: string;
  title?: string;
  originalTitle?: string;
  localizedTitles?: Record<string, string[]>;
  coverUrl?: string;
  backdropUrl?: string;
  category?: DemoWork['category'];
  subtype?: string;
  creatorText?: string;
  releaseYear?: number;
  isNsfw?: boolean;
}

export type LinkWorkSourceResult =
  | {
      ok: true;
      status: 'linked' | 'already_linked' | 'merged' | 'proposed';
      workId: string;
      canonicalKey: string;
      canonicalWorkSlug?: string;
      sourceRef?: DemoSourceRef;
      pendingSourceRef?: DemoSourceRef;
      verified?: boolean;
      badge?: { label: string; bg: string; fg: string; icon?: string };
      mergedWorkId?: string;
      proposalId?: string;
      deduplicated?: boolean;
      proposal?: import('./work-merge.js').WorkPendingConsensusProposal;
      consensus?: { yesCount: number; noCount: number; total: number; quorum?: number; disputed?: boolean; blockedDoNotMerge?: boolean };
      message: string;
    }
  | { ok: false; status: 400 | 403 | 404 | 409; error: string };

export type UnlinkWorkSourceResult =
  | {
      ok: true;
      status: 'unlinked' | 'split' | 'withdrawn';
      workId: string;
      canonicalKey: string;
      removedSourceRefId: string;
      message: string;
    }
  | { ok: false; status: 400 | 403 | 404 | 409; error: string };

export interface ReviewerSocialContext {
  isFollowing: boolean;
  sharedRatedCount: number;
  sharedTier5Count: number;
  affinityScore?: number;
}

export interface WorkPageData {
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
  reviewerContextByHandle: Record<string, ReviewerSocialContext>;
  avatars: Record<string, string>;
}

export interface PovRankedItem {
  workId: string;
  workTitle: string;
  topicScore: number;
  globalRating: number;
  contextNote: string;
}

export interface PovPageData {
  tag: string;
  description: string;
  rankedItems: PovRankedItem[];
  posterStates: DemoUserState[];
  worksMap: Record<string, DemoWork>;
  avatars: Record<string, string>;
}

export interface WebMarkWorkInput {
  preserveTags?: boolean;
  status: ConsumptionStatus;
  systemList: string | undefined;
  rating: number | undefined;
  note: string;
  tags: string[];
  topicTitle: string;
  topicScore: unknown;
  topicNote: string;
  visibility?: 'public' | 'private';
  allowComments: boolean;
  justNowLabel: string;
}

export type WebMarkWorkResult =
  | { kind: 'not_found' }
  | { kind: 'error'; status: 400; error: string }
  | { kind: 'ok'; state: DemoUserState; footprint: DemoFootprint | null };

export interface CatalogOverlayEntry {
  existingWorkId: string;
  existingPublicId: string;
  inLibrary: boolean;
  isNsfw: boolean;
  personalTitle?: string;
  personalCoverUrl?: string;
  pendingConsensus?: boolean;
}

export interface CreateWorkTopicEntryInput {
  key: string;
  score?: number;
  note?: string;
}

export interface CreateWorkFromWebInput {
  title: string;
  mediaType?: string;
  subtype?: string;
  sourceUrl?: string;
  sourceNamespace?: string;
  sourceExternalId?: string;
  localizedTitles?: Record<string, string[]>;
  systemList?: string;
  rating?: number;
  statusText?: string;
  note?: string;
  visibility?: 'public' | 'private';
  coverUrl?: string;
  backdropUrl?: string;
  originalTitle?: string;
  releaseYear?: number;
  creatorText?: string;
  tags?: string[];
  topicIds?: string[];
  topicEntries?: CreateWorkTopicEntryInput[];
  isNsfw?: boolean;
  justNowLabel: string;
  allowLiveFetch?: boolean;
}

export type CreateWorkFromWebResult =
  | { kind: 'error'; status: 400; error: string }
  | { kind: 'ok'; work: DemoWork; state: DemoUserState; footprint: DemoFootprint | null; created: boolean };

export interface DiscoverPageData {
  impressions: DemoFootprint[];
  articles: DemoArticle[];
  hasFollowingStream: boolean;
  followingCount: number;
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
  avatars: Record<string, string>;
}

export interface DiscoverFeedQueryInput {
  tab: DiscoverFeedTab;
  kind?: DiscoverFeedKind;
  lang?: string;
  cursor?: string | null;
  exclude?: string[];
  limit?: number;
  personalized?: boolean;
}

export type AddUserMuteInput =
  | { targetType: 'work'; workId: string }
  | { targetType: 'user'; handle: string };

export type WriterPageDataResult =
  | { kind: 'not_found' }
  | { kind: 'forbidden' }
  | {
      kind: 'ok';
      authorStudy: DemoUserStudy;
      works: Record<string, DemoWork>;
      workId: string;
      draft: Record<string, unknown>;
      avatars: Record<string, string>;
    };

export interface PublishArticleInput {
  articleId?: string;
  title?: string;
  workId: string;
  workIds?: string[];
  contentMarkdown: string;
  summary?: string;
  originalUrl: string;
  visibility: 'public' | 'private';
  displayMode?: DemoArticle['displayMode'];
  allowComments: boolean;
  isNsfw?: boolean;
}

export type PublishArticleResult =
  | { kind: 'not_found' }
  | { kind: 'forbidden' }
  | { kind: 'error'; error: string }
  | { kind: 'ok'; article: DemoArticle };

export interface WebRepository extends Partial<WorkMergeRepository>, Partial<CatalogKeysRepository> {
  // Auth, sessions & profile settings
  resolveSession(token: string): Promise<string | null>;
  createSession(handle: string, demo?: boolean): Promise<string>;
  revokeSession(token: string): Promise<void>;
  hasStudy(handle: string): Promise<boolean>;
  countUsers(): Promise<number>;
  findHandleByAuthUserId(authUserId: string): Promise<string | null>;
  registerStudy(input: RegisterStudyInput): Promise<{ handle: string }>;
  getViewerSummary(handle: string | null): Promise<ViewerSummary | null>;
  getDemoSwitchHandles(): Promise<string[]>;
  getSettingsPageData(handle: string): Promise<SettingsPageData | null>;
  updateProfileSettings(handle: string, input: UpdateProfileInput): Promise<{ ok: true } | { ok: false; error: string }>;
  setOAuthAccountVisibility(
    handle: string,
    input: SetOAuthVisibilityInput,
  ): Promise<{ ok: true; isPublic: boolean } | { ok: false; status: 400 | 404; error: string }>;
  unbindOAuthAccount(handle: string, input: UnbindOAuthInput): Promise<UnbindOAuthResult>;
  changeHandle(handle: string, newHandle: unknown): Promise<ChangeHandleResult>;
  deleteAccount?(handle: string, confirmHandle: unknown): Promise<DeleteAccountResult>;
  verifyBlogDomain(handle: string, trustedOrigin?: string): Promise<{ ok: true; message: string } | { ok: false; error: string }>;
  syncRssFeed(handle: string, rssUrl?: string, rssSyncMode?: 'all' | 'cards_only'): Promise<{ message: string; status: 'ok' | 'error' }>;
  syncAllRssFeeds(): Promise<Array<{ handle: string; status: 'ok' | 'error'; message: string }>>;
  generateApiKey(handle: string, name: string, scopes: string[]): Promise<{ item: WebUserProfile['apiKeys'][number]; rawKey: string }>;
  revokeApiKey(handle: string, id: string): Promise<void>;
  redeemInviteCode?(handle: string, rawCode: string, opts?: { skipIfAlreadyPublishable?: boolean }): Promise<RedeemInviteResult>;
  listAdminInvites?(handle: string): Promise<{ ok: true; invites: AdminInviteCodeItem[] } | { ok: false; status: 403; error: 'forbidden' }>;
  createAdminInvite?(handle: string, input: CreateAdminInviteInput): Promise<CreateAdminInviteResult>;
  revokeAdminInvite?(handle: string, id: string): Promise<RevokeAdminInviteResult>;

  // Space, Discover & RSS
  getSpacePageData(targetHandle: string, viewerHandle: string | null): Promise<SpacePageData | null>;
  getDiscoverPageData(viewerHandle: string | null, opts: { lang: string }): Promise<DiscoverPageData>;
  getDiscoverFeedPage(viewerHandle: string | null, opts: DiscoverFeedQueryInput): Promise<DiscoverFeedPageResult>;
  getUserMutes(handle: string): Promise<UserMutesResult>;
  addUserMute(handle: string, input: AddUserMuteInput): Promise<{ ok: true; mute: UserMuteItem } | { ok: false; status: 400 | 404; error: string }>;
  deleteUserMute(handle: string, muteId: string): Promise<{ ok: true; id: string } | { ok: false; status: 404; error: string }>;
  setPersonalizationEnabled(handle: string, enabled: boolean): Promise<{ ok: true; personalizationEnabled: boolean } | { ok: false; status: 404; error: string }>;
  updateUserPreferences(
    handle: string,
    input: { personalizationEnabled?: boolean; nsfwMode?: NsfwDisplayMode; defaultWorkVisibility?: DefaultWorkVisibility },
  ): Promise<{ ok: true; personalizationEnabled: boolean; nsfwMode: NsfwDisplayMode; defaultWorkVisibility: DefaultWorkVisibility } | { ok: false; status: 400 | 404; error: string }>;
  getRssFeedData(handle: string): Promise<RssFeedData | null>;
  getTouchedProtocolData(handle: string): Promise<TouchedProtocolData | null>;
  getCheckinCount(handle: string): Promise<number>;
  toggleFollow(viewerHandle: string, targetHandle: string): Promise<{ ok: true; following: boolean } | { ok: false; status: 400 | 404; error: string }>;

  // Work Edit, Poster, Topics & TierMaker
  getWorkEditPageData(handle: string, workId: string, options?: { media?: boolean }): Promise<WorkEditPageData | null>;
  saveWorkEdit(handle: string, workId: string, input: WorkEditMutationInput): Promise<WorkEditMutationResult>;
  addWorkAlias?(handle: string, workId: string, input: { title: string; locale?: string }): Promise<AddWorkAliasResult>;
  deleteWorkAlias?(handle: string, workId: string, input: { locale: string; title: string }): Promise<DeleteWorkAliasResult>;
  deleteWorkFromLibrary(handle: string, workId: string): Promise<void>;
  getPosterStudioData(handle: string, viewerHandle: string | null): Promise<PosterStudioData | null>;
  getTopicPageData(topicId: string, viewerHandle: string | null, opts?: { expectedHandle?: string }): Promise<TopicPageData | null>;
  getTopicEditPageData(handle: string, topicId: string | undefined, globalTitle: string): Promise<TopicEditPageData | null>;
  saveTopic(handle: string, topicIdParam: string | undefined, input: SaveTopicInput): Promise<SaveTopicResult>;
  deleteTopic(handle: string, topicId: string): Promise<boolean>;
  resetTiers(handle: string, input: { topicId?: string; category?: string; tag?: string }): Promise<{ count: number; topic?: DemoTopic }>;
  saveTierBatch(handle: string, input: { topicId?: string; tiers: unknown }): Promise<TierBatchResult>;
  moveTierItem(handle: string, input: { workId: string; targetTier: string; topicId?: string; targetIndex?: unknown }): Promise<TierMoveResult>;

  // Works, Marks & POV
  resolveWorkKey(key: string): Promise<WorkKeyResolution | null>;
  findWorkBySourceUrl(url: string): Promise<DemoWork | null>;
  searchWorks(query: string, opts?: { limit?: number; hideNsfw?: boolean; category?: string; viewerHandle?: string | null }): Promise<DemoWork[]>;
  getViewerLibraryWorkKeys?(handle: string, workKeys: string[]): Promise<Set<string>>;
  lookupCatalogOverlay?(handle: string, keys: string[]): Promise<Record<string, CatalogOverlayEntry>>;
  createOrResolveWorkAndMark(handle: string, input: CreateWorkFromWebInput): Promise<CreateWorkFromWebResult>;
  linkWorkSource(handle: string, workId: string, input: LinkWorkSourceInput): Promise<LinkWorkSourceResult>;
  unlinkWorkSource(handle: string, workId: string, sourceRefId: string): Promise<UnlinkWorkSourceResult>;
  resolveOrCreateWorkFromUrl(url: string, opts?: { html?: string; allowLiveFetch?: boolean }): Promise<{ work: DemoWork; sourceRef: DemoSourceRef; created: boolean; extraction: ExtractedWorkCandidate }>;
  getWorkPageData(workId: string, viewerHandle: string | null, opts: { lang: string; sort: string }): Promise<WorkPageData | null>;
  toggleReviewLike(viewerHandle: string, stateId: string): Promise<{ ok: true; liked: boolean; likeCount: number } | { ok: false; status: 404; error: string }>;
  markWorkFromWeb(handle: string, workId: string, input: WebMarkWorkInput): Promise<WebMarkWorkResult>;
  performQuickWorkAction(handle: string, workId: string, action: 'done' | 'reconsume' | 'favorite'): Promise<{ ok: true; canPublishPublicly: boolean } | { ok: false; status: 404 }>;
  getPovPageData(rawTag: string): Promise<PovPageData>;

  // Blog, Writer & Studio
  getArticleReaderData(requestedId: string, viewerHandle: string | null): Promise<ArticleReaderData | null>;
  toggleArticleLike(viewerHandle: string, articleId: string): Promise<{ ok: true; articleId: string; liked: boolean; likeCount: number } | { ok: false; status: 404; error: string }>;
  getWriterPageData(handle: string, opts: { editId?: string; workId?: string }): Promise<WriterPageDataResult>;
  getWorksCatalog(): Promise<Record<string, DemoWork>>;
  saveOrPublishArticle(handle: string, input: PublishArticleInput): Promise<PublishArticleResult>;
  deleteArticle(handle: string, articleId: string): Promise<'deleted' | 'not_found' | 'forbidden'>;

  // Notifications
  getNotificationsPage?(handle: string, opts?: { limit?: number; cursor?: string | null }): Promise<NotificationsPageResult>;
  markNotificationsRead?(handle: string, input: { ids?: string[]; all?: boolean }): Promise<{ ok: true; markedRead: number; hasUnread: boolean }>;

  // Network & persistence helpers
  fetchPublic(url: string, options?: import('../persistence-net.js').FetchPublicOptions): Promise<Response>;
  flush(): Promise<void>;
}
