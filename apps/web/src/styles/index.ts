import { WORK_CARD_STYLES } from '@touched/widgets';
import { TOKENS_CSS, RATING_OVERRIDES_CSS } from './tokens.js';
import { NAV_CSS } from './nav.js';
import { PROFILE_CSS } from './profile.js';
import { WORKBENCH_CSS } from './workbench.js';
import { TIERMAKER_CSS, SHARE_CSS } from './tiermaker.js';
import { PAGE_CSS, DISCOVER_CSS, POSTER_CSS, CONTROLS_CSS, CONTENT_CSS } from './content.js';
import { WAVE2_CSS } from './wave2.js';
import { ONBOARDING_CSS } from './onboarding.js';
import { DISCOVERY_CSS } from './discovery.js';
import { DISCOVER_STEAM_CSS } from './discover-steam.js';
import { DISCOVER_INFINITE_CSS } from './discover-infinite.js';
import { EXTERNAL_NODES_CSS } from './external-nodes.js';
import { PWA_CSS } from './pwa.js';
import { OVERLAYS_CSS } from './overlays.js';
import { WAVE_B_CSS } from './wave-b.js';
import { NSFW_CSS } from './nsfw.js';
import { GUARDRAILS_CSS } from './guardrails.js';
import { TOPIC_PAGE_CSS } from './topic-page.js';
import { SETTINGS_MOBILE_CSS } from './settings-mobile.js';
import { SETTINGS_ACCOUNT_CONTROLS_CSS } from './settings-account-controls.js';
import { WAVE_A_CSS } from './wave-a.js';
import { SOFT_NAV_CSS } from './soft-nav.js';
import { WAVE_D_CATALOG_CSS } from './wave-d-catalog.js';
import { WORK_EDITOR_UNIFIED_CSS } from './work-editor-unified.js';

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
  WAVE2_CSS,
  ONBOARDING_CSS,
  DISCOVERY_CSS,
  DISCOVER_STEAM_CSS,
  DISCOVER_INFINITE_CSS,
  EXTERNAL_NODES_CSS,
  PWA_CSS,
  OVERLAYS_CSS,
  WAVE_B_CSS,
  NSFW_CSS,
  GUARDRAILS_CSS,
  TOPIC_PAGE_CSS,
  SETTINGS_MOBILE_CSS,
  SETTINGS_ACCOUNT_CONTROLS_CSS,
  WAVE_A_CSS,
  SOFT_NAV_CSS,
  WAVE_D_CATALOG_CSS,
  WORK_EDITOR_UNIFIED_CSS,
  RATING_OVERRIDES_CSS
].join('');
