import { WORK_CARD_STYLES } from '@touched/widgets';
import { TOKENS_CSS, RATING_OVERRIDES_CSS } from './tokens.js';
import { NAV_CSS } from './nav.js';
import { PROFILE_CSS } from './profile.js';
import { WORKBENCH_CSS } from './workbench.js';
import { TIERMAKER_CSS, SHARE_CSS } from './tiermaker.js';
import { PAGE_CSS, DISCOVER_CSS, POSTER_CSS, CONTROLS_CSS, CONTENT_CSS } from './content.js';
import { ONBOARDING_CSS } from './onboarding.js';
import { DISCOVERY_CSS } from './discovery.js';
import { WORK_REVIEWS_CSS } from './work-reviews.js';
import { DISCOVER_STEAM_CSS } from './discover-steam.js';
import { DISCOVER_INFINITE_CSS } from './discover-infinite.js';
import { EXTERNAL_NODES_CSS } from './external-nodes.js';
import { PWA_CSS } from './pwa.js';
import { OVERLAYS_CSS } from './overlays.js';
import { NSFW_CSS } from './nsfw.js';
import { GUARDRAILS_CSS } from './guardrails.js';
import { TOPIC_PAGE_CSS } from './topic-page.js';
import { SETTINGS_MOBILE_CSS } from './settings-mobile.js';
import { SETTINGS_ACCOUNT_CONTROLS_CSS } from './settings-account-controls.js';
import { SETTINGS_APP_CSS } from './settings-app.js';
import { SETTINGS_AVATAR_PICKER_CSS } from './settings-avatar-picker.js';
import { SOFT_NAV_CSS } from './soft-nav.js';
import { WORKS_SEARCH_CSS } from './works-search.js';
import { STEAM_SCAN_CSS } from './steam-scan.js';
import { SHELF_PICKER_CSS } from './shelf-picker.js';
import { WORK_EDITOR_UNIFIED_CSS } from './work-editor-unified.js';
import { NOTIFICATIONS_CSS } from './notifications.js';
import { MOBILE_BORDERLESS_STREAMS_CSS } from './mobile-borderless-streams.js';
import { APP_WINDOW_CHROME_CSS } from './app-window-chrome.js';
import { AUDIO_PREVIEW_CSS } from './audio-preview.js';

// Preserve the original cascade, especially responsive and widget overrides.
export const GLOBAL_STUDY_CSS = [
  TOKENS_CSS,
  NAV_CSS,
  PAGE_CSS,
  WORKBENCH_CSS,
  PROFILE_CSS,
  DISCOVER_CSS,
  TIERMAKER_CSS,
  POSTER_CSS,
  CONTROLS_CSS,
  SHARE_CSS,
  CONTENT_CSS,
  WORK_CARD_STYLES,
  ONBOARDING_CSS,
  DISCOVERY_CSS,
  WORK_REVIEWS_CSS,
  DISCOVER_STEAM_CSS,
  DISCOVER_INFINITE_CSS,
  EXTERNAL_NODES_CSS,
  PWA_CSS,
  OVERLAYS_CSS,
  NSFW_CSS,
  GUARDRAILS_CSS,
  TOPIC_PAGE_CSS,
  SETTINGS_MOBILE_CSS,
  SETTINGS_ACCOUNT_CONTROLS_CSS,
  SETTINGS_APP_CSS,
  SETTINGS_AVATAR_PICKER_CSS,
  SOFT_NAV_CSS,
  WORKS_SEARCH_CSS,
  STEAM_SCAN_CSS,
  SHELF_PICKER_CSS,
  WORK_EDITOR_UNIFIED_CSS,
  NOTIFICATIONS_CSS,
  MOBILE_BORDERLESS_STREAMS_CSS,
  APP_WINDOW_CHROME_CSS,
  AUDIO_PREVIEW_CSS,
  RATING_OVERRIDES_CSS,
].join('');
