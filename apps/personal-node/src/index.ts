import { createWebApp, DISPLAY_NAME_MAX_WEIGHT, truncateByWeight, type WebAppContext } from '@touched/web';
import { createOwnerAuth, mountUnlockRoutes, requireOwner, type OwnerAuthOptions } from './auth.js';
import { mountCloudRoutes } from './cloud-bridge.js';
import { resolveInitialCloudConfig } from './cloud-client.js';
import { openDatabase } from './db.js';
import { isAllowedPersonalNodeImageProxyUrl } from './image-proxy-policy.js';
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
  catalogEdgeHmacSecret?: string;
  fetch?: typeof fetch;
}

export async function createPersonalNode(options: CreatePersonalNodeOptions = {}) {
  const initialCloud = resolveInitialCloudConfig({
    cloudApiUrl: options.cloudApiUrl,
    cloudApiKey: options.cloudApiKey,
  });
  const db = await openDatabase({ dataDir: options.dataDir, databaseUrl: options.databaseUrl });
  try {
    const repo = new PersonalNodeRepository(db, { encryptionSecret: options.ownerKey });
    const handle = options.handle?.trim().toLowerCase() || 'owner';
    if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(handle)) throw new Error('OWNER_HANDLE is invalid');
    const now = new Date().toISOString();
    await db.query(
      `INSERT INTO node_config (id, handle, display_name, site_title, cloud_api_url, cloud_api_key, updated_at)
       VALUES ('owner', $1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING`,
      [
        handle,
        (options.displayName?.trim() ? truncateByWeight(options.displayName.trim(), DISPLAY_NAME_MAX_WEIGHT) : '') || handle,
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
      catalogEdgeHmacSecret: options.catalogEdgeHmacSecret,
      skipHealthz: true,
      skipDiscoverRoute: true,
      skipLoginRoute: true,
      seedDemo: false,
      enableDemoAuth: false,
      allowImageProxyUrl: url => isAllowedPersonalNodeImageProxyUrl(db, url),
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
