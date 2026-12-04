import type {
  TouchedPublicNodeV1,
  TouchedRating,
  TouchedSystemList,
  TouchedWorkCategory,
} from '@touched/shared/protocol';

export type MediaCategory = TouchedWorkCategory;
export type SystemListKey = TouchedSystemList;
export type TopicVisibility = 'public' | 'unlisted' | 'private';
export type WorkReviewSort = 'taste' | 'latest' | 'top';

export type { TouchedPublicNodeV1, TouchedRating, TouchedSystemList, TouchedWorkCategory };

export interface TouchedClientConfig {
  /** Base URL used for API requests (e.g. https://touched.page or http://127.0.0.1:4411). */
  baseUrl: string;
  /** Optional public origin used when formatting user-facing links (defaults to baseUrl). */
  publicOrigin?: string;
  /** Bearer API key (tp_live_... on touched.page, or OWNER_KEY on touched-node). */
  apiKey?: string;
  /** Optional fetch implementation for calling the configured touched.page / touched-node instance. */
  fetchImpl?: typeof fetch;
  /** Optional fetch implementation for read_public_node (used for testing). */
  publicFetchImpl?: typeof fetch;
  /** Optional DNS lookup override for SSRF testing. */
  dnsLookup?: (hostname: string) => Promise<Array<{ address: string }>>;
  /** Request timeout in milliseconds (default 10000). */
  timeoutMs?: number;
}

export interface SpaceUser {
  id?: string;
  handle: string;
  displayName: string;
  bio?: string;
  about?: string;
  avatarUrl?: string;
  blogUrl?: string;
  blogUrlPublic?: boolean;
  publicBindings?: Array<{ provider: string; username?: string; profileUrl?: string }>;
  canPublishPublicly?: boolean;
  checkinDaysCount?: number;
  tierLabels?: Record<string, string> | null;
  preferredLanguages?: string[];
}

export interface SpaceWorkItem {
  id: string;
  slug?: string;
  stateId?: string;
  workTitle: string;
  titlesI18n?: Record<string, string[]>;
  workUrl?: string;
  coverUrl?: string;
  category: MediaCategory | string;
  mediaType?: string;
  subtype?: string;
  creator?: string;
  releaseYear?: number;
  isNsfw?: boolean;
  systemList: SystemListKey | string;
  rating?: TouchedRating | number | null;
  tierOrder?: number;
  statusText?: string;
  note?: string;
  tags?: string[];
  visibility?: 'public' | 'private';
  updatedAt: string;
}

export interface SpaceTopicItem {
  id?: string;
  workId: string;
  workTitle?: string;
  category?: string;
  sourceRefId?: string;
  contextNote?: string;
  topicScore?: number | null;
  position?: number;
  sortOrder?: number;
}

export interface SpaceTopic {
  id: string;
  slug?: string;
  title: string;
  description?: string;
  visibility?: TopicVisibility;
  tierLabels?: Record<string, string> | null;
  items: SpaceTopicItem[];
  createdAt?: string;
}

export interface SpaceArticle {
  id: string;
  slug?: string;
  title: string;
  summary?: string;
  contentMarkdown?: string;
  body?: string;
  displayMode?: string;
  language?: string;
  visibility?: 'public' | 'private';
  allowComments?: boolean;
  isNsfw?: boolean;
  readingMinutes?: number;
  workId?: string;
  workIds?: string[];
  publishedAt: string;
  updatedAt?: string;
}

export interface SpaceSnapshot {
  version?: number;
  generatedAt?: string;
  user: SpaceUser;
  works: SpaceWorkItem[];
  topics: SpaceTopic[];
  articles: SpaceArticle[];
  reviews?: Array<Record<string, unknown>>;
}

export interface WorkSearchItem {
  id: string;
  slug?: string;
  title?: string;
  primaryTitle: string;
  titlesI18n?: Record<string, string[]>;
  category: string;
  subtype?: string | null;
  releaseYear?: number | null;
  creatorText?: string | null;
  isNsfw?: boolean;
  ratingCount?: number;
  averageRating?: number | null;
  inLibrary?: boolean;
}

export interface WorkReviewItem {
  id: string;
  stateId?: string;
  userHandle?: string;
  userName?: string;
  author?: { handle?: string; displayName?: string };
  rating?: TouchedRating | number | null;
  ratingAtLog?: TouchedRating | number | null;
  statusAtLog?: string;
  partProgressText?: string;
  content?: string;
  text?: string;
  language?: string;
  likesCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkDetailPayload {
  work: {
    id: string;
    slug?: string;
    primaryTitle: string;
    titlesI18n?: Record<string, string[]>;
    category: string;
    subtype?: string | null;
    creatorText?: string | null;
    releaseYear?: number | null;
    isNsfw?: boolean;
    ratingCount?: number;
    ratingSum?: number;
  };
  sourceRefs?: Array<{
    namespace: string;
    externalId: string;
    canonicalUrl?: string;
    label?: string;
  }>;
  averageRating?: number | null;
  impressions: WorkReviewItem[];
  articles?: Array<{
    id: string;
    slug?: string;
    title: string;
    summary?: string;
    publishedAt?: string;
    isNsfw?: boolean;
    author?: { handle?: string; displayName?: string };
  }>;
  tierBreakdown?: Record<string, number>;
}

export interface FeedResponsePayload {
  items: Array<Record<string, unknown>>;
  nextCursor?: string | null;
  hasMore?: boolean;
  feedMode?: string;
  personalized?: boolean;
}

export interface ArticleDetailPayload {
  article: SpaceArticle & {
    author?: { handle?: string; displayName?: string };
  };
}

export interface SaveWorkReviewInput {
  workId: string;
  rating?: TouchedRating | number | null;
  systemList?: SystemListKey;
  statusText?: string;
  summaryNote?: string;
  tags?: string[];
  topicIds?: string[];
  visibility?: 'public' | 'private';
}

export interface ManageTopicInput {
  topicId?: string;
  title?: string;
  description?: string;
  visibility?: TopicVisibility;
  workId?: string;
  topicScore?: number | null;
  contextNote?: string;
  removeWork?: boolean;
}

export interface DraftPostInput {
  title: string;
  contentMarkdown: string;
  summary?: string;
  workIds?: string[];
  displayMode?: 'full_text' | 'summary' | 'title_only';
  allowComments?: boolean;
  isNsfw?: boolean;
  language?: string;
}
