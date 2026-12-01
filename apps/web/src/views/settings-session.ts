import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';
import { currentPersonalNodeState, resolveLoginPath } from '../utils/auth-path.js';

export function renderSettingsSessionSection(handle: string, locale: string): string {
  const pn = currentPersonalNodeState();
  const copy: Record<string, [string, string, string]> = {
    en: ['Node access', 'Lock node', 'Local access'],
    ja: ['ノードへのアクセス', 'ロック', 'ローカルアクセス'],
    ko: ['노드 접근', '노드 잠그기', '로컬 접근'],
    'zh-TW': ['節點存取', '鎖定節點', '本機存取'],
  };
  const [nodeAccess, lock, localAccess] = copy[locale] ?? ['节点访问', '锁定节点', '本机访问'];
  const logout = (action: string, label: string) =>
    `<form method="POST" action="${action}"><button type="submit" class="tp-btn-outline tp-btn-danger" data-settings-logout-btn>${escapeHtml(label)}</button></form>`;
  const actions = pn
    ? (pn.hasOwnerKey ? logout('/unlock/logout', lock) : `<span class="tp-meta-status is-ok">${localAccess}</span>`)
    : `<a href="${resolveLoginPath()}" class="tp-btn-outline">${t('switchAccount')}</a>${logout('/api/auth/logout', t('logout'))}`;
  return `<section class="tp-settings-group tp-settings-session-group" data-settings-logout-section>
    <div class="tp-sec-bar"><h2 class="tp-sec-title">${escapeHtml(pn ? nodeAccess : t('wave2.accountSessionTitle'))}</h2></div>
    <div class="tp-setting-row tp-setting-row-last">
      <div class="tp-setting-label">${escapeHtml(pn ? nodeAccess : t('logout'))}</div>
      <div class="tp-setting-control">
        <div class="tp-settings-session-row">
          <span class="tp-meta-text">${escapeHtml(pn ? `@${handle}` : t('wave2.signedInSessionHint', { handle }))}</span>
          <div class="tp-settings-session-actions">${actions}</div>
        </div>
      </div>
    </div>
  </section>`;
}
