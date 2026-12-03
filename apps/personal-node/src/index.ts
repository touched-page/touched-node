import { createWebApp, type WebAppContext } from '@touched/web';
import { createOwnerAuth, mountUnlockRoutes, requireOwner, type OwnerAuthOptions } from './auth.js';
import { mountCloudRoutes } from './cloud-bridge.js';
import { resolveInitialCloudConfig } from './cloud-client.js';
import { openDatabase } from './db.js';
import { mountDataRoutes } from './protocol.js';
import { mountMcpAndApiRoutes } from './protocol-mcp-api.js';
import { PersonalNodeRepository } from './repository.js';

export interface CreatePersonalNodeOptions extends OwnerAuthOptions {
  dataDir?: string;
  databaseUrl?: string;
  handle?: string;
  displayName?: string;
  siteTitle?: string;
  cloudApiUrl?: string;
  cloudApiKey?: string;
  catalogEdgeUrl?: string;
  fetch?: typeof fetch;
}

export async function createPersonalNode(options: CreatePersonalNodeOptions = {}) {
  const initialCloud = resolveInitialCloudConfig({
    cloudApiUrl: options.cloudApiUrl,
    cloudApiKey: options.cloudApiKey,
  });
  const db = await openDatabase({ dataDir: options.dataDir, databaseUrl: options.databaseUrl });
  try {
    const repo = new PersonalNodeRepository(db);
    const handle = options.handle?.trim().toLowerCase() || 'owner';
    if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(handle)) throw new Error('OWNER_HANDLE is invalid');
    const now = new Date().toISOString();
    await db.query(
      `INSERT INTO node_config (id, handle, display_name, site_title, cloud_api_url, cloud_api_key, updated_at)
       VALUES ('owner', $1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING`,
      [
        handle,
        options.displayName?.trim().slice(0, 40) || handle,
        options.siteTitle?.trim().slice(0, 100) || null,
        initialCloud.cloudApiUrl,
        initialCloud.cloudApiKey,
        now,
      ],
    );

    const auth = createOwnerAuth(options);
    const ownerConfig = async () => {
      const result = await db.query<{ handle: string; site_title: string | null; cloud_linked: boolean }>(
        `SELECT handle, site_title, COALESCE(cloud_api_key <> '', false) AS cloud_linked
         FROM node_config WHERE id = 'owner'`,
      );
      const row = result.rows[0];
      if (!row) throw new Error('Personal Node owner profile is missing');
      return row;
    };

    const registerRoutes = (ctx: WebAppContext) => {
      const ownerOnly = requireOwner(auth, ctx.publicOrigin);
      mountUnlockRoutes(ctx.app, ctx, auth);
      mountDataRoutes(ctx.app, repo, ownerOnly);
      mountMcpAndApiRoutes(ctx.app, repo, auth, ownerOnly, ctx.publicOrigin);
      mountCloudRoutes(ctx.app, repo, auth, ownerOnly, options);
      ctx.app.get('/healthz', async c => {
        const owner = await ownerConfig();
        c.header('Cache-Control', 'no-store');
        return c.json({ ok: true, mode: 'personal-node', storage: db.kind, cloudLinked: owner.cloud_linked });
      });
    };

    const app = createWebApp({
      repo,
      catalogEdgeUrl: options.catalogEdgeUrl,
      skipHealthz: true,
      skipDiscoverRoute: true,
      skipLoginRoute: true,
      seedDemo: false,
      enableDemoAuth: false,
      allowImageProxyUrl: async url =>
        (await db.query(`SELECT 1 FROM works WHERE is_nsfw = true AND $1 IN (cover_url, backdrop_url) LIMIT 1`, [url]))
          .rows.length === 0,
      catalogSearch: async ({ q, media, locale, limit, providers }) => {
        const cfg = await repo.getOwnerConfig();
        const base = cfg.cloudApiUrl?.trim().replace(/\/+$/, '');
        const key = cfg.cloudApiKey?.trim();
        if (!base || !key) {
          return { query: q, media, candidates: [], providersUsed: [], degradedProviders: [], cached: false, unavailable: true };
        }
        try {
          const qs = new URLSearchParams({ q, media, locale, limit: String(limit) });
          if (providers?.length) qs.set('providers', providers.join(','));
          const res = await (options.fetch ?? fetch)(`${base}/api/catalog/search?${qs.toString()}`, {
            headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
            signal: AbortSignal.timeout(5000),
          });
          if (!res.ok) {
            return { query: q, media, candidates: [], providersUsed: [], degradedProviders: [], cached: false, unavailable: true };
          }
          return (await res.json()) as Record<string, unknown>;
        } catch (error) {
          console.warn('[personal-node] Cloud catalog search unavailable:', error);
          return { query: q, media, candidates: [], providersUsed: [], degradedProviders: [], cached: false, unavailable: true };
        }
      },
      personalNode: {
        getOwnerHandle: async () => (await ownerConfig()).handle,
        getSiteTitle: async () => (await ownerConfig()).site_title,
        isOwnerAuthenticated: auth.isOwner,
        isOwnerMutationAllowed: (c, origin) => auth.canMutate(c, origin),
        hasOwnerKey: auth.hasOwnerKey,
        isCloudLinked: async () => (await ownerConfig()).cloud_linked,
      },
      registerExtraRoutes: registerRoutes,
    });

    return { app, repo, db, close: () => db.close() };
  } catch (error) {
    await db.close();
    throw error;
  }
}
