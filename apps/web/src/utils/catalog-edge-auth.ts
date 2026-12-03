import { createHmac, timingSafeEqual } from 'node:crypto';

export const CATALOG_EDGE_AUTH_DOMAIN = 'touched-catalog-auth-v1|';
export const CATALOG_EDGE_AUTH_DEFAULT_TTL_SEC = 900;
export const CATALOG_EDGE_AUTH_MAX_TTL_SEC = 3600;
export const CATALOG_EDGE_AUTH_CLOCK_SKEW_SEC = 60;

export interface MintCatalogEdgeAuthTokenInput {
  secret: string;
  sub: string;
  ttlSeconds?: number;
  nowMs?: number;
}

export interface MintedCatalogEdgeAuthToken {
  token: string;
  iat: number;
  exp: number;
  expiresAt: string;
  ttlSeconds: number;
}

export type VerifyCatalogEdgeAuthTokenResult =
  | { ok: true; sub: string; iat: number; exp: number }
  | { ok: false; reason: string };

const B64URL_RE = /^[A-Za-z0-9_-]+$/;

function signPayload(secret: string, payloadB64Url: string): Buffer {
  return createHmac('sha256', secret)
    .update(`${CATALOG_EDGE_AUTH_DOMAIN}${payloadB64Url}`)
    .digest();
}

export function mintCatalogEdgeAuthToken(input: MintCatalogEdgeAuthTokenInput): MintedCatalogEdgeAuthToken {
  const secret = (input.secret ?? '').trim();
  if (!secret) throw new Error('CATALOG_EDGE_HMAC_SECRET is required to mint catalog edge auth tokens');
  const sub = (input.sub ?? '').trim();
  if (!sub || sub.length > 200) throw new Error('Catalog edge auth token sub must be 1–200 characters');

  const rawTtl = input.ttlSeconds ?? CATALOG_EDGE_AUTH_DEFAULT_TTL_SEC;
  if (!Number.isFinite(rawTtl)) throw new Error('Catalog edge auth token ttlSeconds must be finite');
  const ttlSeconds = Math.max(1, Math.min(CATALOG_EDGE_AUTH_MAX_TTL_SEC, Math.floor(rawTtl)));
  const nowSec = Math.floor((input.nowMs ?? Date.now()) / 1000);
  const iat = nowSec;
  const exp = iat + ttlSeconds;

  const payloadB64Url = Buffer.from(JSON.stringify({ v: 1, sub, iat, exp }), 'utf8').toString('base64url');
  const sigB64Url = signPayload(secret, payloadB64Url).toString('base64url');
  return {
    token: `tpc1.${payloadB64Url}.${sigB64Url}`,
    iat,
    exp,
    expiresAt: new Date(exp * 1000).toISOString(),
    ttlSeconds,
  };
}

export function verifyCatalogEdgeAuthToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): VerifyCatalogEdgeAuthTokenResult {
  const trimmedSecret = (secret ?? '').trim();
  if (!trimmedSecret) return { ok: false, reason: 'missing_secret' };

  const raw = (token ?? '').trim();
  const parts = raw.split('.');
  if (parts.length !== 3 || parts[0] !== 'tpc1') return { ok: false, reason: 'malformed_token' };
  const [, payloadB64Url, sigB64Url] = parts;
  if (
    !payloadB64Url ||
    payloadB64Url.length > 2048 ||
    sigB64Url.length !== 43 ||
    !B64URL_RE.test(payloadB64Url) ||
    !B64URL_RE.test(sigB64Url)
  ) {
    return { ok: false, reason: 'malformed_token' };
  }

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64Url, 'base64url');
  } catch (error) {
    console.warn('[touched.page] Catalog edge auth token signature decode failed:', error);
    return { ok: false, reason: 'invalid_signature' };
  }
  if (providedSig.length !== 32 || providedSig.toString('base64url') !== sigB64Url) {
    return { ok: false, reason: 'invalid_signature' };
  }

  const expectedSig = signPayload(trimmedSecret, payloadB64Url);
  if (!timingSafeEqual(expectedSig, providedSig)) {
    return { ok: false, reason: 'invalid_signature' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payloadB64Url, 'base64url').toString('utf8')) as unknown;
  } catch (error) {
    console.warn('[touched.page] Catalog edge auth token payload JSON invalid:', error);
    return { ok: false, reason: 'invalid_payload' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, reason: 'invalid_payload' };
  }

  const record = parsed as Record<string, unknown>;
  const { v, sub, iat, exp } = record;
  if (v !== 1 || typeof sub !== 'string' || !sub.trim() || sub.length > 200) {
    return { ok: false, reason: 'invalid_claims' };
  }
  if (typeof iat !== 'number' || !Number.isSafeInteger(iat) || typeof exp !== 'number' || !Number.isSafeInteger(exp)) {
    return { ok: false, reason: 'invalid_claims' };
  }
  const nowSec = Math.floor(nowMs / 1000);
  if (exp <= nowSec) return { ok: false, reason: 'token_expired' };
  if (iat > nowSec + CATALOG_EDGE_AUTH_CLOCK_SKEW_SEC) return { ok: false, reason: 'token_not_yet_valid' };
  if (exp <= iat || exp - iat > CATALOG_EDGE_AUTH_MAX_TTL_SEC) {
    return { ok: false, reason: 'ttl_exceeded' };
  }
  return { ok: true, sub, iat, exp };
}
