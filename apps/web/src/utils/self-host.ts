export type SignupPolicyMode = 'auto' | 'true' | 'false';
export type RuntimeMode = 'self-host' | 'platform';
export type StorageEngine = 'postgres' | 'pglite';

export const TOUCHED_JSON_CORS_HEADERS: Readonly<Record<string, string>> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Cache-Control': 'public, max-age=60',
};

const HANDLE_PATTERN = /^[a-z0-9_][a-z0-9_-]{1,29}$/;

function isTruthyFlag(raw: string | undefined): boolean {
  const normalized = (raw ?? '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

function isFalsyFlag(raw: string | undefined): boolean {
  const normalized = (raw ?? '').trim().toLowerCase();
  return normalized === 'false' || normalized === '0' || normalized === 'no';
}

export function isEmailAuthAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = (env.TOUCHED_ALLOW_EMAIL_AUTH ?? '').trim().toLowerCase();
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  const hasOAuth = Boolean(
    env.LINUXDO_CLIENT_ID?.trim() ||
    env.GITHUB_CLIENT_ID?.trim() ||
    env.GOOGLE_CLIENT_ID?.trim(),
  );
  return !hasOAuth;
}

export function isSelfHostMode(env: NodeJS.ProcessEnv = process.env): boolean {
  return isTruthyFlag(env.TOUCHED_SELF_HOST);
}

export function getSignupPolicyMode(env: NodeJS.ProcessEnv = process.env): SignupPolicyMode {
  const raw = (env.TOUCHED_ALLOW_SIGNUP ?? '').trim().toLowerCase();
  if (raw === 'auto') return 'auto';
  if (isFalsyFlag(raw)) return 'false';
  if (isTruthyFlag(raw)) return 'true';
  return isSelfHostMode(env) ? 'auto' : 'true';
}

export function isSignupAllowedForUserCount(userCount: number, env: NodeJS.ProcessEnv = process.env): boolean {
  const mode = getSignupPolicyMode(env);
  if (mode === 'true') return true;
  if (mode === 'false') return false;
  return userCount === 0;
}

export function getSelfHostOwnerHandle(env: NodeJS.ProcessEnv = process.env): string | null {
  const raw = (env.TOUCHED_OWNER_HANDLE ?? '').trim().replace(/^@+/, '').toLowerCase();
  return HANDLE_PATTERN.test(raw) ? raw : null;
}

export function getHomeOwnerRedirectHandle(env: NodeJS.ProcessEnv = process.env): string | null {
  if (!isTruthyFlag(env.TOUCHED_HOME_REDIRECT_OWNER)) return null;
  return getSelfHostOwnerHandle(env);
}

export function resolveConfiguredPublicOrigin(env: NodeJS.ProcessEnv = process.env): string | null {
  for (const raw of [env.WEB_ORIGIN, env.TOUCHED_PUBLIC_ORIGIN]) {
    const candidate = raw?.trim();
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin.replace(/\/+$/, '');
      }
    } catch (error) {
      console.warn('[touched.page] Invalid configured public origin env value:', error);
    }
  }
  return null;
}

export function buildHealthzPayload(
  storage: StorageEngine,
  env: NodeJS.ProcessEnv = process.env,
): { ok: true; mode: RuntimeMode; storage: StorageEngine } {
  return {
    ok: true,
    mode: isSelfHostMode(env) ? 'self-host' : 'platform',
    storage,
  };
}

export function applyTouchedJsonCorsHeaders(
  c: { header: (name: string, value: string) => void },
): void {
  for (const [name, value] of Object.entries(TOUCHED_JSON_CORS_HEADERS)) {
    c.header(name, value);
  }
}
