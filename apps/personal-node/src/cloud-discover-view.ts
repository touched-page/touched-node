import {
  isWorkNsfw,
  renderDiscoverPage,
  renderPageLayout,
  sanitizeFollowedDirectNodes,
  t,
  withDisplayContext,
  type DemoUserState,
  type DemoWork,
  type DiscoverFeedPageResult,
  type LayoutUser,
  type ThemePreference,
} from '@touched/web';
import { normalizeCloudApiUrl, type CloudDiscoverResponse } from './cloud-client.js';
import {
  escapeHtml,
  getCloudCopy,
  resolveSafeCloudMediaUrl,
  type SupportedLocale,
} from './cloud-html.js';
import type { NodeCloudState } from './cloud-store.js';
import { CLOUD_BRIDGE_CSS } from './cloud-styles.js';
import type { PersonalNodeDb } from './db.js';

export function sanitizeCloudDiscoverFeed(
  raw: CloudDiscoverResponse,
  cloudBaseUrl: string,
): DiscoverFeedPageResult {
  const checkedBase = normalizeCloudApiUrl(cloudBaseUrl);
  const works: Record<string, DemoWork> = {};
  for (const [id, w] of Object.entries(raw.works ?? {})) {
    const nsfw = isWorkNsfw(w);
    works[id] = {
      ...w,
      isNsfw: nsfw,
      coverUrl: resolveSafeCloudMediaUrl(w.coverUrl, cloudBaseUrl, nsfw) ?? undefined,
      backdropUrl: resolveSafeCloudMediaUrl(w.backdropUrl, cloudBaseUrl, nsfw) ?? undefined,
    };
  }
  const avatars: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw.avatars ?? {})) {
    const safe = resolveSafeCloudMediaUrl(v, cloudBaseUrl, false);
    if (safe) avatars[k] = safe;
  }
  return {
    cloudContentBase: checkedBase.ok ? checkedBase.value : undefined,
    items: raw.items ?? [],
    works,
    avatars,
    viewerStatesByWorkId: raw.viewerStatesByWorkId ?? {},
    nextCursor: raw.nextCursor,
    hasMore: raw.hasMore,
    feedMode: raw.feedMode,
    personalized: raw.personalized,
  };
}

export function buildWallPostersFromCloudFeeds(
  recommended: DiscoverFeedPageResult,
  following: DiscoverFeedPageResult,
  mergedWorks: Record<string, DemoWork>,
  hideNsfw: boolean,
): DemoUserState[] {
  const seen = new Set<string>();
  const posters: DemoUserState[] = [];
  for (const item of [...recommended.items, ...following.items]) {
    if (item.kind === 'review') {
      const wid = item.review.workId;
      if (seen.has(wid)) continue;
      const w = mergedWorks[wid];
      if (!w || (hideNsfw && isWorkNsfw(w))) continue;
      seen.add(wid);
      posters.push({
        id: item.review.id,
        workId: wid,
        workTitle: w.primaryTitle,
        category: w.category,
        subtype: w.subtype || undefined,
        status: item.review.statusAtLog || '',
        rating: item.review.ratingAtLog,
        summaryNote: item.review.content || '',
        workUrl: `/works/${wid}`,
        discussUrl: `/works/${wid}`,
        reconsumeCount: 0,
        updatedAt: item.timestamp,
      });
    } else if (item.kind === 'batch_ratings') {
      for (const b of item.items) {
        if (seen.has(b.workId)) continue;
        const w = mergedWorks[b.workId];
        if (!w || (hideNsfw && isWorkNsfw(w))) continue;
        seen.add(b.workId);
        posters.push({
          id: b.stateId,
          workId: b.workId,
          workTitle: w.primaryTitle,
          category: w.category,
          status: b.statusText || '',
          rating: b.rating,
          summaryNote: '',
          workUrl: `/works/${b.workId}`,
          discussUrl: `/works/${b.workId}`,
          reconsumeCount: 0,
          updatedAt: b.updatedAt,
        });
      }
    }
    if (posters.length >= 6) break;
  }
  return posters;
}

export async function attachLocalDiscoverWorks(db: PersonalNodeDb, ...pages: DiscoverFeedPageResult[]): Promise<void> {
  const ids = [...new Set(pages.flatMap(page => Object.keys(page.works)))];
  if (!ids.length) return;
  const rows = await db.queryAll<{ cloud_id: string; public_id: string; in_library: boolean }>(
    `SELECT DISTINCT ON (cloud.id) cloud.id AS cloud_id, w.public_id,
            COALESCE(s.system_list <> 'archive', FALSE) AS in_library
       FROM unnest($1::text[]) AS cloud(id)
       JOIN works w ON w.cloud_public_id = cloud.id OR (w.cloud_public_id IS NULL AND w.public_id = cloud.id)
       LEFT JOIN work_states s ON s.work_id = w.id
      ORDER BY cloud.id, (w.cloud_public_id = cloud.id) DESC NULLS LAST, w.public_id`,
    [ids],
  );
  const targets: NonNullable<DiscoverFeedPageResult['localWorkByCloudId']> = Object.create(null);
  for (const row of rows) targets[row.cloud_id] = { workId: row.public_id, inLibrary: row.in_library };
  for (const page of pages) page.localWorkByCloudId = targets;
}

export function renderLinkedCloudDiscoverPage(opts: {
  locale: SupportedLocale;
  themeMode: ThemePreference;
  siteOrigin: string;
  state: NodeCloudState;
  hasOwnerKey: boolean;
  activeTab: 'latest' | 'following';
  activeLang: string;
  recommended: DiscoverFeedPageResult;
  following: DiscoverFeedPageResult;
}): string {
  const mergedWorks: Record<string, DemoWork> = { ...opts.following.works, ...opts.recommended.works };
  const mergedAvatars: Record<string, string> = { ...opts.following.avatars, ...opts.recommended.avatars };
  if (opts.state.avatarUrl) mergedAvatars[opts.state.handle.toLowerCase()] = opts.state.avatarUrl;
  const mergedViewerStates = { ...opts.following.viewerStatesByWorkId, ...opts.recommended.viewerStatesByWorkId };
  const wallPosters = buildWallPostersFromCloudFeeds(
    opts.recommended,
    opts.following,
    mergedWorks,
    opts.state.nsfwMode === 'hide',
  );
  const viewer: LayoutUser = {
    handle: opts.state.handle,
    displayName: opts.state.displayName,
    avatarUrl: opts.state.avatarUrl,
    canPublishPublicly: true,
    nsfwMode: opts.state.nsfwMode,
  };
  return renderDiscoverPage({
    display: {
      locale: opts.locale,
      viewer,
      tierLabels: opts.state.tierLabels,
      avatars: mergedAvatars,
      nsfwMode: opts.state.nsfwMode,
    },
    siteOrigin: opts.siteOrigin,
    activeLang: opts.activeLang,
    activeTab: opts.activeTab,
    impressions: [],
    articles: [],
    hasFollowingStream: true,
    followingCount: opts.following.items.length,
    followingImpressions: [],
    followingArticles: [],
    followedDirectNodes: opts.state.followedNodes,
    viewerStatesByWorkId: mergedViewerStates,
    recommendedFeed: opts.recommended,
    followingFeed: opts.following,
    personalizationEnabled: opts.state.personalizationEnabled,
    wallPosters,
    tier5Featured: wallPosters.filter(p => p.rating === 5),
    tier4Featured: wallPosters.filter(p => p.rating === 4),
    works: mergedWorks,
  });
}

export function renderUnlinkedDiscoverPage(opts: {
  locale: SupportedLocale;
  themeMode: ThemePreference;
  state: NodeCloudState;
  isOwner: boolean;
  hasOwnerKey: boolean;
  cloudError?: string;
}): string {
  const copy = getCloudCopy(opts.locale);
  const currentUser: LayoutUser | null = opts.isOwner
    ? {
        handle: opts.state.handle,
        displayName: opts.state.displayName,
        avatarUrl: opts.state.avatarUrl,
        canPublishPublicly: true,
        nsfwMode: opts.state.nsfwMode,
      }
    : null;

  return withDisplayContext({ locale: opts.locale, tierLabels: opts.state.tierLabels, avatars: {}, nsfwMode: opts.state.nsfwMode }, () => {
    const ctaHref = opts.isOwner ? '/cloud' : '/unlock?returnTo=%2Fdiscover';
    const ctaLabel = opts.isOwner ? copy.connectCloudCta : copy.unlockOwnerCta;
    const desc = opts.cloudError
      ? `${copy.cloudFeedErrorTitle}：${opts.cloudError}`
      : opts.isOwner
        ? copy.offlineGuideOwnerDesc
        : copy.offlineGuideVisitorDesc;

    const peerNodes = sanitizeFollowedDirectNodes(opts.state.followedNodes);
    const peerNodesScriptHtml =
      peerNodes.length > 0
        ? `<script type="application/json" id="tp-followed-nodes-data">${JSON.stringify(peerNodes).replace(/</g, '\\u003c')}</script>`
        : '';

    const bodyHtml = `
      <style>${CLOUD_BRIDGE_CSS}</style>
      <div class="tp-discover-layout" data-discover-lang="all" data-personal-node-discover-offline>
        <div class="tp-discover-main">
          <section class="study-card tp-pn-discover-guide" aria-label="${escapeHtml(copy.discoverTitle)}">
            <h1>${escapeHtml(opts.cloudError ? copy.cloudFeedErrorTitle : copy.offlineGuideTitle)}</h1>
            <p>${escapeHtml(desc)}</p>
            <div class="tp-pn-discover-guide-actions">
              <a href="${ctaHref}" class="tp-btn-solid">${escapeHtml(opts.cloudError ? copy.cloudFeedErrorAction : ctaLabel)}</a>
              <a href="/" class="tp-btn-outline">${escapeHtml(copy.backToSpace)}</a>
            </div>
          </section>

          <div data-tab-panel="following" data-np-tab-panel="following" data-discover-panel="following">
            <div class="tp-discover-stream" data-following-stream data-feed-stream="following" hidden></div>
            <section class="study-card tp-subs-empty-card" data-discover-subs-empty>
              <span class="tp-subs-empty-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
              </span>
              <h2 class="serif-heading tp-subs-empty-title">${escapeHtml(copy.extStreamEmptyTitle)}</h2>
              <p class="tp-subs-empty-desc">${escapeHtml(copy.extStreamEmptyDesc)}</p>
            </section>
          </div>
        </div>

        <aside class="tp-discover-rail" aria-label="${escapeHtml(t('protocol.extNodesTitle'))}">
          <section class="study-card tp-ext-nodes-card" data-external-nodes-panel aria-label="${escapeHtml(t('protocol.extNodesTitle'))}">
            <button type="button" class="tp-ext-nodes-head-btn" data-ext-nodes-toggle aria-expanded="true" aria-label="${escapeHtml(t('protocol.extNodesTitle'))}">
              <span class="tp-ext-nodes-head-left">
                <span class="serif-heading tp-discover-rail-title">${escapeHtml(t('protocol.extNodesTitle'))}</span>
                <span class="tp-ext-nodes-meta" data-external-nodes-count>(0)</span>
              </span>
              <svg class="tp-ext-nodes-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <div class="tp-ext-nodes-body">
              <form class="tp-ext-nodes-form" data-external-node-form novalidate>
                <input type="url" name="nodeUrl" class="tp-ext-nodes-input" data-external-node-input placeholder="${escapeHtml(t('protocol.extNodesPlaceholder'))}" aria-label="${escapeHtml(t('protocol.extNodesTitle'))}" autocomplete="off" spellcheck="false" />
                <button type="submit" class="tp-btn-solid tp-btn-sm tp-ext-nodes-submit" data-external-node-submit>${escapeHtml(t('protocol.extNodesSubscribe'))}</button>
              </form>
              <p class="tp-ext-nodes-status" data-external-nodes-status role="status" aria-live="polite" hidden></p>
              <div class="tp-ext-nodes-list" data-external-nodes-list role="list"></div>
            </div>
          </section>
        </aside>
        ${peerNodesScriptHtml}
      </div>`;

    return renderPageLayout({
      title: copy.discoverTitle,
      activeNav: 'discover',
      customSpaceTabs: [],
      bodyHtml,
      locale: opts.locale,
      themeMode: opts.themeMode,
      currentUser,
      tierLabels: opts.state.tierLabels,
      personalNode: {
        hasOwnerKey: opts.hasOwnerKey,
        ownerHandle: opts.state.handle,
        cloudLinked: opts.state.linked,
        siteTitle: opts.state.siteTitle || null,
      },
    });
  });
}
