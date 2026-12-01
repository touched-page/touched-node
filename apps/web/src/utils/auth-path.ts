import { AsyncLocalStorage } from 'node:async_hooks';

export interface PersonalNodeLayoutState {
  hasOwnerKey: boolean;
  ownerHandle: string;
  cloudLinked?: boolean;
  siteTitle?: string | null;
}

export const personalNodeContext = new AsyncLocalStorage<PersonalNodeLayoutState | null>();

export function currentPersonalNodeState(
  override?: PersonalNodeLayoutState | null,
): PersonalNodeLayoutState | null {
  return override !== undefined ? override : (personalNodeContext.getStore() ?? null);
}

export function resolveLoginPath(override?: PersonalNodeLayoutState | null): '/login' | '/unlock' {
  return currentPersonalNodeState(override) ? '/unlock' : '/login';
}

export function sanitizeSafeRelativePath(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return '';
  }
  return trimmed;
}

export function buildLoginHref(
  returnTo?: string | null,
  override?: PersonalNodeLayoutState | null,
): string {
  const base = resolveLoginPath(override);
  const safeReturnTo = sanitizeSafeRelativePath(returnTo);
  return safeReturnTo ? `${base}?returnTo=${encodeURIComponent(safeReturnTo)}` : base;
}
