import { registerWebStudy, type Registration } from './persistence-identity.js';
import { changeMemoryHandle, deleteMemoryAccount, unbindMemoryOAuthAccount, type UnbindOAuthInput } from './persistence-account.js';
import { rssActions, normalizeDateIso, calcReadingMinutes, networkErrorText } from './persistence-rss.js';
import { initialWebState } from './persistence-defaults.js';
import { mkdirSync, renameSync, writeFileSync, unlinkSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { parseHTML } from 'linkedom';
import { t } from './i18n.js';
import { generateShortId } from './short-id.js';
import { stripArticlePlainText } from './utils/article-text.js';
import { normalizeExternalNodeUrl } from './utils/node-url.js';
import { collectTitleEntriesFromSource, mergeTitlesI18n } from './utils/work-titles.js';
import {
  API_KEY_NAME_MAX,
  API_KEYS_MAX_ACTIVE,
  BIO_MAX,
  codePointLength,
  DISPLAY_NAME_MAX_WEIGHT,
  POST_MARKDOWN_MAX,
  POST_SUMMARY_MAX,
  POST_TITLE_MAX,
  URL_MAX,
  weightedTextLength,
} from './utils/limits.js';
import type { WorkCategory } from '@touched/widgets';
import { fetchPublic, fetchWorkHtml, resolveArticleLinkedWorks, unquoteCorruptedText } from './persistence-net.js';
export { fetchWorkHtml, synthesizeHtmlForUrl, resolveArticleLinkedWorks, unquoteCorruptedText } from './persistence-net.js';
import { validateAndNormalizeEmail, evaluatePublicPublishEligibility } from './auth-utils.js';
import { type ExtractedWorkCandidate } from './site-rules/index.js';
import { DEMO_STUDY_LIN, DEMO_WORKS, type DemoWork, type DemoArticle, type DemoFootprint, type DemoUserState, type DemoSourceRef, type DemoUserStudy, type NotificationItem } from './data.js';
export interface LinkedOAuthAccount {
  id?: string;
  provider: string;
  providerAccountId: string;
  isPublic?: boolean;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  trustLevel?: number;
  active?: boolean;
  silenced?: boolean;
  highWeight?: boolean;
  providerCreatedAt?: string;
  connectedAt?: string;
}
export interface OAuthProviderAvailability {
  linuxdo: boolean;
  github: boolean;
  google: boolean;
}
export interface WebUserProfile {
  userId?: string; checkinDaysCount?: number; canPublishPublicly?: boolean; invitedUnlock?: boolean;
  role?: 'user' | 'admin';
  rssSyncMode?: 'all' | 'cards_only';
  email: string; rssUrl: string; checkinDays: string[]; hasHighWeightOAuth: boolean; authUserId?: string;
  hasPasswordCredential?: boolean;
  handleChangedAt?: string | null;
  oauthAccounts?: LinkedOAuthAccount[];
  apiKeys: WebPersistentState['apiKeys']; rssSyncLogs: WebPersistentState['rssSyncLogs'];
}
export interface WebPersistentState {
  study: typeof DEMO_STUDY_LIN;
  studiesByHandle: Record<string, DemoUserStudy>;
  profilesByHandle: Record<string, WebUserProfile>;
  sessionsByToken: Record<string, { handle: string; expiresAt: number; demo: boolean }>;
  works: typeof DEMO_WORKS;
  discoverImpressions: DemoFootprint[];
  userEmail: string;
  rssUrl: string;
  checkinDays: string[];
  apiKeys: Array<{ id: string; name: string; keyPrefix: string; keyHash?: string; scopes: string[]; createdAt: string; lastUsedAt?: string }>;
  rssSyncLogs: Array<{ id: string; syncedAt: string; feedUrl: string; articlesSynced: number; cardsSynced: number; status: 'ok' | 'error'; message: string }>;
  reviewLikes?: Record<string, string[]>;
  articleLikes?: Record<string, string[]>;
  personalizationByHandle?: Record<string, boolean>;
  nsfwModeByHandle?: Record<string, 'hide' | 'blur' | 'show'>;
  defaultWorkVisibilityByHandle?: Record<string, 'public' | 'private'>;
  catalogKeysByHandle?: Record<string, { encryptedPayload: string; updatedAt: string }>;
  inviteCodes?: Array<{
    id: string;
    code: string;
    createdByHandle?: string;
    note: string;
    maxUses: number;
    usedCount: number;
    expiresAt: string | null;
    revokedAt: string | null;
    createdAt: string;
  }>;
  mutesByHandle?: Record<string, Array<{
    id: string;
    targetType: 'work' | 'user';
    targetWorkId?: string;
    workPublicId?: string;
    targetUserId?: string;
    targetHandle?: string;
    sourceKeys: string[];
    label: string;
    createdAt: string;
  }>>;
  notificationsByHandle?: Record<string, NotificationItem[]>;
}
const todayIso = () => new Date().toISOString().slice(0, 10);
export function createWebStore(persistFilePath?: string, options?: { seedDemo?: boolean; enableDemoAuth?: boolean }) {
  if (persistFilePath === ':memory:') persistFilePath = undefined;
  const { state, seedStudy } = initialWebState(persistFilePath, options);
  function cleanRssLogs() {
    let changed = false;
    if (state.works['invisible-cities']?.coverUrl?.includes('s1074291')) { state.works['invisible-cities'].coverUrl = DEMO_WORKS['invisible-cities'].coverUrl; state.works['invisible-cities'].backdropUrl = DEMO_WORKS['invisible-cities'].backdropUrl; changed = true; }
    const workCovers = new Set([...Object.values(DEMO_WORKS), ...Object.values(state.works)].map(work => work.coverUrl).filter(Boolean));
    for (const study of Object.values(state.studiesByHandle)) if (study.avatarUrl && (workCovers.has(study.avatarUrl) || /^data:image\/svg\+xml/i.test(study.avatarUrl))) { delete study.avatarUrl; changed = true; }
    for (const profile of Object.values(state.profilesByHandle)) for (const log of profile.rssSyncLogs) {
      if (networkErrorText.test(log.message || '')) { log.message = '订阅源暂不可达'; changed = true; }
    }
    for (const article of [...Object.values(state.studiesByHandle).flatMap(s => s.articles), ...Object.values(state.works).flatMap(w => w.articles)]) {
      const normalized = normalizeDateIso(article.publishedAt);
      if (normalized !== article.publishedAt) { article.publishedAt = normalized; changed = true; }
      if (article.originalUrl && article.linkSource === 'work_card_embed' && !article.readingMinutes) {
        article.readingMinutes = calcReadingMinutes(article.contentMarkdown || article.summary);
        changed = true;
      }
      for (const comment of article.comments ?? []) {
        if (/^@@+/.test(comment.content)) { comment.content = comment.content.replace(/^@@+/, '@'); changed = true; }
        if (comment.replyTo && /^@+/.test(comment.replyTo)) { comment.replyTo = comment.replyTo.replace(/^@+/, ''); changed = true; }
      }
    }
    return changed;
  }
  function save() {
    const lin = state.profilesByHandle.lin;
    Object.assign(state, { study: state.studiesByHandle.lin, userEmail: lin?.email ?? '', rssUrl: lin?.rssUrl ?? '', checkinDays: lin?.checkinDays ?? [], apiKeys: lin?.apiKeys ?? [], rssSyncLogs: lin?.rssSyncLogs ?? [] });
    if (!persistFilePath) return;
    mkdirSync(dirname(persistFilePath), { recursive: true });
    const temporary = `${persistFilePath}.${randomUUID()}.tmp`;
    try { writeFileSync(temporary, JSON.stringify(state, null, 2), { mode: 0o600 }); renameSync(temporary, persistFilePath); }
    finally { try { unlinkSync(temporary); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.warn('[touched.page] Temporary file cleanup failed:', error); } }
  }
  function studyFor(handle: string) {
    const study = state.studiesByHandle[handle];
    if (!study) throw new Error('个人空间不存在');
    return study;
  }
  const profileFor = (handle: string) => state.profilesByHandle[handle];
  const canPublish = (handle: string) => !!profileFor(handle)?.canPublishPublicly || !!profileFor(handle)?.invitedUnlock || evaluatePublicPublishEligibility({ checkinDaysCount: Math.max(profileFor(handle)?.checkinDays.length ?? 0, profileFor(handle)?.checkinDaysCount ?? 0), hasHighWeightOAuth: profileFor(handle)?.hasHighWeightOAuth, verifiedBlogDomain: studyFor(handle).domainVerified, invitedUnlock: profileFor(handle)?.invitedUnlock });
  function footprint(handle: string, workId: string, st: DemoUserState, content: string): DemoFootprint {
    const work = state.works[workId];
    return { id: randomUUID(), workId, workTitle: work.primaryTitle, category: work.category, userHandle: handle,
      userName: studyFor(handle).displayName, sourceRef: work.sourceRefs[0] || { id: `sr-${workId}`, workId, namespace: 'web', label: '作品页', externalId: workId, canonicalUrl: `https://touched.page/works/${workId}`, extractedTitle: work.primaryTitle }, statusAtLog: st.status, ratingAtLog: st.rating,
      content, partProgressText: st.statusText || st.partContext || '', language: 'zh', visibility: canPublish(handle) ? 'public' : 'private', allowComments: true, createdAt: todayIso(), comments: [] };
  }
  function resolveOrCreateWork(extracted: ExtractedWorkCandidate, fallbackMeta?: { title?: string; category?: WorkCategory; coverUrl?: string }) {
    let work = Object.values(state.works).find(w => w.sourceRefs.some(s => s.namespace === extracted.namespace && s.externalId === extracted.externalId));
    const normalizeTitle = (title: string) => title.normalize('NFKC').replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/[\p{P}\p{S}\s]/gu, '').toLowerCase();
    if (!work) {
      const title = normalizeTitle(fallbackMeta?.title || extracted.extractedTitle);
      work = Object.values(state.works).find(w => title && w.category === (fallbackMeta?.category || extracted.extractedCategory)
        && [w.primaryTitle, ...Object.values(w.titlesI18n || {}).flat()].some(candidate => candidate && normalizeTitle(candidate) === title)
        && (!((extracted.releaseYear ?? 0) > 0 && w.releaseYear > 0) || Math.abs(extracted.releaseYear! - w.releaseYear) <= 1));
    }
    const created = !work;
    const titleEntries = collectTitleEntriesFromSource({
      title: extracted.extractedTitle,
      originalTitle: extracted.originalTitle,
      localizedTitles: extracted.localizedTitles,
      namespace: extracted.namespace,
      externalId: extracted.externalId,
    });
    if (fallbackMeta?.title && fallbackMeta.title.trim() && fallbackMeta.title.trim() !== extracted.extractedTitle) {
      titleEntries.unshift({ title: fallbackMeta.title.trim(), namespace: extracted.namespace });
    }
    if (!work) {
      const id = `${extracted.namespace}-${extracted.externalId}`.replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
      const source: DemoSourceRef = { id: `sr-${id}`, workId: id, namespace: extracted.namespace as DemoSourceRef['namespace'], label: extracted.namespace, externalId: extracted.externalId, canonicalUrl: extracted.canonicalUrl, extractedTitle: extracted.extractedTitle };
      work = state.works[id] = { id, primaryTitle: fallbackMeta?.title || extracted.extractedTitle, titlesI18n: mergeTitlesI18n({}, titleEntries), category: fallbackMeta?.category || extracted.extractedCategory,
        subtype: extracted.extractedSubtype ?? '', releaseYear: extracted.releaseYear ?? 0, creatorText: extracted.creatorText ?? '', coverUrl: extracted.extractedCoverUrl,
        ratingAverage: '', ratingCount: 0, sourceRefs: [source], topicTags: [], impressions: [], articles: [] };
    } else {
      if (!work.sourceRefs.some(s => s.namespace === extracted.namespace && s.externalId === extracted.externalId)) {
        work.sourceRefs.push({ id: `sr-${extracted.namespace}-${extracted.externalId}`, workId: work.id,
          namespace: extracted.namespace as DemoSourceRef['namespace'], label: extracted.namespace, externalId: extracted.externalId,
          canonicalUrl: extracted.canonicalUrl, extractedTitle: extracted.extractedTitle });
      }
      if (titleEntries.length > 0) {
        work.titlesI18n = mergeTitlesI18n(work.titlesI18n, titleEntries);
      }
    }
    const protectedCover = (url: string) => /^https?:\/\/[^/]*\.(?:doubanio\.com|pximg\.net|hdslb\.com)\//i.test(url);
    if (extracted.extractedCoverUrl && (!work.coverUrl || protectedCover(work.coverUrl) || !protectedCover(extracted.extractedCoverUrl))) {
      work.coverUrl = extracted.extractedCoverUrl;
    }
    work.coverUrl ||= fallbackMeta?.coverUrl;
    return { work, sourceRef: work.sourceRefs.find(s => s.namespace === extracted.namespace && s.externalId === extracted.externalId)!, created };
  }
  function defaultWorkVisibilityFor(handle: string): 'public' | 'private' {
    const map = state.defaultWorkVisibilityByHandle;
    return map && Object.hasOwn(map, handle) && map[handle] === 'private' ? 'private' : 'public';
  }
  function addOrUpdateWorkFromExtraction(handle: string, extracted: ExtractedWorkCandidate, form: { status: DemoUserState['status']; rating?: number; note: string; partContext: string }) {
    const study = studyFor(handle), { work } = resolveOrCreateWork(extracted);
    let st = study.states.find(s => s.workId === work!.id);
    const existed = Boolean(st);
    const nextVis = existed
      ? (st!.visibility === 'private' || !canPublish(handle) ? 'private' : 'public')
      : (defaultWorkVisibilityFor(handle) === 'private' || !canPublish(handle) ? 'private' : 'public');
    if (!st) { st = { id: randomUUID(), workId: work.id, workTitle: work.primaryTitle, category: work.category, status: form.status, summaryNote: '', workUrl: extracted.canonicalUrl, discussUrl: `/works/${work.id}`, reconsumeCount: 0, updatedAt: todayIso() }; study.states.push(st); }
    Object.assign(st, { systemList: form.rating ? String(form.rating) as DemoUserState['systemList'] : 'ready', status: form.status, rating: form.rating, summaryNote: form.note, statusText: form.partContext, partContext: form.partContext, updatedAt: todayIso(), visibility: nextVis });
    const log = footprint(handle, work.id, st, form.note);
    save();
    return { work, state: st, footprint: log };
  }
  function performQuickWorkAction(handle: string, workId: string, action: 'done' | 'reconsume' | 'favorite') {
    const study = studyFor(handle), work = state.works[workId];
    if (!work) throw new Error('作品不存在');
    let st = study.states.find(s => s.workId === workId);
    const existed = Boolean(st);
    const nextVis = existed
      ? (st!.visibility === 'private' || !canPublish(handle) ? 'private' : 'public')
      : (defaultWorkVisibilityFor(handle) === 'private' || !canPublish(handle) ? 'private' : 'public');
    if (!st) { st = { id: randomUUID(), workId, workTitle: work.primaryTitle, category: work.category, status: '', summaryNote: '', workUrl: work.sourceRefs[0]?.canonicalUrl || `https://touched.page/works/${workId}`, discussUrl: `/works/${workId}`, reconsumeCount: 0, updatedAt: todayIso() }; study.states.push(st); }
    st.updatedAt = todayIso();
    st.visibility = nextVis;
    if (action === 'favorite') { st.rating = 5; st.systemList = '5'; }
    if (action === 'reconsume') {
      st.reconsumeCount = (st.reconsumeCount || 0) + 1;
    }
    save(); return st;
  }
  function performDailyCheckin(handle: string, today = todayIso()) {
    studyFor(handle);
    const days = profileFor(handle).checkinDays, alreadyCheckedIn = days.includes(today);
    if (!alreadyCheckedIn) days.push(today);
    save(); return { alreadyCheckedIn, totalDays: days.length, canPublishPublicly: canPublish(handle) };
  }
  function updateProfileSettings(handle: string, input: { displayName?: string; avatarUrl?: string; bio?: string; blogUrl?: string; blogUrlPublic?: boolean; nodeUrl?: string; nodeUrlPublic?: boolean; rssUrl?: string; rssSyncMode?: 'all' | 'cards_only'; email?: string; themeCssUrl?: string }) {
    const study = studyFor(handle), avatarUrl = input.avatarUrl?.trim();
    if (input.displayName !== undefined && weightedTextLength(input.displayName.trim()) > DISPLAY_NAME_MAX_WEIGHT) {
      return { ok: false as const, error: t('limits.displayNameTooLong') };
    }
    if (input.bio !== undefined && codePointLength(input.bio.trim()) > BIO_MAX) {
      return { ok: false as const, error: t('limits.bioTooLong') };
    }
    for (const rawUrl of [input.avatarUrl, input.blogUrl, input.nodeUrl, input.rssUrl, input.themeCssUrl]) {
      if (rawUrl && rawUrl.trim().length > URL_MAX) {
        return { ok: false as const, error: t('limits.urlTooLong') };
      }
    }
    let normalizedNodeUrl: string | undefined;
    if (input.nodeUrl !== undefined) {
      const trimmedNode = input.nodeUrl.trim();
      if (!trimmedNode) {
        normalizedNodeUrl = '';
      } else {
        const parsedNode = normalizeExternalNodeUrl(trimmedNode);
        if (!parsedNode) return { ok: false as const, error: t('settings.nodeUrlInvalid') };
        normalizedNodeUrl = parsedNode;
      }
    }
    if (avatarUrl && !avatarUrl.startsWith('/api/proxy/image?')) {
      try { if (!['http:', 'https:'].includes(new URL(avatarUrl).protocol)) throw new Error('Invalid avatar protocol'); }
      catch (error) { void error; return { ok: false as const, error: '头像地址须使用 HTTP 或 HTTPS' }; }
    }
    const themeCssUrl = input.themeCssUrl?.trim();
    if (themeCssUrl && !/^\/themes\/[a-z0-9-]+\.css$/i.test(themeCssUrl)) {
      try {
        if (!/^https:\/\/\S+$/i.test(themeCssUrl) || new URL(themeCssUrl).protocol !== 'https:') throw new Error('Invalid theme URL');
      } catch (error) { void error; return { ok: false as const, error: '主题外链须使用 HTTPS 或官方预设路径' }; }
    }
    let email: string | undefined;
    if (input.email !== undefined) {
      const trimmedEmail = input.email.trim();
      const currentEmail = (profileFor(handle)?.email ?? '').trim();
      if (trimmedEmail !== currentEmail && trimmedEmail !== '') {
        try { email = validateAndNormalizeEmail(trimmedEmail).normalizedEmail; }
        catch (error) { return { ok: false as const, error: error instanceof Error ? error.message : '邮箱无效' }; }
      }
    }
    if (input.blogUrl !== undefined && input.blogUrl !== study.blogUrl) study.domainVerified = false;
    for (const field of ['displayName', 'bio', 'blogUrl'] as const) if (input[field] !== undefined) study[field] = input[field];
    if (input.blogUrlPublic !== undefined) study.blogUrlPublic = Boolean(input.blogUrlPublic);
    if (normalizedNodeUrl !== undefined) study.nodeUrl = normalizedNodeUrl;
    if (input.nodeUrlPublic !== undefined) study.nodeUrlPublic = Boolean(input.nodeUrlPublic);
    if (input.rssUrl !== undefined) { profileFor(handle).rssUrl = input.rssUrl; study.feedUrl = input.rssUrl; }
    if (input.rssSyncMode !== undefined) profileFor(handle).rssSyncMode = input.rssSyncMode === 'cards_only' ? 'cards_only' : 'all';
    if (email !== undefined) profileFor(handle).email = email;
    if (themeCssUrl !== undefined) study.themeCssUrl = themeCssUrl;
    if (avatarUrl !== undefined) study.avatarUrl = avatarUrl || undefined;
    save(); return { ok: true as const };
  }
  function setOAuthAccountVisibility(handle: string, input: { provider: string; providerAccountId?: string; isPublic: boolean }) {
    const profile = profileFor(handle);
    if (!profile) return { ok: false as const, status: 404 as const, error: '个人空间不存在' };
    if (input.provider !== 'linuxdo' && input.provider !== 'github') {
      return { ok: false as const, status: 400 as const, error: '不支持公开展示此绑定类型' };
    }
    const accounts = profile.oauthAccounts ?? [];
    const matched = accounts.filter(
      acc => acc.provider === input.provider && (!input.providerAccountId || acc.providerAccountId === input.providerAccountId),
    );
    if (matched.length === 0) return { ok: false as const, status: 404 as const, error: '未找到已关联的外部账号' };
    const nextPublic = Boolean(input.isPublic);
    for (const acc of matched) acc.isPublic = nextPublic;
    save();
    return { ok: true as const, isPublic: nextPublic };
  }
  async function verifyBlogDomain(handle: string, trustedOrigin?: string) {
    const study = studyFor(handle);
    const blogUrl = study.blogUrl?.trim() || '';
    let parsed: URL;
    try {
      parsed = new URL(blogUrl);
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error('Invalid blog URL');
    } catch (error) { return { ok: false as const, error: '请先填写有效的个人博客地址' }; }
    try {
      const response = await fetchPublic(blogUrl);
      if (!response.ok) throw new Error('博客首页暂不可访问');
      const { document } = parseHTML(await response.text());
      const metaVerified = Array.from(document.querySelectorAll('meta[name="touched-page-verification"]'))
        .some(meta => [handle, '@' + handle].includes(meta.getAttribute('content')?.trim() || ''));
      const linkVerified = Array.from(document.querySelectorAll('a[href], link[rel~="me"][href]')).some(link => {
        try {
          const target = new URL(link.getAttribute('href') || '', parsed);
          const trustedHost = target.hostname === 'touched.page' || target.hostname.endsWith('.touched.page')
            || (trustedOrigin && target.origin === new URL(trustedOrigin).origin);
          return ['http:', 'https:'].includes(target.protocol) && trustedHost
            && target.pathname.replace(/\/+$/, '').toLowerCase() === '/@' + handle.toLowerCase();
        } catch (error) { return false; }
      });
      if (study.blogUrl?.trim() !== blogUrl) return { ok: false as const, error: '博客地址已更改，请重新验证' };
      study.domainVerified = metaVerified || linkVerified;
      save();
      return study.domainVerified ? { ok: true as const, message: t('domainVerified') }
        : { ok: false as const, error: '未检测到域名所有权标记' };
    } catch (error) {
      console.warn('[touched.page] Blog verification failed:', error);
      return { ok: false as const, error: '博客首页暂不可访问' };
    }
  }
  function generateApiKey(name: string, scopes: string[], handle = 'lin') {
    const trimmedName = name.trim();
    if (codePointLength(trimmedName) > API_KEY_NAME_MAX) throw new Error(t('limits.apiKeyNameTooLong'));
    const profile = profileFor(handle);
    if (profile.apiKeys.length >= API_KEYS_MAX_ACTIVE) throw new Error(t('limits.apiKeyLimitReached'));
    const rawKey = `tp_live_${randomBytes(16).toString('hex')}`;
    const item = { id: randomUUID(), name: trimmedName || 'API Key', keyPrefix: `${rawKey.slice(0, 12)}...${rawKey.slice(-4)}`, keyHash: tokenHash(rawKey), scopes: [...scopes], createdAt: todayIso() };
    profile.apiKeys.push(item); save(); return { item, rawKey };
  }
  function revokeApiKey(id: string, handle = 'lin') { profileFor(handle).apiKeys = profileFor(handle).apiKeys.filter(key => key.id !== id); save(); }
  function resolveApiKey(rawToken: string): { handle: string; scopes: string[] } | undefined {
    if (!/^tp_live_/.test(rawToken)) return undefined;
    const hash = tokenHash(rawToken);
    for (const [handle, profile] of Object.entries(state.profilesByHandle)) {
      const key = profile.apiKeys.find(item => item.keyHash === hash);
      if (key) { key.lastUsedAt = todayIso(); save(); return { handle, scopes: [...key.scopes] }; }
    }
    return undefined;
  }
  function publishArticle(handle: string, input: { title?: string; summary?: string; contentMarkdown: string; workId: string; workIds?: string[]; allowComments: boolean; originalUrl?: string; visibility?: 'public' | 'private'; displayMode?: DemoArticle['displayMode'] }): DemoArticle {
    const study = studyFor(handle);
    const explicitWorkIds = [input.workId, ...(input.workIds ?? [])].map(id => id.trim()).filter(Boolean);
    for (const id of explicitWorkIds) if (!state.works[id]) throw new Error('关联作品不存在');
    const cleanTitle = (input.title ?? '').trim();
    if (!cleanTitle) throw new Error(t('notes.titleRequired'));
    if (!input.contentMarkdown.trim()) throw new Error(t('notes.contentRequired'));
    if (codePointLength(cleanTitle) > POST_TITLE_MAX) throw new Error(t('limits.postTitleTooLong'));
    if (input.summary && codePointLength(input.summary.trim()) > POST_SUMMARY_MAX) throw new Error(t('limits.postSummaryTooLong'));
    if (codePointLength(input.contentMarkdown) > POST_MARKDOWN_MAX) throw new Error(t('limits.postMarkdownTooLong'));
    if (input.originalUrl && input.originalUrl.trim().length > URL_MAX) throw new Error(t('limits.urlTooLong'));
    if (input.originalUrl && !/^https?:\/\//i.test(input.originalUrl)) throw new Error('原文链接须使用 HTTP 或 HTTPS');
    const existingIds = new Set([
      ...Object.values(state.studiesByHandle).flatMap(s => s.articles.map(a => a.id)),
      ...Object.values(state.works).flatMap(w => w.articles.map(a => a.id)),
    ]);
    let shortId = '';
    for (let i = 0; i < 8; i++) {
      const candidate = generateShortId();
      if (!existingIds.has(candidate)) { shortId = candidate; break; }
    }
    if (!shortId) throw new Error('Failed to generate unique short ID after retries');
    const linkedWorks = resolveArticleLinkedWorks(state.works, input.contentMarkdown, input.workId, input.workIds ?? []);
    const work = linkedWorks[0];
    const plainText = stripArticlePlainText(input.contentMarkdown);
    const displayMode: DemoArticle['displayMode'] = !cleanTitle && input.displayMode === 'title_only' ? 'full_text' : (input.displayMode || 'hosted');
    const article: DemoArticle = { id: shortId, workId: work?.id || '', workIds: linkedWorks.map(w => w.id), workTitle: work?.primaryTitle || '生活随笔',
      userHandle: handle, userName: study.displayName, blogSiteUrl: study.blogUrlPublic ? study.blogUrl : undefined, originalUrl: input.originalUrl || '', title: cleanTitle,
      summary: input.summary?.trim() || plainText.replace(/\s+/g, ' ').slice(0, 160), contentMarkdown: input.contentMarkdown,
      readingMinutes: Math.max(1, Math.ceil(plainText.length / 350)), displayMode, language: 'zh', linkSource: 'work_card_embed',
      allowComments: input.allowComments, visibility: input.visibility === 'private' || !canPublish(handle) ? 'private' : 'public', publishedAt: todayIso(), comments: [] };
    study.articles.unshift(article);
    for (const linkedWork of linkedWorks) if (!linkedWork.articles.some(a => a.id === article.id)) linkedWork.articles.unshift(article);
    save(); return article;
  }
  const registerStudy = (input: Registration) => registerWebStudy(state, input, seedStudy, save);
  const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
  function createSession(handle: string, demo = false) {
    const token = randomBytes(32).toString('hex');
    for (const [key, session] of Object.entries(state.sessionsByToken)) if (session.expiresAt <= Date.now()) delete state.sessionsByToken[key];
    state.sessionsByToken[tokenHash(token)] = { handle, expiresAt: Date.now() + 7 * 86400000, demo };
    save(); return token;
  }
  function resolveSession(token: string) {
    const session = state.sessionsByToken[tokenHash(token)];
    const demoAllowed = options?.enableDemoAuth ?? (process.env.ENABLE_DEMO_AUTH === 'true');
    if (!session || session.expiresAt <= Date.now() || (session.demo && !demoAllowed)) return undefined;
    return session.handle;
  }
  function revokeSession(token: string) { delete state.sessionsByToken[tokenHash(token)]; save(); }
  const unbindOAuthAccount = (handle: string, input: UnbindOAuthInput) => unbindMemoryOAuthAccount(state, handle, input, save);
  const changeHandle = (handle: string, newHandle: unknown) => changeMemoryHandle(state, handle, newHandle, save);
  const deleteAccount = (handle: string, confirmHandle: unknown) => deleteMemoryAccount(state, handle, confirmHandle, save);
  const { syncRssFeed, syncAllRssFeeds } = rssActions({ studyFor, profileFor, save, canPublish, resolveOrCreateWork, fetchPublic: (url: string): Promise<Response> => api.fetchPublic(url) }, () => state.profilesByHandle);
  const api = { state, fileBacked: Boolean(persistFilePath), save, fetchPublic, resolveOrCreateWork, studyFor, profileFor, canPublish, registerStudy, createSession, resolveSession, revokeSession, addOrUpdateWorkFromExtraction, performQuickWorkAction, performDailyCheckin, updateProfileSettings, setOAuthAccountVisibility, unbindOAuthAccount, changeHandle, deleteAccount, verifyBlogDomain, generateApiKey, resolveApiKey, revokeApiKey, publishArticle, syncRssFeed, syncAllRssFeeds };
  if (cleanRssLogs()) save();
  return api;
}
