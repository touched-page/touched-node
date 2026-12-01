import type { WebPersistentState } from './persistence.js';
import type { DemoUserStudy } from './data.js';
import { validateAndNormalizeEmail } from './auth-utils.js';
import { t } from './i18n.js';
import { codePointLength, DISPLAY_NAME_MAX } from './utils/limits.js';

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
  const handle = input.handle.replace(/^@/, '').toLowerCase();
  const { normalizedEmail } = validateAndNormalizeEmail(input.email);
  if (!/^[a-z0-9_][a-z0-9_-]{1,29}$/.test(handle) || Object.hasOwn(state.studiesByHandle, handle)) {
    throw new Error('空间地址无效或已被使用');
  }
  const displayName = input.displayName.trim() || handle;
  if (codePointLength(displayName) > DISPLAY_NAME_MAX) {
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
