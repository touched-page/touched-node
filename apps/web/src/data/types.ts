import type { ConsumptionStatus, WorkCategory } from '@touched/widgets';
export type {
  NotificationActor,
  NotificationArticleSummary,
  NotificationEventType,
  NotificationItem,
  NotificationsPageResult,
} from './notification-types.js';

export interface DemoComment {
  id: string;
  authorHandle?: string;
  isGuest?: boolean;
  isDeletedAuthor?: boolean;
  replyTo?: string;
  pid?: string;
  rid?: string;
  like?: number;
  sticky?: boolean;
  status?: 'approved' | 'waiting' | 'spam';
  ua?: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface DiscoverViewerWorkState {
  systemList?: DemoUserState['systemList'];
  rating?: number;
}

export type DiscoverFeedTab = 'recommended' | 'following';
export type DiscoverFeedKind = 'all' | 'reviews' | 'posts';

export interface DiscoverFeedReason {
  code: 'shared_works' | 'taste_peer_tier5' | 'because_liked_work';
  sharedCount?: number;
  sharedTier5Count?: number;
  tier?: number;
  workTitle?: string;
}

export interface DiscoverBatchRatingItem {
  stateId: string;
  workId: string;
  workTitle: string;
  category: WorkCategory;
  coverUrl?: string;
  isNsfw?: boolean;
  rating: number;
  statusText?: string;
  updatedAt: string;
  sourceKeys?: string[];
  viewerState?: DiscoverViewerWorkState;
}

export interface DiscoverBatchRatingsEntry {
  id: string;
  kind: 'batch_ratings';
  userHandle: string;
  userName: string;
  avatarUrl?: string;
  dateKey: string;
  dayKey: string;
  timestamp: string;
  items: DiscoverBatchRatingItem[];
}

export type DiscoverFeedEntry =
  | {
      id: string;
      kind: 'review';
      timestamp: string;
      dayKey: string;
      review: DemoFootprint;
      sourceKeys?: string[];
      reason?: DiscoverFeedReason;
    }
  | {
      id: string;
      kind: 'post';
      timestamp: string;
      dayKey: string;
      article: DemoArticle;
      sourceKeys?: string[];
      reason?: DiscoverFeedReason;
    }
  | DiscoverBatchRatingsEntry;

export interface DiscoverFeedPageResult {
  /** Configured public base for linked Cloud feed destinations, never supplied by feed entries. */
  cloudContentBase?: string;
  /** Local work destinations and collection state, keyed by borrowed Cloud work ID. */
  localWorkByCloudId?: Record<string, { workId: string; inLibrary: boolean }>;
  items: DiscoverFeedEntry[];
  works: Record<string, DemoWork>;
  avatars: Record<string, string>;
  viewerStatesByWorkId: Record<string, DiscoverViewerWorkState>;
  nextCursor: string | null;
  hasMore: boolean;
  feedMode: 'recommended_personalized' | 'recommended_public' | 'following';
  personalized: boolean;
}

export interface UserMuteItem {
  id: string;
  targetType: 'work' | 'user';
  targetWorkId?: string;
  workPublicId?: string;
  targetUserId?: string;
  targetHandle?: string;
  sourceKeys: string[];
  label: string;
  createdAt: string;
}

export interface UserMutesResult {
  mutedWorks: UserMuteItem[];
  mutedUsers: UserMuteItem[];
}

export interface ViewerMuteClientSummary {
  workIds: string[];
  handles: string[];
  sourceKeys: string[];
}

export interface DiscoverFollowingPerson {
  handle: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  nodeUrl?: string;
  latestKind?: 'review' | 'article';
  latestWorkId?: string;
  latestWorkTitle?: string;
  latestRating?: number;
  latestArticleId?: string;
  latestArticleTitle?: string;
  latestActivityAt?: string;
}

export interface DemoSourceRef {
  id: string;
  workId: string;
  namespace: 'steam' | 'douban' | 'bangumi' | 'vndb' | 'erogamescape' | 'bilibili' | 'imdb' | 'web';
  label: string;
  externalId: string;
  canonicalUrl: string;
  extractedTitle: string;
  extractedLocalizedTitles?: Record<string, string[]>;
  extractedCoverUrl?: string;
  extractedCategory?: WorkCategory;
  extractedSubtype?: string;
  extractedCreator?: string;
  extractedReleaseYear?: number;
  extractedBackdropUrl?: string;
  isNsfw?: boolean;
  partContext?: string;
  relationType?: 'EQUIVALENT' | 'EDITION' | 'PART_OF';
  isPendingConsensus?: boolean;
  pendingProposalId?: string;
  pendingYesCount?: number;
  pendingQuorum?: number;
  createdByUserId?: string | null;
}

export interface DemoFootprint {
  id: string;
  workId: string;
  workTitle: string;
  category: WorkCategory;
  userHandle: string;
  userName: string;
  sourceRef: DemoSourceRef;
  statusAtLog: ConsumptionStatus;
  ratingAtLog?: number;
  content: string;
  partProgressText?: string;
  language: 'zh' | 'ja' | 'ko' | 'en';
  visibility: 'public' | 'private';
  allowComments: boolean;
  createdAt: string;
  comments: DemoComment[];
  likeCount?: number;
  viewerLiked?: boolean;
}

export interface DemoArticle {
  id: string;
  workId: string;
  workIds?: string[];
  workTitle: string;
  userHandle: string;
  userName: string;
  blogSiteUrl?: string;
  originalUrl?: string;
  title: string;
  summary: string;
  contentMarkdown?: string;
  readingMinutes?: number;
  visibility?: 'public' | 'private';
  displayMode: 'title_only' | 'summary' | 'full_text' | 'hosted';
  language: 'zh' | 'ja' | 'ko' | 'en';
  linkSource: 'manual' | 'work_card_embed' | 'url_detected';
  allowComments: boolean;
  publishedAt: string;
  comments: DemoComment[];
  likeCount?: number;
  likedByViewer?: boolean;
  isNsfw?: boolean;
}

export interface DemoTopicItem {
  id?: string;
  sourceRefId?: string;
  sortOrder?: number;
  workId: string;
  workTitle: string;
  category: WorkCategory;
  globalRating: number;
  topicScore: number;
  contextNote: string;
}

export type TopicVisibility = 'public' | 'unlisted' | 'private';

export function normalizeTopicVisibility(raw?: unknown): TopicVisibility {
  return raw === 'unlisted' || raw === 'private' ? raw : 'public';
}

export function parseTopicVisibilityStrict(raw: unknown): TopicVisibility | null {
  return raw === 'public' || raw === 'unlisted' || raw === 'private' ? raw : null;
}

export interface DemoTopic {
  id: string;
  title: string;
  description: string;
  items: DemoTopicItem[];
  tierLabels?: Partial<Record<'5' | '4' | '3' | '2' | '1', string>>;
  visibility?: TopicVisibility;
  isSystem?: boolean;
}

export interface DemoUserState {
  hasMergeConflict?: boolean;
  systemList?: 'ready' | '5' | '4' | '3' | '2' | '1' | 'archive';
  statusText?: string;
  tags?: string[];
  tierOrder?: number;
  allowComments?: boolean;
  visibility?: 'public' | 'private';
  language?: 'zh' | 'ja' | 'ko' | 'en';
  comments?: DemoComment[];
  sortTitle?: string;
  customTitle?: string;
  customCategory?: WorkCategory;
  customSubtype?: string | null;
  customCreator?: string | null;
  customReleaseYear?: number | null;
  customNsfw?: boolean | null;
  customCoverUrl?: string;
  customBackdropUrl?: string;
  id: string;
  workId: string;
  workTitle: string;
  category: WorkCategory;
  subtype?: string;
  status: ConsumptionStatus;
  rating?: number;
  summaryNote: string;
  partContext?: string;
  workUrl: string;
  discussUrl: string;
  reconsumeCount: number;
  updatedAt: string;
}

export interface DemoWork {
  id: string;
  primaryTitle: string;
  personalTitle?: string;
  titlesI18n: Record<string, string[]>;
  category: WorkCategory;
  subtype: string;
  releaseYear: number;
  creatorText: string;
  creatorsI18n?: Record<string, string>;
  coverUrl?: string;
  backdropUrl?: string;
  isNsfw?: boolean;
  globalIsNsfw?: boolean;
  ratingAverage: string;
  ratingCount: number;
  sourceRefs: DemoSourceRef[];
  topicTags: string[];
  relatedWorks?: Array<{ workId: string; relationLabel: string }>;
  impressions: DemoFootprint[];
  articles: DemoArticle[];
}

export function getSystemList(st: DemoUserState): NonNullable<DemoUserState['systemList']> {
  return st.systemList ?? (st.rating ? String(st.rating) as NonNullable<DemoUserState['systemList']> : 'ready');
}

export function isQualifyingReviewState(
  st: Pick<DemoUserState, 'systemList' | 'rating' | 'summaryNote'>,
): boolean {
  const sys = getSystemList(st as DemoUserState);
  if (sys === 'ready' || sys === 'archive') return false;
  return typeof st.rating === 'number' && st.rating >= 1 && st.rating <= 5;
}

export interface CommunityWorkTag {
  tag: string;
  count: number;
}

export interface WorkEditCommunityCandidates {
  title: string[];
  category: WorkCategory[];
  subtype: string[];
  releaseYear: number[];
  searchAliases: string[];
}

export interface PublicBinding {
  provider: string;
  username: string;
  profileUrl: string;
}

export interface DemoUserStudy {
  avatarUrl?: string;
  handle: string;
  displayName: string;
  bio: string;
  aboutMe?: string;
  themeCssUrl?: string;
  blogUrl: string;
  blogUrlPublic?: boolean;
  nodeUrl?: string;
  nodeUrlPublic?: boolean;
  publicBindings?: PublicBinding[];
  feedUrl: string;
  domainVerified: boolean;
  snapshotGeneratedAt: string;
  preferredLanguages: string[];
  followingHandles: string[];
  states: DemoUserState[];
  footprints: DemoFootprint[];
  topics: DemoTopic[];
  articles: DemoArticle[];
  tierLabels?: Partial<Record<'5' | '4' | '3' | '2' | '1', string>>;
}
