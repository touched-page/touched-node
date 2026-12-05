import { randomUUID } from 'node:crypto';
import { resolvePrivateOAuthAvatarUrl } from '../auth-utils.js';
import { collectAvatars, type WebStoreInstance } from './memory-repository.js';
import { getMemoryDefaultWorkVisibility, getMemoryNsfwMode, getMemoryPersonalizationEnabled } from './memory-repo-mutes-feed.js';
import { codePointLength } from '../utils/limits.js';
import {
  generateInviteCode,
  INVITE_MAX_USES_MAX,
  INVITE_MAX_USES_MIN,
  INVITE_NOTE_MAX,
  isInviteAdminUser,
  normalizeInviteCode,
  resolveInviteCodeStatus,
  type AdminInviteCodeItem,
  type CreateAdminInviteInput,
} from '../utils/invite-codes.js';
import {
  decryptCatalogByokKeys,
  emptyCatalogByokKeys,
  encryptCatalogByokKeys,
  type CatalogByokKeys,
} from '../utils/catalog-byok-crypto.js';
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
  | 'deleteAccount'
  | 'verifyBlogDomain'
  | 'syncRssFeed'
  | 'syncAllRssFeeds'
  | 'generateApiKey'
  | 'revokeApiKey'
  | 'redeemInviteCode'
  | 'listAdminInvites'
  | 'createAdminInvite'
  | 'revokeAdminInvite'
  | 'getNotificationsPage'
  | 'markNotificationsRead'
  | 'getCatalogKeys'
  | 'saveCatalogKeys'
  | 'deleteCatalogKeys'
>;

export function createMemoryAuthMethods(store: WebStoreInstance): AuthMethods {
  const studies = store.state.studiesByHandle;
  const toInviteItem = (row: NonNullable<typeof store.state.inviteCodes>[number]): AdminInviteCodeItem => ({
    id: row.id,
    code: row.code,
    note: row.note,
    maxUses: row.maxUses,
    usedCount: row.usedCount,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    createdAt: row.createdAt,
    status: resolveInviteCodeStatus(row),
  });
  const isAdminHandle = (handle: string) => {
    const profile = store.profileFor(handle);
    return isInviteAdminUser({ handle, role: profile?.role });
  };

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
        hasUnreadNotifications: (store.state.notificationsByHandle?.[study.handle] ?? []).some(n => !n.read),
        checkinDaysCount: store.profileFor(study.handle)?.checkinDays.length ?? 0,
        tierLabels: study.tierLabels,
        nsfwMode: getMemoryNsfwMode(store, study.handle),
        defaultWorkVisibility: getMemoryDefaultWorkVisibility(store, study.handle),
        catalogByokSyncEnabled: Boolean(store.state.catalogKeysByHandle?.[study.handle]?.encryptedPayload),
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
      const isAdmin = isAdminHandle(handle);
      const adminInvites = isAdmin
        ? [...(store.state.inviteCodes ?? [])]
            .filter(item => item.revokedAt == null)
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
            .slice(0, 100)
            .map(toInviteItem)
        : undefined;
      const hydratedProfile = {
        ...profile,
        oauthAccounts: (profile.oauthAccounts ?? []).map(acc => {
          const avatarUrl = resolvePrivateOAuthAvatarUrl(acc);
          return avatarUrl ? { ...acc, avatarUrl } : { ...acc, avatarUrl: undefined };
        }),
      };
      return {
        study,
        profile: hydratedProfile,
        canPublishPublicly: store.canPublish(handle),
        isAdmin,
        adminInvites,
        personalizationEnabled: getMemoryPersonalizationEnabled(store, handle),
        nsfwMode: getMemoryNsfwMode(store, handle),
        defaultWorkVisibility: getMemoryDefaultWorkVisibility(store, handle),
        catalogByokSyncEnabled: Boolean(store.state.catalogKeysByHandle?.[handle]?.encryptedPayload),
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
    async deleteAccount(handle: string, confirmHandle: unknown) {
      return store.deleteAccount(handle, confirmHandle);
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
    async redeemInviteCode(handle: string, rawCode: string, opts?: { skipIfAlreadyPublishable?: boolean }) {
      const code = normalizeInviteCode(rawCode);
      if (!code) return { ok: false as const, status: 400 as const, code: 'invalid_code' as const, error: 'invalid_code' as const };
      const profile = store.profileFor(handle);
      if (!profile) return { ok: false as const, status: 404 as const, code: 'user_not_found' as const, error: 'user_not_found' as const };
      if (profile.invitedUnlock) {
        profile.canPublishPublicly = true;
        return { ok: true as const, alreadyUnlocked: true, canPublishPublicly: true as const };
      }
      if (opts?.skipIfAlreadyPublishable && store.canPublish(handle)) {
        return { ok: true as const, alreadyUnlocked: true, canPublishPublicly: true as const };
      }
      const list = store.state.inviteCodes ?? [];
      const row = list.find(item => item.code === code);
      if (!row) return { ok: false as const, status: 404 as const, code: 'invite_not_found' as const, error: 'invite_not_found' as const };
      if (row.revokedAt) return { ok: false as const, status: 410 as const, code: 'invite_revoked' as const, error: 'invite_revoked' as const };
      if (row.expiresAt && Date.parse(row.expiresAt) <= Date.now()) {
        return { ok: false as const, status: 410 as const, code: 'invite_expired' as const, error: 'invite_expired' as const };
      }
      if (row.usedCount >= row.maxUses) {
        return { ok: false as const, status: 409 as const, code: 'invite_exhausted' as const, error: 'invite_exhausted' as const };
      }
      row.usedCount += 1;
      profile.invitedUnlock = true;
      profile.canPublishPublicly = true;
      store.save();
      return { ok: true as const, alreadyUnlocked: false, canPublishPublicly: true as const };
    },
    async listAdminInvites(handle: string) {
      if (!isAdminHandle(handle)) return { ok: false as const, status: 403 as const, error: 'forbidden' as const };
      const invites = [...(store.state.inviteCodes ?? [])]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 100)
        .map(toInviteItem);
      return { ok: true as const, invites };
    },
    async createAdminInvite(handle: string, input: CreateAdminInviteInput) {
      if (!isAdminHandle(handle)) return { ok: false as const, status: 403 as const, error: 'forbidden' };
      const maxUses = input.maxUses === undefined ? 1 : Number(input.maxUses);
      if (!Number.isInteger(maxUses) || maxUses < INVITE_MAX_USES_MIN || maxUses > INVITE_MAX_USES_MAX) {
        return { ok: false as const, status: 400 as const, error: 'invalid_max_uses' };
      }
      const note = typeof input.note === 'string' ? input.note.trim() : '';
      if (codePointLength(note) > INVITE_NOTE_MAX) {
        return { ok: false as const, status: 400 as const, error: 'note_too_long' };
      }
      let expiresAt: string | null = null;
      if (input.expiresInDays !== undefined && input.expiresInDays !== null) {
        const days = Number(input.expiresInDays);
        if (!Number.isInteger(days) || days < 1 || days > 3650) {
          return { ok: false as const, status: 400 as const, error: 'invalid_expires_in_days' };
        }
        expiresAt = new Date(Date.now() + days * 86400000).toISOString();
      }
      store.state.inviteCodes ??= [];
      const existingCodes = new Set(store.state.inviteCodes.map(item => item.code));
      let code = '';
      for (let i = 0; i < 8; i++) {
        const candidate = generateInviteCode();
        if (!existingCodes.has(candidate)) { code = candidate; break; }
      }
      if (!code) return { ok: false as const, status: 400 as const, error: 'code_generation_failed' };
      const row = {
        id: randomUUID(),
        code,
        createdByHandle: handle,
        note,
        maxUses,
        usedCount: 0,
        expiresAt,
        revokedAt: null,
        createdAt: new Date().toISOString(),
      };
      store.state.inviteCodes.unshift(row);
      store.save();
      return { ok: true as const, invite: toInviteItem(row) };
    },
    async revokeAdminInvite(handle: string, id: string) {
      if (!isAdminHandle(handle)) return { ok: false as const, status: 403 as const, error: 'forbidden' };
      const row = (store.state.inviteCodes ?? []).find(item => item.id === id);
      if (!row) return { ok: false as const, status: 404 as const, error: 'not_found' };
      row.revokedAt ??= new Date().toISOString();
      store.save();
      return { ok: true as const, id: row.id, revokedAt: row.revokedAt };
    },
    async getNotificationsPage(handle: string, opts?: { limit?: number; cursor?: string | null }) {
      const limit = Math.min(50, Math.max(1, Number(opts?.limit) || 20));
      const all = [...(store.state.notificationsByHandle?.[handle] ?? [])].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
      );
      const unreadCount = all.filter(item => !item.read).length;
      const start = opts?.cursor ? Math.max(0, all.findIndex(item => item.id === opts.cursor) + 1) : 0;
      const slice = all.slice(start, start + limit + 1);
      const hasMore = slice.length > limit;
      const items = hasMore ? slice.slice(0, limit) : slice;
      return {
        hasUnread: unreadCount > 0,
        unreadCount,
        items,
        nextCursor: hasMore && items.length > 0 ? items[items.length - 1].id : null,
      };
    },
    async markNotificationsRead(handle: string, input: { ids?: string[]; all?: boolean }) {
      const list = store.state.notificationsByHandle?.[handle] ?? [];
      const now = new Date().toISOString();
      const idSet = input.ids ? new Set(input.ids) : null;
      let markedRead = 0;
      for (const item of list) {
        if (item.read) continue;
        if (input.all || !idSet || idSet.has(item.id)) {
          item.read = true;
          item.readAt = now;
          markedRead += 1;
        }
      }
      store.save();
      return { ok: true as const, markedRead, hasUnread: list.some(item => !item.read) };
    },
    async getCatalogKeys(handle: string) {
      const row = store.state.catalogKeysByHandle?.[handle];
      if (!row?.encryptedPayload) {
        return { enabled: false, keys: emptyCatalogByokKeys() };
      }
      const decrypted = decryptCatalogByokKeys(row.encryptedPayload, { aad: handle });
      if (!decrypted) {
        return { enabled: false, keys: emptyCatalogByokKeys(), decryptFailed: true };
      }
      return { enabled: true, keys: decrypted, updatedAt: row.updatedAt };
    },
    async saveCatalogKeys(handle: string, keys: CatalogByokKeys) {
      const updatedAt = new Date().toISOString();
      const encryptedPayload = encryptCatalogByokKeys(keys, { aad: handle });
      store.state.catalogKeysByHandle ??= {};
      store.state.catalogKeysByHandle[handle] = { encryptedPayload, updatedAt };
      store.save();
      return { ok: true as const, enabled: true as const, updatedAt };
    },
    async deleteCatalogKeys(handle: string) {
      if (store.state.catalogKeysByHandle && Object.hasOwn(store.state.catalogKeysByHandle, handle)) {
        delete store.state.catalogKeysByHandle[handle];
        store.save();
      }
      return { ok: true as const, enabled: false as const };
    },
  };
}
