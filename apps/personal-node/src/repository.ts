import {
  BIO_MAX,
  codePointLength,
  decryptCatalogByokKeys,
  DISPLAY_NAME_MAX_WEIGHT,
  emptyCatalogByokKeys,
  encryptCatalogByokKeys,
  escapeHtml,
  fetchPublic,
  getSystemList,
  httpUrl,
  isArticleNsfw,
  isWorkNsfw,
  normalizeNsfwMode,
  normalizeTopicVisibility,
  sanitizeEditorialStatus,
  shouldHideNsfwOnSpace,
  t,
  URL_MAX,
  weightedTextLength,
  type AddUserMuteInput,
  type CatalogByokKeys,
  type CatalogKeysState,
  type CreateWorkFromWebInput,
  type DiscoverFeedPageResult,
  type DiscoverFeedQueryInput,
  type DiscoverPageData,
  type FetchPublicOptions,
  type LinkWorkSourceInput,
  type NsfwDisplayMode,
  type PublishArticleInput,
  type RegisterStudyInput,
  type RssFeedData,
  type SaveTopicInput,
  type SetOAuthVisibilityInput,
  type SettingsPageData,
  type SpacePageData,
  type TouchedProtocolData,
  type UpdateProfileInput,
  type UserMutesResult,
  type ViewerSummary,
  type WebMarkWorkInput,
  type WebRepository,
  type WorkEditMutationInput,
  type WorkMergeAction,
} from '@touched/web';
import type { PersonalNodeDb } from './db.js';
import { loadFullSnapshot, loadOwnerConfig } from './repo-loader.js';
import { computeActiveDays, type OwnerConfig } from './repo-types.js';
import { createWorksOperations, type ExtensionCaptureInput } from './repo-works.js';
import { createWorkEditOperations } from './repo-work-edit.js';
import { createWorkMergeOperations } from './repo-work-merge.js';
import { createTopicsOperations } from './repo-topics.js';
import { createBlogOperations } from './repo-blog.js';
import { applyCloudPublicIds, buildExtensionSpaceSnapshot, exportBackupV1 } from './repo-backup-export.js';
import { importBackupV1, type BackupV1Payload } from './repo-backup-import.js';

export type CloudDiscoverFeedProvider = (opts: DiscoverFeedQueryInput) => Promise<DiscoverFeedPageResult | null>;

export class PersonalNodeRepository implements WebRepository {
  private readonly worksOps;
  private readonly workEditOps;
  private readonly workMergeOps;
  private readonly topicsOps;
  private readonly blogOps;
  private readonly byokFallbackSecret?: string;
  private cloudFeedProvider: CloudDiscoverFeedProvider | null = null;

  constructor(readonly db: PersonalNodeDb, opts?: { encryptionSecret?: string }) {
    this.worksOps = createWorksOperations(db);
    this.workEditOps = createWorkEditOperations(db);
    this.workMergeOps = createWorkMergeOperations(db);
    this.topicsOps = createTopicsOperations(db);
    this.blogOps = createBlogOperations(db);
    this.byokFallbackSecret = opts?.encryptionSecret?.trim() || undefined;
  }

  setCloudFeedProvider(provider: CloudDiscoverFeedProvider | null): void {
    this.cloudFeedProvider = provider;
  }

  getOwnerConfig(): Promise<OwnerConfig> {
    return loadOwnerConfig(this.db);
  }

  exportBackup(opts?: { useCloudPublicId?: boolean }) {
    return exportBackupV1(this.db, opts);
  }

  importBackup(payload: BackupV1Payload, opts?: { mode?: 'import' | 'sync_pull' | 'merge' }) {
    return importBackupV1(this.db, payload, opts);
  }

  saveCloudPublicIds(mapping: Record<string, string>) {
    return applyCloudPublicIds(this.db, mapping);
  }

  getExtensionSpaceSnapshot() {
    return buildExtensionSpaceSnapshot(this.db);
  }

  captureWork(input: ExtensionCaptureInput) {
    return this.worksOps.captureWorkFromExtension(input);
  }

  async resolveSession() { return null; }
  async createSession() { return ''; }
  async revokeSession() {}
  async hasStudy(handle: string) { return handle === (await loadOwnerConfig(this.db)).handle; }
  async countUsers() { return 1; }
  async findHandleByAuthUserId() { return null; }
  async registerStudy(_input: RegisterStudyInput) { return { handle: (await loadOwnerConfig(this.db)).handle }; }
  async getDemoSwitchHandles() { return []; }

  private async hasSyncedCatalogKeys(): Promise<boolean> {
    const row = await this.db.queryOne<{ id: string }>(
      `SELECT id FROM owner_catalog_keys WHERE id = 'owner' LIMIT 1`,
    );
    return Boolean(row);
  }

  async getViewerSummary(handle: string | null): Promise<ViewerSummary | null> {
    if (!handle) return null;
    const [snap, catalogByokSyncEnabled] = await Promise.all([
      loadFullSnapshot(this.db),
      this.hasSyncedCatalogKeys(),
    ]);
    if (handle !== snap.owner.handle) return null;
    return {
      handle: snap.owner.handle,
      displayName: snap.owner.displayName,
      avatarUrl: snap.owner.avatarUrl || undefined,
      canPublishPublicly: true,
      nsfwMode: snap.owner.nsfwMode,
      defaultWorkVisibility: snap.owner.defaultWorkVisibility,
      catalogByokSyncEnabled,
      checkinDaysCount: computeActiveDays(snap.study.states, snap.articles).length,
      tierLabels: snap.owner.tierLabels,
    };
  }

  async getSettingsPageData(handle: string): Promise<SettingsPageData | null> {
    const [snap, catalogByokSyncEnabled] = await Promise.all([
      loadFullSnapshot(this.db),
      this.hasSyncedCatalogKeys(),
    ]);
    if (handle !== snap.owner.handle) return null;
    const activeDays = computeActiveDays(snap.study.states, snap.articles);
    const avatars: Record<string, string> = snap.owner.avatarUrl ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl } : {};
    const cloudLinked = Boolean(snap.owner.cloudApiKey);
    const cloudText = cloudLinked
      ? `${snap.owner.cloudApiUrl || 'https://touched.page'}${snap.owner.cloudHandle ? ` (@${snap.owner.cloudHandle})` : ''}`
      : '离线独立运行';
    const extraProtocolHtml = `
      <section class="tp-settings-group" data-settings-cloud-bridge>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">云端桥接</h2>
          <a href="/cloud" class="tp-btn-outline">管理云端桥接</a>
        </div>
        <div class="tp-setting-row tp-setting-row-last">
          <div class="tp-setting-label">连接状态</div>
          <div class="tp-setting-control">
            <div class="tp-identity-inline">
              <span class="tp-meta-status${cloudLinked ? ' is-ok' : ''}">${cloudLinked ? '已连接云端' : '未连接'}</span>
              <span class="tp-meta-text">${escapeHtml(cloudText)}</span>
            </div>
          </div>
        </div>
      </section>`;
    return {
      study: { ...snap.study, blogUrl: snap.owner.blogUrl },
      profile: {
        email: '',
        rssUrl: `/@${encodeURIComponent(snap.owner.handle)}/rss.xml`,
        rssSyncMode: 'all',
        checkinDays: activeDays,
        checkinDaysCount: activeDays.length,
        hasHighWeightOAuth: true,
        oauthAccounts: [],
        apiKeys: [],
        rssSyncLogs: [],
      },
      canPublishPublicly: true,
      personalizationEnabled: snap.owner.personalizationEnabled,
      nsfwMode: snap.owner.nsfwMode,
      defaultWorkVisibility: snap.owner.defaultWorkVisibility,
      catalogByokSyncEnabled,
      mutes: { mutedWorks: [], mutedUsers: [] },
      avatars,
      extraProtocolHtml,
    };
  }

  async updateProfileSettings(handle: string, input: UpdateProfileInput) {
    const owner = await loadOwnerConfig(this.db);
    if (handle !== owner.handle) return { ok: false as const, error: t('ownStudyOnly') };
    const nextName = input.displayName !== undefined ? input.displayName.trim() : owner.displayName;
    if (!nextName || (input.displayName !== undefined && weightedTextLength(nextName) > DISPLAY_NAME_MAX_WEIGHT)) {
      return { ok: false as const, error: t('limits.displayNameTooLong') };
    }
    const nextBio = input.bio !== undefined ? input.bio.trim() : owner.bio;
    if (codePointLength(nextBio) > BIO_MAX) return { ok: false as const, error: t('limits.bioTooLong') };
    const rawAvatar = input.avatarUrl !== undefined ? input.avatarUrl.trim() : (owner.avatarUrl || '');
    if (rawAvatar && (rawAvatar.length > URL_MAX || !httpUrl(rawAvatar))) return { ok: false as const, error: t('limits.urlTooLong') };
    const rawBlog = input.blogUrl !== undefined ? input.blogUrl.trim() : owner.blogUrl;
    if (rawBlog && (rawBlog.length > URL_MAX || !httpUrl(rawBlog))) return { ok: false as const, error: t('limits.urlTooLong') };
    const nextBlogPublic = input.blogUrlPublic !== undefined ? Boolean(input.blogUrlPublic) : owner.blogUrlPublic;
    await this.db.query(
      `UPDATE node_config SET display_name = $1, bio = $2, avatar_url = $3, blog_url = $4, blog_url_public = $5, updated_at = $6 WHERE id = 'owner'`,
      [nextName, nextBio, rawAvatar || null, rawBlog, nextBlogPublic, new Date().toISOString()],
    );
    return { ok: true as const };
  }

  async setOAuthAccountVisibility(_h: string, _i: SetOAuthVisibilityInput) { return { ok: false as const, status: 400 as const, error: 'OAuth disabled' }; }
  async unbindOAuthAccount() { return { ok: false as const, status: 400 as const, code: 'invalid_provider' as const, error: 'OAuth disabled' }; }
  async changeHandle() { return { ok: false as const, status: 400 as const, code: 'invalid_handle' as const, error: 'Handle change disabled on Personal Node' }; }
  async verifyBlogDomain() { return { ok: false as const, error: 'Disabled' }; }
  async syncRssFeed() { return { message: 'Disabled', status: 'error' as const }; }
  async syncAllRssFeeds() { return []; }
  async generateApiKey(): Promise<never> { throw new Error('Personal Node uses OWNER_KEY for Bearer authentication'); }
  async revokeApiKey() {}

  async getSpacePageData(targetHandle: string, viewerHandle: string | null): Promise<SpacePageData | null> {
    const snap = await loadFullSnapshot(this.db);
    if (!targetHandle || targetHandle !== snap.owner.handle) return null;
    const isOwner = viewerHandle === snap.owner.handle;
    const hideNsfw = shouldHideNsfwOnSpace(isOwner ? { nsfwMode: snap.owner.nsfwMode } : null, isOwner);
    const showWork = (id: string) => !hideNsfw || !isWorkNsfw(snap.worksMap[id]);
    const privateWorkIds = isOwner ? new Set<string>() : new Set(snap.study.states.filter(st => st.visibility === 'private').map(st => st.workId));
    const filteredStates = snap.study.states.filter(st => (isOwner || st.visibility !== 'private') && showWork(st.workId));
    const archiveStates = filteredStates.filter(st => getSystemList(st) === 'archive');
    const archiveIds = new Set(snap.study.states.filter(st => getSystemList(st) === 'archive').map(st => st.workId));
    const activeStates = filteredStates.filter(st => !archiveIds.has(st.workId));
    const blogArticles = snap.articles.filter(
      a => (isOwner || a.visibility !== 'private') && (!a.workId || !privateWorkIds.has(a.workId)) && (!hideNsfw || !isArticleNsfw(a)),
    );
    const activeFootprints = snap.study.footprints.filter(
      fp => (isOwner || fp.visibility !== 'private') && !archiveIds.has(fp.workId) && showWork(fp.workId),
    );
    const visibleWorks = hideNsfw ? Object.fromEntries(Object.entries(snap.worksMap).filter(([, w]) => !isWorkNsfw(w))) : snap.worksMap;
    const study = {
      ...snap.study,
      states: activeStates,
      footprints: activeFootprints,
      articles: blogArticles.filter(a => !a.workId || !archiveIds.has(a.workId)),
      topics: snap.topics
        .filter(tp => isOwner || normalizeTopicVisibility(tp.visibility) === 'public')
        .map(tp => ({ ...tp, items: tp.items.filter(i => !privateWorkIds.has(i.workId) && !archiveIds.has(i.workId) && showWork(i.workId)) })),
    };
    const activeDays = computeActiveDays(snap.study.states, snap.articles);
    const avatars: Record<string, string> = snap.owner.avatarUrl ? { [snap.owner.handle.toLowerCase()]: snap.owner.avatarUrl } : {};
    return {
      study,
      archiveStates,
      blogArticles,
      works: visibleWorks,
      followingUsers: [],
      followerUsers: [],
      viewerStudy: isOwner ? study : null,
      viewerFollowingHandles: [],
      activeDays: activeDays.length,
      checkinDays: activeDays,
      tierLabels: snap.owner.tierLabels,
      avatars,
    };
  }

  async getDiscoverPageData(): Promise<DiscoverPageData> {
    return {
      impressions: [], articles: [], hasFollowingStream: false, followingCount: 0,
      followingImpressions: [], followingArticles: [], followingPeople: [], viewerStatesByWorkId: {},
      personalizationEnabled: true, viewerRatedCount: 0, wallPosters: [], tier5Featured: [], tier4Featured: [],
      works: {}, avatars: {},
    };
  }

  async getDiscoverFeedPage(viewerHandle: string | null, opts: DiscoverFeedQueryInput): Promise<DiscoverFeedPageResult> {
    const owner = await loadOwnerConfig(this.db);
    if (viewerHandle === owner.handle && this.cloudFeedProvider) {
      const page = await this.cloudFeedProvider(opts);
      if (page) return page;
    }
    return { items: [], works: {}, avatars: {}, viewerStatesByWorkId: {}, nextCursor: null, hasMore: false, feedMode: opts.tab === 'following' ? 'following' : 'recommended_public', personalized: false };
  }

  async getUserMutes(): Promise<UserMutesResult> { return { mutedWorks: [], mutedUsers: [] }; }
  async addUserMute(_h: string, _i: AddUserMuteInput) { return { ok: false as const, status: 400 as const, error: 'Managed on Cloud' }; }
  async deleteUserMute() { return { ok: false as const, status: 404 as const, error: 'Not found' }; }

  async setPersonalizationEnabled(handle: string, enabled: boolean) {
    const owner = await loadOwnerConfig(this.db);
    if (handle !== owner.handle) return { ok: false as const, status: 404 as const, error: 'Not found' };
    await this.db.query(`UPDATE node_config SET personalization_enabled = $1, updated_at = $2 WHERE id = 'owner'`, [Boolean(enabled), new Date().toISOString()]);
    return { ok: true as const, personalizationEnabled: Boolean(enabled) };
  }

  async updateUserPreferences(
    handle: string,
    input: { personalizationEnabled?: boolean; nsfwMode?: NsfwDisplayMode; defaultWorkVisibility?: 'public' | 'private' },
  ) {
    const owner = await loadOwnerConfig(this.db);
    if (handle !== owner.handle) return { ok: false as const, status: 404 as const, error: 'Not found' };
    const nextPers = input.personalizationEnabled !== undefined ? Boolean(input.personalizationEnabled) : owner.personalizationEnabled;
    const nextNsfw = input.nsfwMode ? normalizeNsfwMode(input.nsfwMode) : owner.nsfwMode;
    const nextDefaultVis: 'public' | 'private' =
      input.defaultWorkVisibility === 'private'
        ? 'private'
        : input.defaultWorkVisibility === 'public'
          ? 'public'
          : owner.defaultWorkVisibility;
    await this.db.query(
      `UPDATE node_config SET personalization_enabled = $1, nsfw_mode = $2, default_work_visibility = $3, updated_at = $4 WHERE id = 'owner'`,
      [nextPers, nextNsfw, nextDefaultVis, new Date().toISOString()],
    );
    return { ok: true as const, personalizationEnabled: nextPers, nsfwMode: nextNsfw, defaultWorkVisibility: nextDefaultVis };
  }

  async getRssFeedData(handle: string): Promise<RssFeedData | null> {
    const snap = await loadFullSnapshot(this.db);
    if (handle !== snap.owner.handle) return null;
    const privateWorkIds = new Set(snap.study.states.filter(st => st.visibility === 'private').map(st => st.workId));
    return {
      handle: snap.owner.handle,
      displayName: snap.owner.displayName,
      bio: snap.owner.bio,
      preferredLanguage: snap.owner.preferredLanguage,
      tierLabels: snap.owner.tierLabels,
      articles: snap.articles.filter(a => a.visibility !== 'private' && (!a.workId || !privateWorkIds.has(a.workId))),
      marks: snap.study.states
        .filter(
          st =>
            st.visibility !== 'private' &&
            getSystemList(st) !== 'ready' &&
            getSystemList(st) !== 'archive' &&
            typeof st.rating === 'number' &&
            st.rating >= 1 &&
            st.rating <= 5,
        )
        .map(st => ({
          id: st.id, workId: st.workId, workTitle: snap.worksMap[st.workId]?.primaryTitle || st.workTitle,
          rating: st.rating, statusText: sanitizeEditorialStatus(st.statusText), note: (st.summaryNote || '').trim(),
          createdAt: st.updatedAt, kind: 'state' as const,
        })),
    };
  }

  async getTouchedProtocolData(handle: string): Promise<TouchedProtocolData | null> {
    const snap = await loadFullSnapshot(this.db);
    if (handle !== snap.owner.handle) return null;
    const privateWorkIds = new Set(snap.study.states.filter(st => st.visibility === 'private').map(st => st.workId));
    return {
      handle: snap.owner.handle,
      displayName: snap.owner.displayName,
      bio: snap.owner.bio,
      avatarUrl: snap.owner.avatarUrl,
      blogUrl: snap.owner.blogUrlPublic && snap.owner.blogUrl ? snap.owner.blogUrl : null,
      blogUrlPublic: snap.owner.blogUrlPublic,
      publicBindings: [],
      preferredLanguage: snap.owner.preferredLanguage,
      tierLabels: snap.owner.tierLabels,
      reviews: snap.study.states
        .filter(
          st =>
            st.visibility !== 'private' &&
            getSystemList(st) !== 'ready' &&
            getSystemList(st) !== 'archive' &&
            typeof st.rating === 'number' &&
            st.rating >= 1 &&
            st.rating <= 5,
        )
        .map(st => {
          const w = snap.worksMap[st.workId];
          return {
            id: st.id, rating: st.rating ?? null, statusText: sanitizeEditorialStatus(st.statusText),
            note: (st.summaryNote || '').trim(), updatedAt: st.updatedAt, isNsfw: isWorkNsfw(w),
            work: {
              publicId: w?.id || st.workId, title: w?.primaryTitle || st.workTitle, titlesI18n: w?.titlesI18n ?? {},
              category: w?.category || st.category, subtype: w?.subtype || null, creator: w?.creatorText || null,
              releaseYear: w?.releaseYear || null, coverUrl: st.customCoverUrl || w?.coverUrl || null, isNsfw: isWorkNsfw(w),
              sources: (w?.sourceRefs ?? []).map(r => ({ namespace: r.namespace, externalId: r.externalId, canonicalUrl: r.canonicalUrl, label: r.label || r.namespace })),
            },
          };
        }),
      posts: snap.articles
        .filter(a => a.visibility !== 'private' && (!a.workId || !privateWorkIds.has(a.workId)))
        .map(art => {
          const linkedIds = [...new Set([...(art.workIds ?? []), ...(art.workId ? [art.workId] : [])])].filter(id => Boolean(id) && !privateWorkIds.has(id));
          return {
            id: art.id, slug: art.id, title: art.title, summary: art.summary || '', publishedAt: art.publishedAt, updatedAt: art.publishedAt,
            isNsfw: isArticleNsfw(art), workPublicIds: linkedIds,
            workSources: linkedIds.flatMap(wid => (snap.worksMap[wid]?.sourceRefs ?? []).map(r => ({ workPublicId: wid, namespace: r.namespace, externalId: r.externalId, canonicalUrl: r.canonicalUrl, label: r.label || r.namespace }))),
          };
        }),
    };
  }

  async getCheckinCount(handle: string) {
    const snap = await loadFullSnapshot(this.db);
    return handle === snap.owner.handle ? computeActiveDays(snap.study.states, snap.articles).length : 0;
  }

  async toggleFollow() { return { ok: false as const, status: 400 as const, error: 'Single-owner node' }; }
  async toggleReviewLike() { return { ok: false as const, status: 404 as const, error: 'Single-owner node' }; }
  async toggleArticleLike() { return { ok: false as const, status: 404 as const, error: 'Single-owner node' }; }

  // Delegations
  getWorkEditPageData(h: string, w: string, options?: { media?: boolean }) { return this.workEditOps.getWorkEditPageData(h, w, options); }
  saveWorkEdit(h: string, w: string, i: WorkEditMutationInput) { return this.workEditOps.saveWorkEdit(h, w, i); }
  getWorkMergeContext(h: string, w: string, candidates: string[]) { return this.workMergeOps.getWorkMergeContext(h, w, candidates); }
  mutateWorkMerge(h: string, w: string, action: WorkMergeAction) { return this.workMergeOps.mutateWorkMerge(h, w, action); }
  addWorkAlias(h: string, w: string, i: { title: string; locale?: string }) { return this.workEditOps.addWorkAlias(h, w, i); }
  deleteWorkAlias(h: string, w: string, i: { locale: string; title: string }) { return this.workEditOps.deleteWorkAlias(h, w, i); }
  deleteWorkFromLibrary(h: string, w: string) { return this.workEditOps.deleteWorkFromLibrary(h, w); }
  linkWorkSource(h: string, w: string, i: LinkWorkSourceInput) { return this.workEditOps.linkWorkSource(h, w, i); }
  unlinkWorkSource(h: string, w: string, s: string) { return this.workEditOps.unlinkWorkSource(h, w, s); }
  resolveWorkKey(k: string) { return this.worksOps.resolveWorkKey(k); }
  findWorkBySourceUrl(u: string) { return this.worksOps.findWorkBySourceUrl(u); }
  searchWorks(q: string, o?: { limit?: number; hideNsfw?: boolean; category?: string; viewerHandle?: string | null }) { return this.worksOps.searchWorks(q, o); }
  lookupCatalogOverlay(h: string, keys: string[]) { return this.worksOps.lookupCatalogOverlay(h, keys); }
  createOrResolveWorkAndMark(h: string, i: CreateWorkFromWebInput) { return this.worksOps.createOrResolveWorkAndMark(h, i); }
  resolveOrCreateWorkFromUrl(u: string, o?: { html?: string; allowLiveFetch?: boolean }) { return this.worksOps.resolveOrCreateWorkFromUrl(u, o); }
  getWorkPageData(w: string, v: string | null, o: { lang: string; sort: string }) { return this.worksOps.getWorkPageData(w, v, o); }
  markWorkFromWeb(h: string, w: string, i: WebMarkWorkInput) { return this.worksOps.markWorkFromWeb(h, w, i); }
  performQuickWorkAction(h: string, w: string, a: 'done' | 'reconsume' | 'favorite') { return this.worksOps.performQuickWorkAction(h, w, a); }
  getPovPageData(tag: string) { return this.worksOps.getPovPageData(tag); }
  getPosterStudioData(h: string, v: string | null) { return this.topicsOps.getPosterStudioData(h, v); }
  getTopicPageData(tId: string, v: string | null, o?: { expectedHandle?: string }) { return this.topicsOps.getTopicPageData(tId, v, o); }
  getTopicEditPageData(h: string, tId: string | undefined, g: string) { return this.topicsOps.getTopicEditPageData(h, tId, g); }
  saveTopic(h: string, tId: string | undefined, i: SaveTopicInput) { return this.topicsOps.saveTopic(h, tId, i); }
  deleteTopic(h: string, tId: string) { return this.topicsOps.deleteTopic(h, tId); }
  resetTiers(h: string, i: { topicId?: string; category?: string; tag?: string }) { return this.topicsOps.resetTiers(h, i); }
  saveTierBatch(h: string, i: { topicId?: string; tiers: unknown }) { return this.topicsOps.saveTierBatch(h, i); }
  moveTierItem(h: string, i: { workId: string; targetTier: string; topicId?: string; targetIndex?: unknown }) { return this.topicsOps.moveTierItem(h, i); }
  getArticleReaderData(id: string, v: string | null) { return this.blogOps.getArticleReaderData(id, v); }
  getWriterPageData(h: string, o: { editId?: string; workId?: string }) { return this.blogOps.getWriterPageData(h, o); }
  getWorksCatalog() { return this.blogOps.getWorksCatalog(); }
  saveOrPublishArticle(h: string, i: PublishArticleInput) { return this.blogOps.saveOrPublishArticle(h, i); }
  deleteArticle(h: string, id: string) { return this.blogOps.deleteArticle(h, id); }
  async getCatalogKeys(handle: string): Promise<CatalogKeysState> {
    const owner = await loadOwnerConfig(this.db);
    if (handle !== owner.handle) return { enabled: false, keys: emptyCatalogByokKeys() };
    const row = await this.db.queryOne<{ encrypted_payload: string; updated_at: string }>(
      `SELECT encrypted_payload, updated_at FROM owner_catalog_keys WHERE id = 'owner' LIMIT 1`,
    );
    if (!row?.encrypted_payload) return { enabled: false, keys: emptyCatalogByokKeys() };
    const decrypted = decryptCatalogByokKeys(row.encrypted_payload, {
      aad: 'owner',
      fallbackSecret: this.byokFallbackSecret,
    });
    if (!decrypted) return { enabled: false, keys: emptyCatalogByokKeys(), decryptFailed: true };
    return { enabled: true, keys: decrypted, updatedAt: row.updated_at };
  }

  async saveCatalogKeys(handle: string, keys: CatalogByokKeys): Promise<{ ok: true; enabled: true; updatedAt: string }> {
    const owner = await loadOwnerConfig(this.db);
    if (handle !== owner.handle) throw new Error(t('ownStudyOnly'));
    const updatedAt = new Date().toISOString();
    const encrypted = encryptCatalogByokKeys(keys, {
      aad: 'owner',
      fallbackSecret: this.byokFallbackSecret,
    });
    await this.db.query(
      `INSERT INTO owner_catalog_keys (id, encrypted_payload, updated_at)
       VALUES ('owner', $1, $2)
       ON CONFLICT (id) DO UPDATE SET encrypted_payload = EXCLUDED.encrypted_payload, updated_at = EXCLUDED.updated_at`,
      [encrypted, updatedAt],
    );
    return { ok: true, enabled: true, updatedAt };
  }

  async deleteCatalogKeys(handle: string): Promise<{ ok: true; enabled: false }> {
    const owner = await loadOwnerConfig(this.db);
    if (handle === owner.handle) {
      await this.db.query(`DELETE FROM owner_catalog_keys WHERE id = 'owner'`);
    }
    return { ok: true, enabled: false };
  }

  fetchPublic(url: string, options?: FetchPublicOptions) { return fetchPublic(url, options); }
  async flush() {}
}
