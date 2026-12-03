import { serve } from '@hono/node-server';
import { createPersonalNode } from './index.js';

const port = Number(process.env.PORT || 4411);
const hostname = process.env.HOST || '127.0.0.1';
if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('PORT is invalid');

const node = await createPersonalNode({
  dataDir: process.env.PGLITE_DATA_DIR,
  databaseUrl: process.env.DATABASE_URL,
  ownerKey: process.env.OWNER_KEY,
  allowOpenLocalWrite: process.env.ALLOW_OPEN_LOCAL_WRITE === 'true',
  handle: process.env.OWNER_HANDLE,
  displayName: process.env.OWNER_DISPLAY_NAME,
  siteTitle: process.env.SITE_TITLE,
  cloudApiUrl: process.env.CLOUD_API_URL,
  cloudApiKey: process.env.CLOUD_API_KEY,
  catalogEdgeUrl: process.env.CATALOG_EDGE_URL,
  catalogEdgeHmacSecret: process.env.CATALOG_EDGE_HMAC_SECRET,
});

const server = serve({ fetch: node.app.fetch, port, hostname }, info => {
  console.info(`[personal-node] Listening on ${info.address}:${info.port}`);
});
const shutdown = () => {
  server.close(error => {
    if (error) console.error('[personal-node] HTTP shutdown failed:', error);
    void node.close().catch(closeError => {
      console.error('[personal-node] Database shutdown failed:', closeError);
      process.exitCode = 1;
    });
  });
};
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
server.on('error', error => {
  console.error('[personal-node] HTTP server failed:', error);
  process.exitCode = 1;
  shutdown();
});
