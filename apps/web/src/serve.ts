import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { createWebApp } from './index.js';

const rootEnv = resolve(import.meta.dirname, '../../../.env');
if (existsSync(rootEnv) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(rootEnv);
}

const port = Number.parseInt(process.env.PORT ?? '4200', 10);
const app = createWebApp({
  persistFilePath: process.env.WEB_STATE_FILE || '/home/ubuntu/dev/ilike/.data/touched-web-state.json',
  allowLiveFetch: true,
  defaultUserHandle: process.env.DEFAULT_USER_HANDLE !== undefined
    ? (process.env.DEFAULT_USER_HANDLE || null)
    : (process.env.ENABLE_DEMO_AUTH === 'true' ? 'lin' : null),
});
setInterval(() => {
  void app.repo.syncAllRssFeeds().catch(error => console.error('[touched.page] Scheduled RSS sync failed:', error));
}, 30 * 60 * 1000).unref();

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`[touched.page/web] Standalone dev preview running at http://localhost:${info.port}`);
  },
);
