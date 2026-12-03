import type { CustomTierLabels } from '../i18n.js';
import type { DemoArticle, DemoUserState, DemoWork } from './types.js';

export interface AuthorWorkStateSummary {
  rating?: number;
  systemList?: DemoUserState['systemList'];
  statusText?: string;
  partContext?: string;
  summaryNote?: string;
  visibility?: 'public' | 'private';
  customTitle?: string;
  customCoverUrl?: string;
  customCategory?: DemoWork['category'];
  customNsfw?: boolean | null;
}

export interface ArticleReaderData {
  article: DemoArticle;
  work: DemoWork | null;
  author: { handle: string; displayName: string; bio: string; avatarUrl?: string } | null;
  authorWorkStates?: Record<string, AuthorWorkStateSummary>;
  workKeyAliases?: Record<string, string>;
  viewerFollowingAuthor?: boolean;
  worksMap: Record<string, DemoWork>;
  tierLabels?: CustomTierLabels;
  avatars: Record<string, string>;
}
