import type { Env } from './catalog.ts';

export const CATALOG_EDGE_AUTH_DOMAIN = 'touched-catalog-auth-v1|';
const KEY_FINGERPRINT_DOMAIN = 'touched-catalog-key-fp-v1|';
const AUTH_CACHE_ORIGIN = 'https://catalog-auth-cache.internal/v1/key/';
const USER_API_KEY_RE = /^tp_live_[A-Za-z0-9_-]{1,256}$/;
const B64URL_RE = /^[A-Za-z0-9_-]+$/;
const MAX_TOKEN_TTL_SEC = 3600;
const MAX_CLOCK_SKEW_SEC = 60;
const VERIFY_TIMEOUT_MS = 4000;

const encoder = new TextEncoder();

export interface AuthContext {
  waitUntil(promise: Promise<unknown>): void;
}

export type AuthResult =
  | { ok: true; method: 'hmac_session' | 'static_api_key' | 'user_api_key'; subject?: string }
  | { ok: false; status: 401 | 503; error: 'unauthorized' | 'invalid_api_key' | 'catalog_auth_not_configured' | 'auth_verification_unavailable' };

function parseVerifyUrl(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || !URL.canParse(trimmed)) return null;
  const url = new URL(trimmed);
  if (url.username || url.password) return null;
  if (url.protocol === 'https:') return url.href;
  if (url.protocol === 'http:') {
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return url.href;
  }
  return null;
}

function extractCredential(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== null) {
    const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
    return match ? match[1] : null;
  }
  const apiKey = request.headers.get('x-api-key');
  if (apiKey === null) return null;
  const trimmed = apiKey.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  return trimmed;
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(input: string): Uint8Array<ArrayBuffer> | null {
  if (!B64URL_RE.test(input) || input.length % 4 === 1) return null;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch (error) {
    console.warn('[catalog-edge] Base64url decode failed:', error instanceof Error ? error.message : String(error));
    return null;
  }
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  if (encodeBase64Url(bytes) !== input) return null;
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < a.byteLength; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
  return hex;
}

async function importHmacKey(secret: string, usages: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, usages);
}

async function verifyHmacSessionToken(cred: string, hmacSecret: string): Promise<AuthResult> {
  if (!hmacSecret) return { ok: false, status: 401, error: 'unauthorized' };
  const parts = cred.split('.');
  if (parts.length !== 3 || parts[0] !== 'tpc1') return { ok: false, status: 401, error: 'unauthorized' };
  const [, payloadB64Url, sigB64Url] = parts;
  if (!B64URL_RE.test(payloadB64Url) || !B64URL_RE.test(sigB64Url) || payloadB64Url.length > 2048) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }
  const sigBytes = decodeBase64Url(sigB64Url);
  if (!sigBytes || sigBytes.byteLength !== 32) return { ok: false, status: 401, error: 'unauthorized' };

  const key = await importHmacKey(hmacSecret, ['verify']);
  const validSig = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(`${CATALOG_EDGE_AUTH_DOMAIN}${payloadB64Url}`));
  if (!validSig) return { ok: false, status: 401, error: 'unauthorized' };

  const payloadBytes = decodeBase64Url(payloadB64Url);
  if (!payloadBytes) return { ok: false, status: 401, error: 'unauthorized' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(payloadBytes)) as unknown;
  } catch (error) {
    console.warn('[catalog-edge] Auth token payload decode failed:', error instanceof Error ? error.message : String(error));
    return { ok: false, status: 401, error: 'unauthorized' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }

  const record = parsed as Record<string, unknown>;
  const { v, sub, iat, exp } = record;
  if (
    v !== 1 ||
    typeof sub !== 'string' ||
    sub.trim().length === 0 ||
    sub.length > 200 ||
    typeof iat !== 'number' ||
    typeof exp !== 'number' ||
    !Number.isSafeInteger(iat) ||
    !Number.isSafeInteger(exp)
  ) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (exp <= nowSec || iat > nowSec + MAX_CLOCK_SKEW_SEC || exp <= iat || exp - iat > MAX_TOKEN_TTL_SEC) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }
  return { ok: true, method: 'hmac_session', subject: sub };
}

async function verifyStaticApiKey(cred: string, staticKeys: string[]): Promise<boolean> {
  const credDigest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(cred)));
  let matched = false;
  for (const key of staticKeys) {
    const keyDigest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(key)));
    if (timingSafeEqual(credDigest, keyDigest)) matched = true;
  }
  return matched;
}

async function computeKeyFingerprintHex(cred: string, hmacSecret: string): Promise<string> {
  const data = encoder.encode(`${KEY_FINGERPRINT_DOMAIN}${cred}`);
  const bytes = hmacSecret
    ? new Uint8Array(await crypto.subtle.sign('HMAC', await importHmacKey(hmacSecret, ['sign']), data))
    : new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return bytesToHex(bytes);
}

async function verifyUserApiKey(
  cred: string,
  verifyUrl: string,
  hmacSecret: string,
  ctx: AuthContext,
): Promise<AuthResult> {
  if (!USER_API_KEY_RE.test(cred)) return { ok: false, status: 401, error: 'invalid_api_key' };

  const hex = await computeKeyFingerprintHex(cred, hmacSecret);
  const cacheKey = `${AUTH_CACHE_ORIGIN}${hex}`;
  const cache = (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default;
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit?.ok) {
        const cachedBody = await hit.json() as unknown;
        if (cachedBody && typeof cachedBody === 'object' && !Array.isArray(cachedBody) && (cachedBody as Record<string, unknown>).ok === true) {
          return { ok: true, method: 'user_api_key' };
        }
      } else if (hit) {
        await hit.body?.cancel();
      }
    } catch (error) {
      console.warn('[catalog-edge] Auth cache read failed:', error instanceof Error ? error.message : String(error));
    }
  }

  let res: Response;
  try {
    res = await fetch(verifyUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${cred}`, Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });
  } catch (error) {
    console.warn('[catalog-edge] Auth verification request failed:', error instanceof Error ? error.message : String(error));
    return { ok: false, status: 503, error: 'auth_verification_unavailable' };
  }

  try {
    await res.body?.cancel();
  } catch (error) {
    console.warn('[catalog-edge] Auth verification body cancel failed:', error instanceof Error ? error.message : String(error));
  }

  if (res.status === 200) {
    if (cache) {
      const entry = Response.json({ ok: true }, { headers: { 'Cache-Control': 'public, max-age=60' } });
      ctx.waitUntil(cache.put(cacheKey, entry).catch(err => {
        console.warn('[catalog-edge] Auth cache write failed:', err instanceof Error ? err.message : String(err));
      }));
    }
    return { ok: true, method: 'user_api_key' };
  }

  if (res.status === 401 || res.status === 403) {
    return { ok: false, status: 401, error: 'invalid_api_key' };
  }

  console.warn(`[catalog-edge] Auth verification returned unexpected status: ${res.status}`);
  return { ok: false, status: 503, error: 'auth_verification_unavailable' };
}

export async function verifyCatalogEdgeAuth(request: Request, env: Env, ctx: AuthContext): Promise<AuthResult> {
  const hmacSecret = env.CATALOG_EDGE_HMAC_SECRET?.trim() || '';
  const staticKeys = (env.CATALOG_EDGE_API_KEYS ?? '').split(',').map(k => k.trim()).filter(Boolean);
  const verifyUrl = parseVerifyUrl(env.TOUCHED_AUTH_VERIFY_URL);

  if (!hmacSecret && staticKeys.length === 0 && !verifyUrl) {
    return { ok: false, status: 503, error: 'catalog_auth_not_configured' };
  }

  const cred = extractCredential(request);
  if (!cred) return { ok: false, status: 401, error: 'unauthorized' };

  if (cred.startsWith('tpc1.')) return verifyHmacSessionToken(cred, hmacSecret);

  if (staticKeys.length > 0 && await verifyStaticApiKey(cred, staticKeys)) {
    return { ok: true, method: 'static_api_key' };
  }

  if (cred.startsWith('tp_live_') && verifyUrl) {
    return verifyUserApiKey(cred, verifyUrl, hmacSecret, ctx);
  }

  return { ok: false, status: 401, error: cred.startsWith('tp_live_') ? 'invalid_api_key' : 'unauthorized' };
}
