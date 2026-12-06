import type { MiddlewareHandler } from 'hono';

export const ROBOTS_NOINDEX_HEADER = 'noindex, nofollow, noarchive';
export const ROBOTS_NOINDEX_META = 'noindex, nofollow';

const PRODUCTION_ROBOTS_TXT = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /api/',
  'Disallow: /auth/',
  'Disallow: /settings',
  'Disallow: /onboarding',
  'Disallow: /notifications',
  'Disallow: /share',
  'Disallow: /write',
  '',
].join('\n');

const NOINDEX_ROBOTS_TXT = 'User-agent: *\nDisallow: /\n';

export function isRobotsNoindexEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return (env.TOUCHED_ROBOTS_NOINDEX ?? '').trim().toLowerCase() === 'true';
}

export function resolveLayoutRobotsMeta(
  explicitRobots?: string,
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  if (isRobotsNoindexEnabled(env)) return ROBOTS_NOINDEX_META;
  return explicitRobots;
}

export function buildRobotsTxt(env: NodeJS.ProcessEnv = process.env): string {
  return isRobotsNoindexEnabled(env) ? NOINDEX_ROBOTS_TXT : PRODUCTION_ROBOTS_TXT;
}

export function createRobotsNoindexMiddleware(env?: NodeJS.ProcessEnv): MiddlewareHandler {
  return async (c, next) => {
    const active = isRobotsNoindexEnabled(env ?? process.env);
    if (active) {
      c.header('X-Robots-Tag', ROBOTS_NOINDEX_HEADER);
    }
    await next();
    if (!active) return;
    if (c.res.headers.get('X-Robots-Tag') !== ROBOTS_NOINDEX_HEADER) {
      const headers = new Headers(c.res.headers);
      headers.set('X-Robots-Tag', ROBOTS_NOINDEX_HEADER);
      c.res = new Response(c.res.body, {
        status: c.res.status,
        statusText: c.res.statusText,
        headers,
      });
    }
  };
}
