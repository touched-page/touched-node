import type { CustomTierLabels } from '../i18n.js';
import type { DemoTopic, DemoUserState, DemoWork } from './types.js';

export interface TopicPageItemData {
  workId: string;
  work: DemoWork;
  topicScore: number;
  contextNote: string;
  sortOrder: number;
  ownerState: {
    rating?: number;
    systemList?: DemoUserState['systemList'];
    statusText?: string;
    summaryNote: string;
    customCoverUrl?: string;
    sortTitle?: string;
    visibility: 'public' | 'private';
    updatedAt: string;
  } | null;
}

export interface TopicPageData {
  topic: DemoTopic;
  owner: {
    handle: string;
    displayName: string;
    bio: string;
    avatarUrl?: string;
    tierLabels?: CustomTierLabels;
  };
  items: TopicPageItemData[];
  hiddenPrivateCount: number;
  isOwner: boolean;
  viewerFollowingOwner: boolean;
  viewerLibraryWorkIds: string[];
  avatars: Record<string, string>;
}
