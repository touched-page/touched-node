import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

export interface CatalogByokKeys {
  bangumiToken: string;
  tmdbToken: string;
  omdbKey: string;
  googleBooksKey: string;
}

export interface CatalogKeysState {
  enabled: boolean;
  keys: CatalogByokKeys;
  updatedAt?: string;
  decryptFailed?: boolean;
}

export interface CatalogKeysRepository {
  getCatalogKeys(handle: string): Promise<CatalogKeysState>;
  saveCatalogKeys(handle: string, keys: CatalogByokKeys): Promise<{ ok: true; enabled: true; updatedAt: string }>;
  deleteCatalogKeys(handle: string): Promise<{ ok: true; enabled: false }>;
}

export const EMPTY_CATALOG_BYOK_KEYS: Readonly<CatalogByokKeys> = Object.freeze({
  bangumiToken: '',
  tmdbToken: '',
  omdbKey: '',
  googleBooksKey: '',
});

const MAX_KEY_LENGTH = 512;
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const KDF_SALT = Buffer.from('touched.page:catalog-byok:salt:v1', 'utf8');
const KDF_INFO = Buffer.from('touched.page:catalog-byok:aes-256-gcm:v1', 'utf8');
const DEV_FALLBACK_SECRET = 'touched-page-byok-dev-fallback-secret-do-not-use-in-production';

let ephemeralProductionSecret: Buffer | null = null;
let warnedMissingSecret = false;

export function emptyCatalogByokKeys(): CatalogByokKeys {
  return { bangumiToken: '', tmdbToken: '', omdbKey: '', googleBooksKey: '' };
}

export function validateCatalogByokInput(
  raw: unknown,
): { ok: true; keys: CatalogByokKeys } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'invalid_catalog_keys_payload' };
  }
  const obj = raw as Record<string, unknown>;
  const source =
    obj.keys && typeof obj.keys === 'object' && !Array.isArray(obj.keys)
      ? (obj.keys as Record<string, unknown>)
      : obj;

  const parseField = (primary: unknown, alias?: unknown): { ok: true; value: string } | { ok: false } => {
    const chosen = primary !== undefined ? primary : alias;
    if (chosen === undefined || chosen === null) return { ok: true, value: '' };
    if (typeof chosen !== 'string') return { ok: false };
    const trimmed = chosen.trim();
    if (trimmed.length > MAX_KEY_LENGTH || CONTROL_CHAR_RE.test(trimmed)) return { ok: false };
    return { ok: true, value: trimmed };
  };

  const bangumi = parseField(source.bangumiToken);
  const tmdb = parseField(source.tmdbToken, source.tmdbKey);
  const omdb = parseField(source.omdbKey);
  const googleBooks = parseField(source.googleBooksKey);
  if (!bangumi.ok || !tmdb.ok || !omdb.ok || !googleBooks.ok) {
    return { ok: false, error: 'invalid_catalog_key_value' };
  }
  return {
    ok: true,
    keys: {
      bangumiToken: bangumi.value,
      tmdbToken: tmdb.value,
      omdbKey: omdb.value,
      googleBooksKey: googleBooks.value,
    },
  };
}

export function sanitizeCatalogByokKeys(raw: unknown): CatalogByokKeys {
  const parsed = validateCatalogByokInput(raw);
  return parsed.ok ? parsed.keys : emptyCatalogByokKeys();
}

export interface CatalogByokCryptoOptions {
  /** Optional explicit secret override (tests). Takes precedence over env vars. */
  secret?: string;
  /** Optional fallback secret used only when env encryption secrets are unset (e.g., personal-node OWNER_KEY). */
  fallbackSecret?: string;
  /** Optional associated authenticated data (binds ciphertext to user ID / owner). */
  aad?: string;
}

function resolveKeyMaterial(opts?: CatalogByokCryptoOptions): Buffer {
  const configured =
    opts?.secret?.trim() ||
    process.env.TOUCHED_BYOK_ENCRYPTION_KEY?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    opts?.fallbackSecret?.trim();
  if (configured) {
    return Buffer.from(hkdfSync('sha256', Buffer.from(configured, 'utf8'), KDF_SALT, KDF_INFO, 32));
  }
  if (process.env.NODE_ENV !== 'production' || process.env.VITEST === 'true') {
    return Buffer.from(hkdfSync('sha256', Buffer.from(DEV_FALLBACK_SECRET, 'utf8'), KDF_SALT, KDF_INFO, 32));
  }
  if (!ephemeralProductionSecret) {
    if (!warnedMissingSecret) {
      warnedMissingSecret = true;
      console.warn(
        '[touched.page] TOUCHED_BYOK_ENCRYPTION_KEY and SESSION_SECRET are unset; using ephemeral key for catalog BYOK sync',
      );
    }
    ephemeralProductionSecret = randomBytes(32);
  }
  return Buffer.from(hkdfSync('sha256', ephemeralProductionSecret, KDF_SALT, KDF_INFO, 32));
}

export function encryptCatalogByokKeys(keys: CatalogByokKeys, opts?: CatalogByokCryptoOptions): string {
  const clean = sanitizeCatalogByokKeys(keys);
  const key = resolveKeyMaterial(opts);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  if (opts?.aad) {
    cipher.setAAD(Buffer.from(opts.aad, 'utf8'));
  }
  const plaintext = JSON.stringify({
    v: 1,
    bangumiToken: clean.bangumiToken,
    tmdbToken: clean.tmdbToken,
    omdbKey: clean.omdbKey,
    googleBooksKey: clean.googleBooksKey,
  });
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${ciphertext.toString('base64url')}`;
}

export function decryptCatalogByokKeys(
  encoded: string | null | undefined,
  opts?: CatalogByokCryptoOptions,
): CatalogByokKeys | null {
  if (!encoded || typeof encoded !== 'string') return null;
  const parts = encoded.trim().split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return null;
  try {
    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const ciphertext = Buffer.from(parts[3], 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) return null;
    const key = resolveKeyMaterial(opts);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    if (opts?.aad) {
      decipher.setAAD(Buffer.from(opts.aad, 'utf8'));
    }
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(plaintext) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) return null;
    const validated = validateCatalogByokInput(parsed);
    return validated.ok ? validated.keys : null;
  } catch (error) {
    console.warn('[touched.page] Catalog BYOK decryption failed:', error instanceof Error ? error.name : 'decrypt_error');
    return null;
  }
}
