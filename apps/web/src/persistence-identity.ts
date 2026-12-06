import type { WebPersistentState } from './persistence.js';
import type { DemoUserStudy } from './data.js';
import { validateAndNormalizeEmail, validateHandle } from './auth-utils.js';
import { t } from './i18n.js';
import { DISPLAY_NAME_MAX_WEIGHT, weightedTextLength } from './utils/limits.js';

export interface Registration {
  handle: string;
  displayName: string;
  email: string;
  authUserId: string;
}

export function registerWebStudy(
  state: WebPersistentState,
  input: Registration,
  seedStudy: (handle: string, name: string, languages: string[]) => DemoUserStudy,
  save: () => void,
) {
  const handleCheck = validateHandle(input.handle);
  const { normalizedEmail } = validateAndNormalizeEmail(input.email);
  if (!handleCheck.ok || Object.hasOwn(state.studiesByHandle, handleCheck.handle)) {
    throw new Error(handleCheck.ok || handleCheck.code !== 'reserved_handle' ? '空间地址无效或已被使用' : t('onboarding.err.reserved_handle'));
  }
  const handle = handleCheck.handle;
  const displayName = input.displayName.trim() || handle;
  if (weightedTextLength(displayName) > DISPLAY_NAME_MAX_WEIGHT) {
    throw new Error(t('limits.displayNameTooLong'));
  }
  const study = seedStudy(handle, displayName, ['zh']);
  Object.assign(study, { handle, displayName });
  state.studiesByHandle[handle] = study;
  state.profilesByHandle[handle] = {
    email: normalizedEmail,
    rssUrl: '',
    rssSyncMode: 'all',
    checkinDays: [],
    hasHighWeightOAuth: false,
    apiKeys: [],
    rssSyncLogs: [],
    authUserId: input.authUserId,
  };
  save();
  return study;
}
