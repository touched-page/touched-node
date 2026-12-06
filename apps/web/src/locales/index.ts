import { zhCN } from './zh-CN.js';
import { zhTW } from './zh-TW.js';
import { ja } from './ja.js';
import { ko } from './ko.js';
import { en } from './en.js';
import { AUTH_OAUTH_MESSAGES } from './auth-oauth.js';
import { SOURCES_MESSAGES } from './sources.js';
import { NOTES_MESSAGES } from './notes.js';
import { GROWTH_MESSAGES } from './growth.js';
import { WAVE2_MESSAGES } from './wave2.js';
import { ONBOARDING_MESSAGES } from './onboarding.js';
import { DISCOVERY_MESSAGES } from './discovery.js';
import { LIMITS_MESSAGES } from './limits.js';
import { SIDEBAR_MESSAGES } from './sidebar.js';
import { PWA_MESSAGES } from './pwa.js';
import { PROTOCOL_MESSAGES } from './protocol.js';
import { SETTINGS_NAV_MESSAGES } from './settings-nav.js';
import { SOCIAL_MESSAGES } from './social.js';
import { WAVE_B_MESSAGES } from './wave-b.js';
import { INFINITE_FEED_MESSAGES } from './infinite-feed.js';
import { NSFW_MESSAGES } from './nsfw.js';
import { GUARDRAILS_MESSAGES } from './guardrails.js';
import { TOPIC_PAGE_MESSAGES } from './topic-page.js';
import { ACCOUNT_ACTIONS_MESSAGES } from './account-actions.js';
import { CATALOG_MESSAGES } from './catalog.js';
import { WORK_EDIT_MERGE_MESSAGES } from './work-edit-merge.js';
import { INVITES_MESSAGES } from './invites.js';
import { WORK_EDITOR_MESSAGES } from './work-editor.js';
import { NOTIFICATIONS_MESSAGES } from './notifications.js';
import { POSTER_MESSAGES } from './poster.js';
import { LEGAL_MESSAGES } from './legal.js';
import { SPOILERS_STICKERS_MESSAGES } from './spoilers-stickers.js';
import { DOCS_WORKDB_MESSAGES } from './docs-workdb.js';
import { APP_CLIENT_MESSAGES } from './app-client.js';
import { STEAM_SCAN_MESSAGES } from './steam-scan.js';
import { SHELF_PICKER_MESSAGES } from './shelf-picker.js';
import { AUDIO_PREVIEW_MESSAGES } from './audio-preview.js';

const BASE_DICTIONARIES = {
  'zh-CN': { ...zhCN, ...AUTH_OAUTH_MESSAGES['zh-CN'], ...SOURCES_MESSAGES['zh-CN'], ...NOTES_MESSAGES['zh-CN'], ...GROWTH_MESSAGES['zh-CN'], ...WAVE2_MESSAGES['zh-CN'], ...ONBOARDING_MESSAGES['zh-CN'], ...DISCOVERY_MESSAGES['zh-CN'], ...LIMITS_MESSAGES['zh-CN'], ...SIDEBAR_MESSAGES['zh-CN'], ...PWA_MESSAGES['zh-CN'], ...PROTOCOL_MESSAGES['zh-CN'], ...SETTINGS_NAV_MESSAGES['zh-CN'], ...SOCIAL_MESSAGES['zh-CN'], ...WAVE_B_MESSAGES['zh-CN'], ...INFINITE_FEED_MESSAGES['zh-CN'], ...NSFW_MESSAGES['zh-CN'], ...GUARDRAILS_MESSAGES['zh-CN'], ...TOPIC_PAGE_MESSAGES['zh-CN'], ...ACCOUNT_ACTIONS_MESSAGES['zh-CN'], ...CATALOG_MESSAGES['zh-CN'] },
  'zh-TW': { ...zhTW, ...AUTH_OAUTH_MESSAGES['zh-TW'], ...SOURCES_MESSAGES['zh-TW'], ...NOTES_MESSAGES['zh-TW'], ...GROWTH_MESSAGES['zh-TW'], ...WAVE2_MESSAGES['zh-TW'], ...ONBOARDING_MESSAGES['zh-TW'], ...DISCOVERY_MESSAGES['zh-TW'], ...LIMITS_MESSAGES['zh-TW'], ...SIDEBAR_MESSAGES['zh-TW'], ...PWA_MESSAGES['zh-TW'], ...PROTOCOL_MESSAGES['zh-TW'], ...SETTINGS_NAV_MESSAGES['zh-TW'], ...SOCIAL_MESSAGES['zh-TW'], ...WAVE_B_MESSAGES['zh-TW'], ...INFINITE_FEED_MESSAGES['zh-TW'], ...NSFW_MESSAGES['zh-TW'], ...GUARDRAILS_MESSAGES['zh-TW'], ...TOPIC_PAGE_MESSAGES['zh-TW'], ...ACCOUNT_ACTIONS_MESSAGES['zh-TW'], ...CATALOG_MESSAGES['zh-TW'] },
  ja: { ...ja, ...AUTH_OAUTH_MESSAGES.ja, ...SOURCES_MESSAGES.ja, ...NOTES_MESSAGES.ja, ...GROWTH_MESSAGES.ja, ...WAVE2_MESSAGES.ja, ...ONBOARDING_MESSAGES.ja, ...DISCOVERY_MESSAGES.ja, ...LIMITS_MESSAGES.ja, ...SIDEBAR_MESSAGES.ja, ...PWA_MESSAGES.ja, ...PROTOCOL_MESSAGES.ja, ...SETTINGS_NAV_MESSAGES.ja, ...SOCIAL_MESSAGES.ja, ...WAVE_B_MESSAGES.ja, ...INFINITE_FEED_MESSAGES.ja, ...NSFW_MESSAGES.ja, ...GUARDRAILS_MESSAGES.ja, ...TOPIC_PAGE_MESSAGES.ja, ...ACCOUNT_ACTIONS_MESSAGES.ja, ...CATALOG_MESSAGES.ja },
  ko: { ...ko, ...AUTH_OAUTH_MESSAGES.ko, ...SOURCES_MESSAGES.ko, ...NOTES_MESSAGES.ko, ...GROWTH_MESSAGES.ko, ...WAVE2_MESSAGES.ko, ...ONBOARDING_MESSAGES.ko, ...DISCOVERY_MESSAGES.ko, ...LIMITS_MESSAGES.ko, ...SIDEBAR_MESSAGES.ko, ...PWA_MESSAGES.ko, ...PROTOCOL_MESSAGES.ko, ...SETTINGS_NAV_MESSAGES.ko, ...SOCIAL_MESSAGES.ko, ...WAVE_B_MESSAGES.ko, ...INFINITE_FEED_MESSAGES.ko, ...NSFW_MESSAGES.ko, ...GUARDRAILS_MESSAGES.ko, ...TOPIC_PAGE_MESSAGES.ko, ...ACCOUNT_ACTIONS_MESSAGES.ko, ...CATALOG_MESSAGES.ko },
  en: { ...en, ...AUTH_OAUTH_MESSAGES.en, ...SOURCES_MESSAGES.en, ...NOTES_MESSAGES.en, ...GROWTH_MESSAGES.en, ...WAVE2_MESSAGES.en, ...ONBOARDING_MESSAGES.en, ...DISCOVERY_MESSAGES.en, ...LIMITS_MESSAGES.en, ...SIDEBAR_MESSAGES.en, ...PWA_MESSAGES.en, ...PROTOCOL_MESSAGES.en, ...SETTINGS_NAV_MESSAGES.en, ...SOCIAL_MESSAGES.en, ...WAVE_B_MESSAGES.en, ...INFINITE_FEED_MESSAGES.en, ...NSFW_MESSAGES.en, ...GUARDRAILS_MESSAGES.en, ...TOPIC_PAGE_MESSAGES.en, ...ACCOUNT_ACTIONS_MESSAGES.en, ...CATALOG_MESSAGES.en },
} as const;
export const LOCALE_DICTIONARIES = {
  'zh-CN': { ...BASE_DICTIONARIES['zh-CN'], ...WORK_EDIT_MERGE_MESSAGES['zh-CN'], ...INVITES_MESSAGES['zh-CN'], ...WORK_EDITOR_MESSAGES['zh-CN'], ...NOTIFICATIONS_MESSAGES['zh-CN'], ...POSTER_MESSAGES['zh-CN'], ...LEGAL_MESSAGES['zh-CN'], ...SPOILERS_STICKERS_MESSAGES['zh-CN'], ...DOCS_WORKDB_MESSAGES['zh-CN'], ...APP_CLIENT_MESSAGES['zh-CN'], ...STEAM_SCAN_MESSAGES['zh-CN'], ...SHELF_PICKER_MESSAGES['zh-CN'], ...AUDIO_PREVIEW_MESSAGES['zh-CN'] },
  'zh-TW': { ...BASE_DICTIONARIES['zh-TW'], ...WORK_EDIT_MERGE_MESSAGES['zh-TW'], ...INVITES_MESSAGES['zh-TW'], ...WORK_EDITOR_MESSAGES['zh-TW'], ...NOTIFICATIONS_MESSAGES['zh-TW'], ...POSTER_MESSAGES['zh-TW'], ...LEGAL_MESSAGES['zh-TW'], ...SPOILERS_STICKERS_MESSAGES['zh-TW'], ...DOCS_WORKDB_MESSAGES['zh-TW'], ...APP_CLIENT_MESSAGES['zh-TW'], ...STEAM_SCAN_MESSAGES['zh-TW'], ...SHELF_PICKER_MESSAGES['zh-TW'], ...AUDIO_PREVIEW_MESSAGES['zh-TW'] },
  ja: { ...BASE_DICTIONARIES.ja, ...WORK_EDIT_MERGE_MESSAGES.ja, ...INVITES_MESSAGES.ja, ...WORK_EDITOR_MESSAGES.ja, ...NOTIFICATIONS_MESSAGES.ja, ...POSTER_MESSAGES.ja, ...LEGAL_MESSAGES.ja, ...SPOILERS_STICKERS_MESSAGES.ja, ...DOCS_WORKDB_MESSAGES.ja, ...APP_CLIENT_MESSAGES.ja, ...STEAM_SCAN_MESSAGES.ja, ...SHELF_PICKER_MESSAGES.ja, ...AUDIO_PREVIEW_MESSAGES.ja },
  ko: { ...BASE_DICTIONARIES.ko, ...WORK_EDIT_MERGE_MESSAGES.ko, ...INVITES_MESSAGES.ko, ...WORK_EDITOR_MESSAGES.ko, ...NOTIFICATIONS_MESSAGES.ko, ...POSTER_MESSAGES.ko, ...LEGAL_MESSAGES.ko, ...SPOILERS_STICKERS_MESSAGES.ko, ...DOCS_WORKDB_MESSAGES.ko, ...APP_CLIENT_MESSAGES.ko, ...STEAM_SCAN_MESSAGES.ko, ...SHELF_PICKER_MESSAGES.ko, ...AUDIO_PREVIEW_MESSAGES.ko },
  en: { ...BASE_DICTIONARIES.en, ...WORK_EDIT_MERGE_MESSAGES.en, ...INVITES_MESSAGES.en, ...WORK_EDITOR_MESSAGES.en, ...NOTIFICATIONS_MESSAGES.en, ...POSTER_MESSAGES.en, ...LEGAL_MESSAGES.en, ...SPOILERS_STICKERS_MESSAGES.en, ...DOCS_WORKDB_MESSAGES.en, ...APP_CLIENT_MESSAGES.en, ...STEAM_SCAN_MESSAGES.en, ...SHELF_PICKER_MESSAGES.en, ...AUDIO_PREVIEW_MESSAGES.en },
} as const;
export type LocaleKey = keyof typeof LOCALE_DICTIONARIES;
export type MessageKey = keyof (typeof LOCALE_DICTIONARIES)['zh-CN'];

const LOCALE_BOOK_QUOTES: ReadonlyArray<readonly [string, string]> = [
  ['《', '》'],
  ['『', '』'],
  ['〈', '〉'],
];

function isAlreadyBookQuoted(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 2) return false;
  for (const [open, close] of LOCALE_BOOK_QUOTES) {
    if (!trimmed.startsWith(open) || !trimmed.endsWith(close)) continue;
    let depth = 0;
    let closesEarly = false;
    for (let i = 0; i < trimmed.length; i += 1) {
      if (trimmed[i] === open) depth += 1;
      else if (trimmed[i] === close) {
        depth -= 1;
        if (depth === 0 && i < trimmed.length - 1) {
          closesEarly = true;
          break;
        }
      }
    }
    if (!closesEarly && depth === 0) return true;
  }
  return false;
}

export function translate(locale: string, key: MessageKey, params?: Record<string, string | number>): string {
  const dictionary = Object.hasOwn(LOCALE_DICTIONARIES, locale)
    ? LOCALE_DICTIONARIES[locale as LocaleKey]
    : LOCALE_DICTIONARIES['zh-CN'];
  return dictionary[key].replace(/([《『〈])?\{([^{}]+)\}([》』〉])?/g, (match, open: string | undefined, name: string, close: string | undefined) => {
    if (!params || !Object.hasOwn(params, name)) return match;
    const val = String(params[name]);
    if (open && close && isAlreadyBookQuoted(val)) return val;
    return `${open ?? ''}${val}${close ?? ''}`;
  });
}
