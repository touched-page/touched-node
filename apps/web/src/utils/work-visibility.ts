export type DefaultWorkVisibility = 'public' | 'private';

export const VALID_DEFAULT_WORK_VISIBILITIES: readonly DefaultWorkVisibility[] = ['public', 'private'];

export function normalizeDefaultWorkVisibility(raw?: unknown): DefaultWorkVisibility {
  return raw === 'private' ? 'private' : 'public';
}

export function parseDefaultWorkVisibilityStrict(raw: unknown): DefaultWorkVisibility | null {
  return raw === 'public' || raw === 'private' ? raw : null;
}
