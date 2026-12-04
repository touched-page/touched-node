export {
  VERIFIED_IMAGE_HOSTS,
  isVerifiedImageHostUrl,
  normalizeKnownHdCoverUrl,
  sanitizeGlobalCoverUrl,
} from '@touched/shared';

export function isStrictPublicCustomCoverAllowlistEnabled(
  env?: Record<string, string | undefined>,
): boolean {
  const source = env ?? (typeof process !== 'undefined' ? process.env : undefined);
  return source?.STRICT_PUBLIC_CUSTOM_COVER_ALLOWLIST === 'true';
}
