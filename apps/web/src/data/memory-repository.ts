import { isVerifiedImageHostUrl, stripUrlFragment } from '@touched/shared';
import type { FetchPublicOptions } from '../persistence-net.js';
import type { createWebStore } from '../persistence.js';
import { isAllowedBaseProxyUrl } from '../utils/image-cache.js';
import { URL_MAX } from '../utils/limits.js';
import { isWorkNsfw } from '../utils/nsfw.js';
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

export function isAllowedMemoryImageProxyUrl(store: WebStoreInstance, rawUrl: string): boolean {
  const trimmed = stripUrlFragment(rawUrl);
  if (!isAllowedBaseProxyUrl(trimmed)) return false;
  const state = store.state;
  const studies = new Set([state.study, ...Object.values(state.studiesByHandle)].filter(Boolean));
  for (const work of Object.values(state.works)) {
    if (isWorkNsfw(work) && (stripUrlFragment(work.coverUrl || '') === trimmed || stripUrlFragment(work.backdropUrl || '') === trimmed)) {
      return false;
    }
  }
  for (const study of studies) {
    for (const st of study.states) {
      const work = state.works[st.workId];
      if (
        (Boolean(st.customNsfw) || isWorkNsfw(work)) &&
        (stripUrlFragment(st.customCoverUrl || '') === trimmed || stripUrlFragment(st.customBackdropUrl || '') === trimmed)
      ) {
        return false;
      }
    }
  }
  if (isVerifiedImageHostUrl(trimmed)) return true;
  for (const work of Object.values(state.works)) {
    if (!isWorkNsfw(work) && (work.coverUrl?.trim() === trimmed || work.backdropUrl?.trim() === trimmed)) return true;
  }
  for (const study of studies) {
    if (study.avatarUrl?.trim() === trimmed) return true;
    for (const st of study.states) {
      const work = state.works[st.workId];
      if (work && !isWorkNsfw(work) && !st.customNsfw && (st.customCoverUrl?.trim() === trimmed || st.customBackdropUrl?.trim() === trimmed)) {
        return true;
      }
    }
  }
  return false;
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
    async fetchPublic(url: string, options?: FetchPublicOptions) {
      return store.fetchPublic(url, options);
    },
    async flush() {
      // Lightweight in-memory/file adapter writes synchronously on store.save().
    },
  };
}
