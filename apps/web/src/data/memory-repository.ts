import type { createWebStore } from '../persistence.js';
import { URL_MAX } from '../utils/limits.js';
import { normalizeTopicVisibility, type DemoUserStudy } from './types.js';
import { createMemoryAuthMethods } from './memory-repo-auth.js';
import { createMemoryBlogMethods } from './memory-repo-blog.js';
import { createMemoryMarkMethods } from './memory-repo-marks.js';
import { createMemoryProtocolMethods } from './memory-repo-protocol.js';
import { createMemorySpaceMethods } from './memory-repo-space.js';
import { createMemoryTopicTierMethods } from './memory-repo-topics.js';
import { createMemoryWorkEditMethods } from './memory-repo-work-edit.js';
import { createMemoryWorkMergeMethods, memoryMergedAliases } from './memory-repo-work-merge.js';
import { createMemoryWorkSourcesMethods } from './memory-repo-sources.js';
import { createMemoryWorksMethods } from './memory-repo-works.js';
import { createMemoryMutesFeedMethods } from './memory-repo-mutes-feed.js';
import type { WebRepository } from './repository.js';

export type WebStoreInstance = ReturnType<typeof createWebStore>;

export interface MemoryRepoOptions {
  allowLiveFetch?: boolean;
}

export function collectAvatars(studies: Record<string, DemoUserStudy>): Record<string, string> {
  const avatars: Record<string, string> = {};
  for (const [handle, study] of Object.entries(studies)) {
    const url = study?.avatarUrl?.trim();
    if (url) avatars[handle.toLowerCase()] = url;
  }
  return avatars;
}

export function visibleStudyFor(study: DemoUserStudy, viewerHandle: string | null): DemoUserStudy {
  const safeBlogUrl = study.blogUrlPublic ? study.blogUrl : '';
  const safeNodeUrl = study.nodeUrlPublic ? (study.nodeUrl || '') : '';
  if (viewerHandle === study.handle) {
    return { ...study, blogUrl: safeBlogUrl, blogUrlPublic: Boolean(study.blogUrlPublic), nodeUrl: safeNodeUrl, nodeUrlPublic: Boolean(study.nodeUrlPublic) };
  }
  return {
    ...study,
    blogUrl: safeBlogUrl,
    blogUrlPublic: Boolean(study.blogUrlPublic),
    nodeUrl: safeNodeUrl,
    nodeUrlPublic: Boolean(study.nodeUrlPublic),
    states: study.states.filter(st => st.visibility !== 'private'),
    footprints: study.footprints.filter(fp => fp.visibility !== 'private'),
    articles: study.articles.filter(art => art.visibility !== 'private'),
    topics: study.topics.filter(tp => normalizeTopicVisibility(tp.visibility) === 'public'),
  };
}

export function httpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim().length > URL_MAX) return;
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch (error) {
    console.warn('[touched.page] Fallback:', error);
  }
}

export function createMemoryWebRepository(
  store: WebStoreInstance,
  options: MemoryRepoOptions = {},
): WebRepository {
  const allowLiveFetch = options.allowLiveFetch !== false;
  const mergedAliases = memoryMergedAliases(store);
  return {
    ...createMemoryAuthMethods(store),
    ...createMemorySpaceMethods(store),
    ...createMemoryMutesFeedMethods(store),
    ...createMemoryProtocolMethods(store),
    ...createMemoryWorkEditMethods(store),
    // The JSON-backed adapter cannot persist revisions or redirects safely.
    ...(store.fileBacked ? {} : createMemoryWorkMergeMethods(store)),
    ...createMemoryWorkSourcesMethods(store, mergedAliases),
    ...createMemoryTopicTierMethods(store),
    ...createMemoryWorksMethods(store, allowLiveFetch, mergedAliases),
    ...createMemoryMarkMethods(store),
    ...createMemoryBlogMethods(store, mergedAliases),
    async fetchPublic(url: string) {
      return store.fetchPublic(url);
    },
    async flush() {
      // Lightweight in-memory/file adapter writes synchronously on store.save().
    },
  };
}
