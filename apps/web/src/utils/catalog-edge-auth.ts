import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  buildCatalogAuthSigningInput,
  CATALOG_AUTH_CLOCK_SKEW_SECONDS,
  CATALOG_AUTH_DEFAULT_TTL_SECONDS,
  CATALOG_AUTH_HMAC_DOMAIN,
  CATALOG_AUTH_MAX_SUB_LEN,
  CATALOG_AUTH_MAX_TTL_SECONDS,
  CATALOG_AUTH_TOKEN_PREFIX,
  parseCatalogAuthPayload,
  parseCatalogAuthTokenParts,
  validateCatalogAuthClaims,
} from '@touched/shared';

export const CATALOG_EDGE_AUTH_DOMAIN = CATALOG_AUTH_HMAC_DOMAIN;
export const CATALOG_EDGE_AUTH_DEFAULT_TTL_SEC = CATALOG_AUTH_DEFAULT_TTL_SECONDS;
export const CATALOG_EDGE_AUTH_MAX_TTL_SEC = CATALOG_AUTH_MAX_TTL_SECONDS;
export const CATALOG_EDGE_AUTH_CLOCK_SKEW_SEC = CATALOG_AUTH_CLOCK_SKEW_SECONDS;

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

function signPayload(secret: string, payloadB64Url: string): Buffer {
  return createHmac('sha256', secret)
    .update(buildCatalogAuthSigningInput(payloadB64Url))
    .digest();
}

export function mintCatalogEdgeAuthToken(input: MintCatalogEdgeAuthTokenInput): MintedCatalogEdgeAuthToken {
  const secret = (input.secret ?? '').trim();
  if (!secret) throw new Error('CATALOG_EDGE_HMAC_SECRET is required to mint catalog edge auth tokens');
  const sub = (input.sub ?? '').trim();
  if (!sub || sub.length > CATALOG_AUTH_MAX_SUB_LEN) {
    throw new Error('Catalog edge auth token sub must be 1–200 characters');
  }

  const rawTtl = input.ttlSeconds ?? CATALOG_EDGE_AUTH_DEFAULT_TTL_SEC;
  if (!Number.isFinite(rawTtl)) throw new Error('Catalog edge auth token ttlSeconds must be finite');
  const ttlSeconds = Math.max(1, Math.min(CATALOG_EDGE_AUTH_MAX_TTL_SEC, Math.floor(rawTtl)));
  const nowSec = Math.floor((input.nowMs ?? Date.now()) / 1000);
  const iat = nowSec;
  const exp = iat + ttlSeconds;

  const payloadB64Url = Buffer.from(JSON.stringify({ v: 1, sub, iat, exp }), 'utf8').toString('base64url');
  const sigB64Url = signPayload(secret, payloadB64Url).toString('base64url');
  return {
    token: `${CATALOG_AUTH_TOKEN_PREFIX}.${payloadB64Url}.${sigB64Url}`,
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

  const parsedParts = parseCatalogAuthTokenParts((token ?? '').trim());
  if (!parsedParts) return { ok: false, reason: 'malformed_token' };
  const { payloadB64Url, sigB64Url } = parsedParts;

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

  const parsedPayload = parseCatalogAuthPayload(payloadB64Url);
  if (!parsedPayload.ok) {
    return { ok: false, reason: 'invalid_payload' };
  }

  const nowSec = Math.floor(nowMs / 1000);
  const validated = validateCatalogAuthClaims(parsedPayload.record, nowSec);
  if (!validated.ok) return { ok: false, reason: validated.reason };
  const { sub, iat, exp } = validated.claims;
  return { ok: true, sub, iat, exp };
}
