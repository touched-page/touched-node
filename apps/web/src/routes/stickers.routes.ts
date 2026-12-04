import { STARTER_RULE_PACK } from '../site-rules/index.js';
import { buildStickerPacksResponse } from '@touched/shared';
import { EXTENSION_STARTER_RULES_PATH, type WebAppContext } from '../context.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { TOUCHED_JSON_CORS_HEADERS } from '../utils/self-host.js';

export const STICKERS_API_PATH = '/api/stickers';

export function registerStandalonePublicApiRoutes(ctx: WebAppContext): void {
  const headers = { ...TOUCHED_JSON_CORS_HEADERS, 'Cache-Control': 'public, max-age=300' };
  const readRateLimit = createRateLimitMiddleware({
    keyPrefix: 'web-stickers-read',
    limit: ctx.options.rateLimits?.read?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_READ_MAX', 120),
    windowMs: ctx.options.rateLimits?.read?.windowMs ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WINDOW_MS', 60_000),
    trustProxy: ctx.options.rateLimits?.trustProxy,
  });

  ctx.app.options(EXTENSION_STARTER_RULES_PATH, c => c.body(null, 204, headers));
  ctx.app.get(EXTENSION_STARTER_RULES_PATH, c => c.json(STARTER_RULE_PACK, 200, headers));

  ctx.app.options(STICKERS_API_PATH, c => c.body(null, 204, headers));
  ctx.app.get(STICKERS_API_PATH, readRateLimit, c => {
    for (const [name, value] of Object.entries(headers)) c.header(name, value);
    return c.json(buildStickerPacksResponse(process.env.TOUCHED_STICKER_PACKS_JSON));
  });
}
