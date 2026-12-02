import { collectAvatars, type WebStoreInstance } from './memory-repository.js';
import { getMemoryDefaultWorkVisibility, getMemoryNsfwMode, getMemoryPersonalizationEnabled } from './memory-repo-mutes-feed.js';
import type {
  RegisterStudyInput,
  SetOAuthVisibilityInput,
  SettingsPageData,
  UnbindOAuthInput,
  UpdateProfileInput,
  ViewerSummary,
  WebRepository,
} from './repository.js';

type AuthMethods = Pick<
  WebRepository,
  | 'resolveSession'
  | 'createSession'
  | 'revokeSession'
  | 'hasStudy'
  | 'countUsers'
  | 'findHandleByAuthUserId'
  | 'registerStudy'
  | 'getViewerSummary'
  | 'getDemoSwitchHandles'
  | 'getSettingsPageData'
  | 'updateProfileSettings'
  | 'setOAuthAccountVisibility'
  | 'unbindOAuthAccount'
  | 'changeHandle'
  | 'verifyBlogDomain'
  | 'syncRssFeed'
  | 'syncAllRssFeeds'
  | 'generateApiKey'
  | 'revokeApiKey'
>;

export function createMemoryAuthMethods(store: WebStoreInstance): AuthMethods {
  const studies = store.state.studiesByHandle;

  return {
    async resolveSession(token: string) {
      return store.resolveSession(token) ?? null;
    },
    async createSession(handle: string, demo = false) {
      return store.createSession(handle, demo);
    },
    async revokeSession(token: string) {
      store.revokeSession(token);
    },
    async hasStudy(handle: string) {
      return Boolean(handle && Object.hasOwn(studies, handle));
    },
    async countUsers() {
      return Object.keys(studies).length;
    },
    async findHandleByAuthUserId(authUserId: string) {
      return (
        Object.keys(store.state.profilesByHandle).find(
          key => store.profileFor(key)?.authUserId === authUserId || store.profileFor(key)?.userId === authUserId,
        ) ?? null
      );
    },
    async registerStudy(input: RegisterStudyInput) {
      const created = store.registerStudy(input);
      return { handle: created.handle };
    },
    async getViewerSummary(handle: string | null): Promise<ViewerSummary | null> {
      if (!handle || !Object.hasOwn(studies, handle)) return null;
      const study = studies[handle];
      return {
        handle: study.handle,
        displayName: study.displayName,
        avatarUrl: study.avatarUrl,
        canPublishPublicly: store.canPublish(study.handle),
        checkinDaysCount: store.profileFor(study.handle)?.checkinDays.length ?? 0,
        tierLabels: study.tierLabels,
        nsfwMode: getMemoryNsfwMode(store, study.handle),
        defaultWorkVisibility: getMemoryDefaultWorkVisibility(store, study.handle),
      };
    },
    async getDemoSwitchHandles() {
      return ['lin', 'haruka', 'seoyeon', 'newbie'].filter(h => Object.hasOwn(studies, h));
    },
    async getSettingsPageData(handle: string): Promise<SettingsPageData | null> {
      if (!handle || !Object.hasOwn(studies, handle)) return null;
      const study = store.studyFor(handle);
      const profile = store.profileFor(handle);
      if (!profile) return null;
      const rawMutes = store.state.mutesByHandle?.[handle] ?? [];
      return {
        study,
        profile,
        canPublishPublicly: store.canPublish(handle),
        personalizationEnabled: getMemoryPersonalizationEnabled(store, handle),
        nsfwMode: getMemoryNsfwMode(store, handle),
        defaultWorkVisibility: getMemoryDefaultWorkVisibility(store, handle),
        mutes: {
          mutedWorks: rawMutes.filter(m => m.targetType === 'work'),
          mutedUsers: rawMutes.filter(m => m.targetType === 'user'),
        },
        avatars: collectAvatars(studies),
      };
    },
    async updateProfileSettings(handle: string, input: UpdateProfileInput) {
      return store.updateProfileSettings(handle, input);
    },
    async setOAuthAccountVisibility(handle: string, input: SetOAuthVisibilityInput) {
      return store.setOAuthAccountVisibility(handle, input);
    },
    async unbindOAuthAccount(handle: string, input: UnbindOAuthInput) {
      return store.unbindOAuthAccount(handle, input);
    },
    async changeHandle(handle: string, newHandle: unknown) {
      return store.changeHandle(handle, newHandle);
    },
    async verifyBlogDomain(handle: string, trustedOrigin?: string) {
      return store.verifyBlogDomain(handle, trustedOrigin);
    },
    async syncRssFeed(handle: string, rssUrl?: string, rssSyncMode?: 'all' | 'cards_only') {
      const log = await store.syncRssFeed(handle, rssUrl, rssSyncMode);
      return { message: log.message, status: log.status };
    },
    async syncAllRssFeeds() {
      const results: Array<{ handle: string; status: 'ok' | 'error'; message: string }> = [];
      for (const [handle, profile] of Object.entries(store.state.profilesByHandle)) {
        if (!profile.rssUrl?.trim()) continue;
        const log = await store.syncRssFeed(handle, profile.rssUrl.trim());
        results.push({ handle, status: log.status, message: log.message });
      }
      return results;
    },
    async generateApiKey(handle: string, name: string, scopes: string[]) {
      return store.generateApiKey(name, scopes, handle);
    },
    async revokeApiKey(handle: string, id: string) {
      store.revokeApiKey(id, handle);
    },
  };
}
