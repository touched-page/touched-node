import {
  evaluateOAuthAccountHighWeight,
  evaluatePublicPublishEligibility,
  getHandleChangeCooldown,
  HANDLE_CHANGE_COOLDOWN_MS,
  validateHandle,
} from './auth-utils.js';
import { isEmailAuthAllowed, isSelfHostMode } from './utils/self-host.js';
import type { WebPersistentState } from './persistence.js';

export interface UnbindOAuthInput {
  provider: string;
  providerAccountId?: string;
}

export type UnbindOAuthResult =
  | {
      ok: true;
      provider: string;
      remainingAuthMethods: number;
      hasHighWeightOAuth: boolean;
      trustLevel: number;
      canPublishPublicly: boolean;
    }
  | {
      ok: false;
      status: 400 | 404 | 409;
      code: 'invalid_provider' | 'user_not_found' | 'oauth_account_not_found' | 'cannot_unbind_last_auth_method';
      error: string;
    };

export type ChangeHandleResult =
  | {
      ok: true;
      oldHandle: string;
      handle: string;
      handleChangedAt: string;
      nextChangeAt: string;
    }
  | {
      ok: false;
      status: 400 | 404 | 409 | 429;
      code: 'invalid_handle' | 'reserved_handle' | 'handle_unchanged' | 'user_not_found' | 'handle_taken' | 'handle_cooldown';
      error: string;
      nextChangeAt?: string;
      remainingMs?: number;
      remainingDays?: number;
    };

export type DeleteAccountResult =
  | { ok: true }
  | {
      ok: false;
      status: 400 | 404;
      code: 'confirm_handle_mismatch' | 'user_not_found';
      error: string;
    };

export function unbindMemoryOAuthAccount(
  state: WebPersistentState,
  handle: string,
  input: UnbindOAuthInput,
  save: () => void,
): UnbindOAuthResult {
  const provider = (input.provider || '').trim().toLowerCase();
  if (!provider || provider === 'credential') {
    return { ok: false, status: 400, code: 'invalid_provider', error: 'invalid_provider' };
  }
  const study = state.studiesByHandle[handle];
  const profile = state.profilesByHandle[handle];
  if (!study || !profile) {
    return { ok: false, status: 404, code: 'user_not_found', error: 'user_not_found' };
  }
  const accounts = profile.oauthAccounts ?? [];
  const matched = accounts.filter(
    acc =>
      acc.provider.toLowerCase() === provider &&
      (!input.providerAccountId || acc.providerAccountId === input.providerAccountId),
  );
  if (matched.length === 0) {
    return { ok: false, status: 404, code: 'oauth_account_not_found', error: 'oauth_account_not_found' };
  }
  const matchedSet = new Set(matched);
  const remainingOAuth = accounts.filter(acc => !matchedSet.has(acc));
  const hasPasswordLogin = isEmailAuthAllowed() && Boolean(profile.hasPasswordCredential);
  const remainingAuthMethods = remainingOAuth.length + (hasPasswordLogin ? 1 : 0);
  if (remainingAuthMethods < 1) {
    return {
      ok: false,
      status: 409,
      code: 'cannot_unbind_last_auth_method',
      error: 'cannot_unbind_last_auth_method',
    };
  }
  profile.oauthAccounts = remainingOAuth;
  const evals = remainingOAuth.map(acc => evaluateOAuthAccountHighWeight(acc));
  const nextHighWeight = evals.some(e => e.highWeight);
  const linuxdoLevels = evals.map(e => e.linuxdoTrustLevel).filter((lvl): lvl is number => lvl !== null);
  const nextTrustLevel = linuxdoLevels.length > 0 ? Math.max(...linuxdoLevels) : 0;
  const checkinCount = Math.max(profile.checkinDays.length, profile.checkinDaysCount ?? 0);
  const nextCanPublish =
    isSelfHostMode() ||
    evaluatePublicPublishEligibility({
      checkinDaysCount: checkinCount,
      hasHighWeightOAuth: nextHighWeight,
      verifiedBlogDomain: Boolean(study.domainVerified),
      invitedUnlock: Boolean(profile.invitedUnlock),
    });
  profile.hasHighWeightOAuth = nextHighWeight;
  profile.canPublishPublicly = nextCanPublish;
  save();
  return {
    ok: true,
    provider,
    remainingAuthMethods,
    hasHighWeightOAuth: nextHighWeight,
    trustLevel: nextTrustLevel,
    canPublishPublicly: nextCanPublish,
  };
}

export function changeMemoryHandle(
  state: WebPersistentState,
  currentHandle: string,
  rawNewHandle: unknown,
  save: () => void,
  now = new Date(),
): ChangeHandleResult {
  const check = validateHandle(rawNewHandle);
  if (!check.ok) {
    return { ok: false, status: 400, code: check.code, error: check.code };
  }
  const newHandle = check.handle;
  const study = state.studiesByHandle[currentHandle];
  const profile = state.profilesByHandle[currentHandle];
  if (!study || !profile) {
    return { ok: false, status: 404, code: 'user_not_found', error: 'user_not_found' };
  }
  if (currentHandle.toLowerCase() === newHandle) {
    return { ok: false, status: 400, code: 'handle_unchanged', error: 'handle_unchanged' };
  }
  const cooldown = getHandleChangeCooldown(profile.handleChangedAt, now.getTime());
  if (cooldown.inCooldown) {
    return {
      ok: false,
      status: 429,
      code: 'handle_cooldown',
      error: 'handle_cooldown',
      nextChangeAt: cooldown.nextChangeAt!,
      remainingMs: cooldown.remainingMs,
      remainingDays: cooldown.remainingDays,
    };
  }
  const conflict = Object.keys(state.studiesByHandle).some(
    h => h !== currentHandle && h.toLowerCase() === newHandle,
  );
  if (conflict) {
    return { ok: false, status: 409, code: 'handle_taken', error: 'handle_taken' };
  }

  delete state.studiesByHandle[currentHandle];
  delete state.profilesByHandle[currentHandle];
  study.handle = newHandle;
  profile.handleChangedAt = now.toISOString();
  state.studiesByHandle[newHandle] = study;
  state.profilesByHandle[newHandle] = profile;

  for (const session of Object.values(state.sessionsByToken)) {
    if (session.handle === currentHandle) session.handle = newHandle;
  }
  for (const otherStudy of Object.values(state.studiesByHandle)) {
    otherStudy.followingHandles = otherStudy.followingHandles.map(h => (h === currentHandle ? newHandle : h));
    for (const art of otherStudy.articles) {
      if (art.userHandle === currentHandle) art.userHandle = newHandle;
      for (const comment of art.comments ?? []) {
        if (comment.authorHandle === currentHandle) comment.authorHandle = newHandle;
      }
    }
    for (const fp of otherStudy.footprints) {
      if (fp.userHandle === currentHandle) fp.userHandle = newHandle;
    }
  }
  for (const work of Object.values(state.works)) {
    for (const art of work.articles) {
      if (art.userHandle === currentHandle) art.userHandle = newHandle;
      for (const comment of art.comments ?? []) {
        if (comment.authorHandle === currentHandle) comment.authorHandle = newHandle;
      }
    }
    for (const fp of work.impressions) {
      if (fp.userHandle === currentHandle) fp.userHandle = newHandle;
    }
  }
  for (const fp of state.discoverImpressions) {
    if (fp.userHandle === currentHandle) fp.userHandle = newHandle;
  }
  if (state.personalizationByHandle && Object.hasOwn(state.personalizationByHandle, currentHandle)) {
    state.personalizationByHandle[newHandle] = state.personalizationByHandle[currentHandle];
    delete state.personalizationByHandle[currentHandle];
  }
  if (state.nsfwModeByHandle && Object.hasOwn(state.nsfwModeByHandle, currentHandle)) {
    state.nsfwModeByHandle[newHandle] = state.nsfwModeByHandle[currentHandle];
    delete state.nsfwModeByHandle[currentHandle];
  }
  if (state.defaultWorkVisibilityByHandle && Object.hasOwn(state.defaultWorkVisibilityByHandle, currentHandle)) {
    state.defaultWorkVisibilityByHandle[newHandle] = state.defaultWorkVisibilityByHandle[currentHandle];
    delete state.defaultWorkVisibilityByHandle[currentHandle];
  }
  if (state.mutesByHandle && Object.hasOwn(state.mutesByHandle, currentHandle)) {
    state.mutesByHandle[newHandle] = state.mutesByHandle[currentHandle];
    delete state.mutesByHandle[currentHandle];
  }
  if (state.catalogKeysByHandle && Object.hasOwn(state.catalogKeysByHandle, currentHandle)) {
    state.catalogKeysByHandle[newHandle] = state.catalogKeysByHandle[currentHandle];
    delete state.catalogKeysByHandle[currentHandle];
  }
  save();
  return {
    ok: true,
    oldHandle: currentHandle,
    handle: newHandle,
    handleChangedAt: now.toISOString(),
    nextChangeAt: new Date(now.getTime() + HANDLE_CHANGE_COOLDOWN_MS).toISOString(),
  };
}

export function deleteMemoryAccount(
  state: WebPersistentState,
  currentHandle: string,
  confirmHandle: unknown,
  save: () => void,
): DeleteAccountResult {
  const study = state.studiesByHandle[currentHandle];
  const profile = state.profilesByHandle[currentHandle];
  if (!study || !profile) {
    return { ok: false, status: 404, code: 'user_not_found', error: 'user_not_found' };
  }
  const normalizedConfirm = String(confirmHandle ?? '').trim().replace(/^@+/, '').toLowerCase();
  if (!normalizedConfirm || normalizedConfirm !== currentHandle.toLowerCase()) {
    return { ok: false, status: 400, code: 'confirm_handle_mismatch', error: 'confirm_handle_mismatch' };
  }

  delete state.studiesByHandle[currentHandle];
  delete state.profilesByHandle[currentHandle];
  for (const [token, session] of Object.entries(state.sessionsByToken)) {
    if (session.handle === currentHandle) delete state.sessionsByToken[token];
  }
  const ownArticleIds = new Set(study.articles.map(a => a.id));
  for (const otherStudy of Object.values(state.studiesByHandle)) {
    otherStudy.followingHandles = otherStudy.followingHandles.filter(h => h !== currentHandle);
    for (const art of otherStudy.articles) {
      for (const comment of art.comments ?? []) {
        if (comment.authorHandle === currentHandle) {
          comment.authorHandle = 'deleted';
          comment.authorName = '';
          comment.isGuest = true;
          comment.isDeletedAuthor = true;
        }
      }
    }
  }
  for (const work of Object.values(state.works)) {
    work.impressions = work.impressions.filter(fp => fp.userHandle !== currentHandle);
    work.articles = work.articles.filter(art => art.userHandle !== currentHandle && !ownArticleIds.has(art.id));
    for (const art of work.articles) {
      for (const comment of art.comments ?? []) {
        if (comment.authorHandle === currentHandle) {
          comment.authorHandle = 'deleted';
          comment.authorName = '';
          comment.isGuest = true;
          comment.isDeletedAuthor = true;
        }
      }
    }
  }
  state.discoverImpressions = state.discoverImpressions.filter(fp => fp.userHandle !== currentHandle);
  if (state.reviewLikes) {
    for (const [key, list] of Object.entries(state.reviewLikes)) {
      state.reviewLikes[key] = list.filter(h => h !== currentHandle);
    }
  }
  if (state.articleLikes) {
    for (const artId of ownArticleIds) delete state.articleLikes[artId];
    for (const [key, list] of Object.entries(state.articleLikes)) {
      state.articleLikes[key] = list.filter(h => h !== currentHandle);
    }
  }
  delete state.personalizationByHandle?.[currentHandle];
  delete state.nsfwModeByHandle?.[currentHandle];
  delete state.defaultWorkVisibilityByHandle?.[currentHandle];
  delete state.catalogKeysByHandle?.[currentHandle];
  delete state.mutesByHandle?.[currentHandle];
  if (state.mutesByHandle) {
    for (const [h, list] of Object.entries(state.mutesByHandle)) {
      state.mutesByHandle[h] = list.filter(m => !(m.targetType === 'user' && m.targetHandle === currentHandle));
    }
  }
  delete state.notificationsByHandle?.[currentHandle];
  save();
  return { ok: true };
}
