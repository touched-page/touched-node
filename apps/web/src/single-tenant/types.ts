export type SystemList = 'ready' | '5' | '4' | '3' | '2' | '1' | 'archive';
export type TopicScore = 1 | 2 | 3 | 4 | 5;
export type Visibility = 'public' | 'private';
export type DisplayMode = 'full_text' | 'summary' | 'title_only';

export interface SpacePublicBinding {
  provider: string;
  username: string;
  profileUrl: string;
}

export interface SpaceUser {
  id?: string;
  handle: string;
  displayName: string;
  bio?: string;
  about?: string;
  aboutMe?: string;
  avatarUrl?: string;
  themeCssUrl?: string | null;
  blogUrl?: string;
  blogUrlPublic?: boolean;
  publicBindings?: SpacePublicBinding[];
  checkinDays?: string[];
  checkinDaysCount?: number;
  checkIn?: string;
  tierLabels?: Record<string, string> | null;
  preferredLanguages?: string[];
  rssSyncMode?: string;
  canPublishPublicly?: boolean;
}

export interface SpaceWorkState {
  id: string;
  stateId?: string;
  workTitle: string;
  workUrl?: string;
  coverUrl?: string;
  customCoverUrl?: string;
  backdropUrl?: string;
  category?: string;
  mediaType?: string;
  subtype?: string;
  creator?: string;
  releaseYear?: number;
  systemList: SystemList;
  rating?: number | null;
  tierOrder?: number;
  statusText?: string;
  note?: string;
  tags?: string[];
  sortTitle?: string;
  visibility?: Visibility;
  allowComments?: boolean;
  updatedAt?: string;
}

export interface SpaceComment {
  id: string;
  authorHandle?: string;
  authorName: string;
  content: string;
  replyTo?: string;
  pid?: string;
  rid?: string;
  like?: number;
  sticky?: boolean;
  status?: 'approved' | 'waiting' | 'spam';
  createdAt: string;
}

export interface SpaceArticle {
  id: string;
  slug?: string;
  title: string;
  body: string;
  summary?: string;
  contentMarkdown?: string;
  originalUrl?: string;
  readingMinutes?: number;
  language?: string;
  publishedAt: string;
  workIds?: string[];
  displayMode?: DisplayMode | 'hosted';
  visibility?: Visibility;
  allowComments?: boolean;
  comments?: SpaceComment[];
}

export interface SpaceTopicItem {
  id?: string;
  workId: string;
  sourceRefId?: string;
  contextNote?: string;
  topicScore?: TopicScore;
  position?: number;
  sortOrder?: number;
}

export interface SpaceTopic {
  id: string;
  slug?: string;
  title: string;
  description?: string;
  tierLabels?: Record<string, string> | null;
  visibility?: Visibility;
  allowComments?: boolean;
  items: SpaceTopicItem[];
}

export interface SpaceFootprint {
  id: string;
  workId?: string;
  stateId?: string;
  text: string;
  content?: string;
  statusAtLog?: string;
  ratingAtLog?: number;
  partProgressText?: string;
  language?: string;
  visibility?: Visibility;
  allowComments?: boolean;
  createdAt: string;
  comments?: SpaceComment[];
}

export interface SpacePayload {
  version?: number;
  generatedAt?: string;
  user: SpaceUser;
  works: SpaceWorkState[];
  articles: SpaceArticle[];
  topics: SpaceTopic[];
  footprints: SpaceFootprint[];
}
