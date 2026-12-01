import { randomBytes } from 'node:crypto';

/** Unambiguous lowercase Base32-style alphabet (omits 0, 1, i, l, o). */
export const SHORT_ID_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
export const SHORT_ID_LENGTH = 8;
export const SHORT_ID_RE = /^[23456789abcdefghjkmnpqrstuvwxyz]{8}$/;

/** Generate a cryptographically random unambiguous 8-char lowercase short ID without modulo bias. */
export function generateShortId(length = SHORT_ID_LENGTH): string {
  const alphabetLen = SHORT_ID_ALPHABET.length;
  const maxValidByte = Math.floor(256 / alphabetLen) * alphabetLen;
  let result = '';
  while (result.length < length) {
    const buf = randomBytes(Math.max(16, (length - result.length) * 2));
    for (let i = 0; i < buf.length && result.length < length; i++) {
      const byte = buf[i];
      if (byte < maxValidByte) {
        result += SHORT_ID_ALPHABET[byte % alphabetLen];
      }
    }
  }
  return result;
}

export function isShortId(value: string): boolean {
  return SHORT_ID_RE.test(value);
}

/**
 * Execute an insert callback with a freshly generated short ID, retrying on slug collision.
 * Works safely both with `.onConflictDoNothing({ target: table.slug }).returning()` (returns `undefined`
 * without aborting an outer PostgreSQL transaction) and with direct inserts throwing PG `23505`.
 */
export async function insertWithUniqueShortId<T>(
  attempt: (slug: string) => Promise<T | undefined>,
  maxRetries = 8,
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    const slug = generateShortId();
    try {
      const created = await attempt(slug);
      if (created !== undefined) return created;
    } catch (error) {
      const code =
        (error as { code?: string; cause?: { code?: string } })?.code ??
        (error as { cause?: { code?: string } })?.cause?.code;
      const msg = error instanceof Error ? error.message : String(error);
      if (code === '23505' && /slug/i.test(msg)) continue;
      throw error;
    }
  }
  throw new Error('Failed to generate unique short ID after retries');
}
