export const DEFAULT_FEEDBACK_URL = 'https://github.com/touched-page/touched-node/issues';
export const DEFAULT_CONTACT_EMAIL = 'abuse@touched.page';

export function resolveConfiguredFeedbackUrl(override?: string): string {
  const raw = (override ?? process.env.TOUCHED_FEEDBACK_URL ?? '').trim();
  if (!raw) return DEFAULT_FEEDBACK_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch (error) {
    console.warn('[touched.page] Invalid TOUCHED_FEEDBACK_URL ignored:', error instanceof Error ? error.name : 'url_error');
  }
  return DEFAULT_FEEDBACK_URL;
}

export function resolveConfiguredContactEmail(override?: string): string {
  const raw = (override ?? process.env.TOUCHED_CONTACT_EMAIL ?? '').trim();
  return raw || DEFAULT_CONTACT_EMAIL;
}
