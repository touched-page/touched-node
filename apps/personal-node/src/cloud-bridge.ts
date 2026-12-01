import type { Context, Hono, MiddlewareHandler } from 'hono';
import {
  normalizeExternalNodeUrl,
  resolvePublicOrigin,
  type DiscoverFeedQueryInput,
} from '@touched/web';
import type { OwnerAuth } from './auth.js';
import {
  DEFAULT_CLOUD_API_URL,
  fetchCloudDiscoverFeed,
  normalizeCloudApiUrl,
  pullSyncFromCloud,
  pushSyncToCloud,
  validateCloudApiKey,
} from './cloud-client.js';
import { fetchCloudFollowingDirectNodes } from './cloud-following.js';
import {
  attachLocalDiscoverWorks,
  renderLinkedCloudDiscoverPage,
  renderUnlinkedDiscoverPage,
  sanitizeCloudDiscoverFeed,
} from './cloud-discover-view.js';
import { resolveRequestLocale, resolveRequestTheme } from './cloud-html.js';
import {
  clearCloudConnection,
  persistSyncMetadata,
  readLocalCloudStats,
  readNodeCloudState,
  saveCloudConnection,
  saveFollowedDirectNodes,
  saveNodeDirectUrl,
  toPublicCloudStatus,
} from './cloud-store.js';
import { renderCloudManagementPage } from './cloud-view.js';
import { backupPayloadSchema } from './repo-backup-import.js';
import type { PersonalNodeRepository } from './repository.js';

export interface CloudBridgeMountOptions {
  cloudApiUrl?: string;
  cloudApiKey?: string;
  fetch?: typeof fetch;
}

async function readConnectBody(c: Context): Promise<Record<string, unknown>> {
  const ct = (c.req.header('content-type') || '').toLowerCase();
  if (ct.includes('application/json')) {
    return (await c.req.json().catch(error => {
      console.warn('[personal-node/cloud] Invalid JSON connect body:', error);
      return {};
    })) as Record<string, unknown>;
  }
  return (await c.req.parseBody().catch(error => {
    console.warn('[personal-node/cloud] Invalid form connect body:', error);
    return {};
  })) as Record<string, unknown>;
}

function wantsJsonResponse(c: Context): boolean {
  const accept = (c.req.header('accept') || '').toLowerCase();
  const ct = (c.req.header('content-type') || '').toLowerCase();
  return accept.includes('application/json') || ct.includes('application/json') || c.req.header('x-requested-with') === 'fetch';
}

export function mountCloudRoutes(
  app: Hono,
  repo: PersonalNodeRepository,
  auth: OwnerAuth,
  ownerOnly: MiddlewareHandler,
  options: CloudBridgeMountOptions = {},
): void {
  const defaultCloudUrl = normalizeCloudApiUrl(options.cloudApiUrl, { allowDefault: true });
  const fallbackCloudUrl = defaultCloudUrl.ok ? defaultCloudUrl.value : DEFAULT_CLOUD_API_URL;
  const fetchImpl = options.fetch;

  repo.setCloudFeedProvider(async (query: DiscoverFeedQueryInput) => {
    const state = await readNodeCloudState(repo.db, fallbackCloudUrl);
    if (!state.linked || !state.cloudApiKey) return null;
    const res = await fetchCloudDiscoverFeed({
      baseUrl: state.cloudApiUrl,
      apiKey: state.cloudApiKey,
      query,
      fetchImpl,
    });
    if (!res.ok) return null;
    const page = sanitizeCloudDiscoverFeed(res.data, state.cloudApiUrl);
    await attachLocalDiscoverWorks(repo.db, page);
    return page;
  });

  app.get('/cloud', async c => {
    if (!auth.isOwner(c)) {
      return c.redirect('/unlock?returnTo=%2Fcloud', 302);
    }
    const [state, stats] = await Promise.all([
      readNodeCloudState(repo.db, fallbackCloudUrl),
      readLocalCloudStats(repo.db),
    ]);
    c.header('Cache-Control', 'private, no-store');
    return c.html(
      renderCloudManagementPage({
        locale: resolveRequestLocale(c),
        themeMode: resolveRequestTheme(c),
        publicOrigin: resolvePublicOrigin(c),
        state,
        stats,
        hasOwnerKey: auth.hasOwnerKey,
      }),
    );
  });

  app.post('/api/cloud/connect', ownerOnly, async c => {
    const body = await readConnectBody(c);
    const current = await readNodeCloudState(repo.db, fallbackCloudUrl);
    const urlCheck = normalizeCloudApiUrl(
      typeof body.cloudApiUrl === 'string' && body.cloudApiUrl.trim() ? body.cloudApiUrl : current.cloudApiUrl,
      { allowDefault: true },
    );
    if (!urlCheck.ok) {
      return c.json({ ok: false, error: urlCheck.code, message: urlCheck.message }, 400);
    }
    const rawKey = typeof body.cloudApiKey === 'string' && body.cloudApiKey.trim()
      ? body.cloudApiKey.trim()
      : (current.cloudApiKey ?? '');
    const keyCheck = validateCloudApiKey(rawKey);
    if (!keyCheck.ok) {
      return c.json({ ok: false, error: keyCheck.code, message: keyCheck.message }, 400);
    }

    const probe = await pullSyncFromCloud({
      baseUrl: urlCheck.value,
      apiKey: keyCheck.value,
      since: '2099-01-01T00:00:00.000Z',
      fetchImpl,
    });
    if (!probe.ok) {
      return c.json({ ok: false, error: probe.code, message: probe.message }, probe.status as 400 | 401 | 403 | 429 | 502);
    }

    await saveCloudConnection(repo.db, {
      cloudApiUrl: urlCheck.value,
      cloudApiKey: keyCheck.value,
      cloudHandle: probe.data.profile?.handle ?? null,
    });
    const next = await readNodeCloudState(repo.db, fallbackCloudUrl);
    c.header('Cache-Control', 'no-store');
    if (!wantsJsonResponse(c)) return c.redirect('/cloud', 303);
    return c.json({ ok: true, status: toPublicCloudStatus(next) }, 200);
  });

  app.post('/api/cloud/disconnect', ownerOnly, async c => {
    await clearCloudConnection(repo.db);
    const next = await readNodeCloudState(repo.db, fallbackCloudUrl);
    c.header('Cache-Control', 'no-store');
    if (!wantsJsonResponse(c)) return c.redirect('/cloud', 303);
    return c.json({ ok: true, status: toPublicCloudStatus(next) }, 200);
  });

  app.post('/api/cloud/node-url', ownerOnly, async c => {
    const body = await readConnectBody(c);
    const rawUrl = typeof body.nodeUrl === 'string' ? body.nodeUrl.trim() : '';
    let normalizedUrl = '';
    if (rawUrl) {
      const checked = normalizeExternalNodeUrl(rawUrl);
      if (!checked) {
        return c.json(
          { ok: false, error: 'invalid_node_url', message: '独立节点地址须为有效的 https:// 链接。' },
          400,
        );
      }
      normalizedUrl = checked;
    }
    const rawPub = body.nodeUrlPublic;
    const nodeUrlPublic =
      typeof rawPub === 'boolean'
        ? rawPub
        : ['1', 'true', 'on'].includes(String(rawPub ?? '').trim().toLowerCase());

    const updatedAt = await saveNodeDirectUrl(repo.db, { nodeUrl: normalizedUrl, nodeUrlPublic });
    const state = await readNodeCloudState(repo.db, fallbackCloudUrl);
    let publishedToCloud = false;
    if (state.linked && state.cloudApiKey) {
      const pushRes = await pushSyncToCloud({
        baseUrl: state.cloudApiUrl,
        apiKey: state.cloudApiKey,
        payload: {
          profile: {
            nodeUrl: normalizedUrl,
            nodeUrlPublic,
            updatedAt,
          },
        },
        fetchImpl,
      });
      if (!pushRes.ok) {
        return c.json(
          { ok: false, error: pushRes.code, message: pushRes.message },
          pushRes.status as 400 | 401 | 403 | 429 | 502,
        );
      }
      publishedToCloud = true;
    }
    c.header('Cache-Control', 'no-store');
    if (!wantsJsonResponse(c)) return c.redirect('/cloud', 303);
    return c.json({ ok: true, publishedToCloud, status: toPublicCloudStatus(state) }, 200);
  });

  app.post('/api/cloud/sync', ownerOnly, async c => {
    const state = await readNodeCloudState(repo.db, fallbackCloudUrl);
    if (!state.linked || !state.cloudApiKey) {
      return c.json({ ok: false, error: 'cloud_not_connected', message: '尚未连接云端账号。' }, 400);
    }

    const pushPayload = await repo.exportBackup({ useCloudPublicId: true });
    const pushRes = await pushSyncToCloud({
      baseUrl: state.cloudApiUrl,
      apiKey: state.cloudApiKey,
      payload: pushPayload,
      fetchImpl,
    });
    if (!pushRes.ok) {
      return c.json({ ok: false, error: pushRes.code, message: pushRes.message }, pushRes.status as 400 | 401 | 403 | 429 | 502);
    }

    const mappedPush = await persistSyncMetadata(repo.db, {
      syncedAt: pushRes.data.syncedAt,
      workPublicIds: pushRes.data.workPublicIds,
    });

    const pullRes = await pullSyncFromCloud({
      baseUrl: state.cloudApiUrl,
      apiKey: state.cloudApiKey,
      since: state.lastSyncedAt,
      fetchImpl,
    });
    if (!pullRes.ok) {
      return c.json({ ok: false, error: pullRes.code, message: pullRes.message }, pullRes.status as 400 | 401 | 403 | 429 | 502);
    }

    const parsedPull = backupPayloadSchema.safeParse(pullRes.data);
    if (!parsedPull.success) {
      return c.json({ ok: false, error: 'cloud_invalid_response', message: '云端拉取数据结构校验失败。' }, 502);
    }
    const pulledSummary = await repo.importBackup(parsedPull.data, { mode: 'sync_pull' });

    const pulledMap: Record<string, string> = {};
    for (const w of parsedPull.data.works) {
      pulledMap[w.publicId] = w.publicId;
      for (const sr of w.sourceRefs) pulledMap[`${sr.namespace}:${sr.externalId}`] = w.publicId;
    }
    await persistSyncMetadata(repo.db, {
      syncedAt: pullRes.data.syncedAt,
      cloudHandle: pullRes.data.profile?.handle ?? state.cloudHandle,
      workPublicIds: pulledMap,
    });

    let syncedPeerNodes = state.followedNodes.length;
    const followingRes = await fetchCloudFollowingDirectNodes({
      baseUrl: state.cloudApiUrl,
      apiKey: state.cloudApiKey,
      fetchImpl,
    });
    if (followingRes.ok) {
      syncedPeerNodes = await saveFollowedDirectNodes(repo.db, followingRes.data);
    } else {
      console.warn('[personal-node/cloud] Skipped syncing followed peer nodes:', followingRes.code);
    }

    const [nextState, stats] = await Promise.all([
      readNodeCloudState(repo.db, fallbackCloudUrl),
      readLocalCloudStats(repo.db),
    ]);
    c.header('Cache-Control', 'no-store');
    if (!wantsJsonResponse(c)) return c.redirect('/cloud', 303);
    return c.json(
      {
        ok: true,
        syncedAt: pullRes.data.syncedAt,
        pushed: pushRes.data.summary,
        pulled: pulledSummary,
        mappedWorks: mappedPush.mappedWorks,
        followedNodesCount: syncedPeerNodes,
        workPublicIds: pushRes.data.workPublicIds,
        status: toPublicCloudStatus(nextState),
        stats,
      },
      200,
    );
  });

  app.get('/discover', async c => {
    const locale = resolveRequestLocale(c);
    const themeMode = resolveRequestTheme(c);
    const state = await readNodeCloudState(repo.db, fallbackCloudUrl);
    const isOwner = auth.isOwner(c);

    if (!state.linked || !state.cloudApiKey) {
      c.header('Cache-Control', 'private, no-store');
      return c.html(
        renderUnlinkedDiscoverPage({
          locale,
          themeMode,
          state,
          isOwner,
          hasOwnerKey: auth.hasOwnerKey,
        }),
      );
    }

    const rawTab = c.req.query('tab') || c.req.query('feed');
    if (!isOwner) {
      const returnTo = rawTab === 'following' ? '/discover?tab=following'
        : rawTab === 'recommended' || rawTab === 'latest' ? '/discover?tab=recommended'
        : '/discover';
      return c.redirect(`/unlock?returnTo=${encodeURIComponent(returnTo)}`, 302);
    }

    const activeLang = c.req.query('lang') || 'all';
    const [recRes, folRes] = await Promise.all([
      fetchCloudDiscoverFeed({
        baseUrl: state.cloudApiUrl,
        apiKey: state.cloudApiKey,
        query: { tab: 'recommended', kind: 'all', lang: activeLang, limit: 20, personalized: state.personalizationEnabled },
        fetchImpl,
      }),
      fetchCloudDiscoverFeed({
        baseUrl: state.cloudApiUrl,
        apiKey: state.cloudApiKey,
        query: { tab: 'following', kind: 'all', lang: activeLang, limit: 20 },
        fetchImpl,
      }),
    ]);

    if (!recRes.ok) {
      c.header('Cache-Control', 'private, no-store');
      return c.html(
        renderUnlinkedDiscoverPage({
          locale,
          themeMode,
          state,
          isOwner: true,
          hasOwnerKey: auth.hasOwnerKey,
          cloudError: recRes.message,
        }),
        200,
      );
    }

    const recommended = sanitizeCloudDiscoverFeed(recRes.data, state.cloudApiUrl);
    const following = folRes.ok
      ? sanitizeCloudDiscoverFeed(folRes.data, state.cloudApiUrl)
      : { items: [], works: {}, avatars: {}, viewerStatesByWorkId: {}, nextCursor: null, hasMore: false, feedMode: 'following' as const, personalized: false };
    await attachLocalDiscoverWorks(repo.db, recommended, following);

    const activeTab: 'latest' | 'following' =
      rawTab === 'following' ? 'following' : 'latest';

    c.header('Cache-Control', 'private, no-store');
    return c.html(
      renderLinkedCloudDiscoverPage({
        locale,
        themeMode,
        siteOrigin: resolvePublicOrigin(c),
        state,
        hasOwnerKey: auth.hasOwnerKey,
        activeTab,
        activeLang,
        recommended,
        following,
      }),
    );
  });
}
