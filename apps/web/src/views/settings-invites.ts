import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';
import { formatEditorialDate } from '../utils/format-editorial.js';
import { INVITE_NOTE_MAX, type AdminInviteCodeItem } from '../utils/invite-codes.js';

const COPY_LINK_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

function renderInviteStatusPill(status: AdminInviteCodeItem['status']): string {
  if (status === 'active') {
    return `<span class="tp-meta-status is-ok" data-invite-status-pill="active">${escapeHtml(t('invite.adminActive'))}</span>`;
  }
  if (status === 'revoked') {
    return `<span class="tp-meta-status is-err" data-invite-status-pill="revoked">${escapeHtml(t('invite.adminRevoked'))}</span>`;
  }
  if (status === 'expired') {
    return `<span class="tp-meta-status" data-invite-status-pill="expired">${escapeHtml(t('invite.adminExpired'))}</span>`;
  }
  return `<span class="tp-meta-status" data-invite-status-pill="exhausted">${escapeHtml(t('invite.adminExhausted'))}</span>`;
}

function renderAdminInviteRow(invite: AdminInviteCodeItem, origin: string): string {
  const inviteUrl = `${origin.replace(/\/+$/, '')}/login?invite=${encodeURIComponent(invite.code)}`;
  const usageLabel = t('invite.adminUsedCount', { used: invite.usedCount, max: invite.maxUses });
  const expiryLabel = invite.expiresAt
    ? formatEditorialDate(invite.expiresAt)
    : t('invite.adminNeverExpires');
  const canCopy = invite.status === 'active';
  const canRevoke = invite.status !== 'revoked';
  return `<div class="tp-key-row tp-invite-row" data-admin-invite-row="${escapeHtml(invite.id)}" data-invite-status="${escapeHtml(invite.status)}">
    <div class="tp-key-meta">
      <code class="tp-key-prefix tp-invite-code-tag">${escapeHtml(invite.code)}</code>
      ${renderInviteStatusPill(invite.status)}
      <span class="tp-key-scopes" data-invite-usage>${escapeHtml(usageLabel)}</span>
      <span class="tp-key-date">${escapeHtml(expiryLabel)}</span>
      ${invite.note ? `<span class="tp-invite-note">${escapeHtml(invite.note)}</span>` : ''}
    </div>
    ${canCopy || canRevoke ? `<div class="tp-invite-row-actions">
      ${canCopy ? `<button type="button" class="tp-btn-outline tp-btn-sm tp-icon-btn" data-admin-invite-copy="${escapeHtml(inviteUrl)}" title="${escapeHtml(t('invite.adminCopyLink'))}" aria-label="${escapeHtml(t('invite.adminCopyLink'))}">${COPY_LINK_ICON_SVG}<span class="sr-only">${escapeHtml(t('invite.adminCopyLink'))}</span></button>` : ''}
      ${canRevoke ? `<button type="button" class="tp-btn-outline tp-btn-danger tp-btn-sm" data-admin-invite-revoke="${escapeHtml(invite.id)}">${escapeHtml(t('invite.adminRevokeBtn'))}</button>` : ''}
    </div>` : ''}
  </div>`;
}

export function renderSettingsInviteRedeemSection(initialCode = ''): string {
  return `<section class="tp-settings-group" id="settings-invite-redeem" data-settings-invite-redeem-section
    data-label-default="${escapeHtml(t('invite.redeemBtn'))}"
    data-label-busy="${escapeHtml(t('invite.redeemingBtn'))}"
    data-msg-success="${escapeHtml(t('invite.redeemSuccess'))}"
    data-msg-unlocked-short="${escapeHtml(t('settingsNav.unlockedShort'))}"
    data-msg-publishing-unlocked="${escapeHtml(t('publishingUnlocked'))}"
    data-err-invalid="${escapeHtml(t('invite.errInvalid'))}"
    data-err-not-found="${escapeHtml(t('invite.errNotFound'))}"
    data-err-revoked="${escapeHtml(t('invite.errRevoked'))}"
    data-err-expired="${escapeHtml(t('invite.errExpired'))}"
    data-err-exhausted="${escapeHtml(t('invite.errExhausted'))}"
    data-err-failed="${escapeHtml(t('invite.errFailed'))}">
    <div class="tp-sec-bar">
      <h2 class="tp-sec-title">${escapeHtml(t('invite.redeemTitle'))}</h2>
    </div>
    <div class="tp-setting-row tp-setting-row-last">
      <div class="tp-setting-label">${escapeHtml(t('invite.redeemLabel'))}</div>
      <div class="tp-setting-control" data-invite-redeem-body>
        <form class="tp-inline-input-group tp-invite-redeem-form" data-invite-redeem-form novalidate>
          <input type="text" name="code" maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${escapeHtml(initialCode)}" placeholder="${escapeHtml(t('invite.redeemPlaceholder'))}" aria-label="${escapeHtml(t('invite.redeemLabel'))}" class="tp-input tp-invite-code-input" data-invite-redeem-input />
          <button type="submit" class="tp-btn-solid" data-invite-redeem-submit>${escapeHtml(t('invite.redeemBtn'))}</button>
        </form>
        <p class="tp-protocol-import-status" data-invite-redeem-status role="status" hidden></p>
      </div>
    </div>
  </section>`;
}

export function renderSettingsAdminInvitesSection(opts: {
  invites: AdminInviteCodeItem[];
  origin: string;
}): string {
  const { invites, origin } = opts;
  const visibleInvites = invites.filter(inv => inv.revokedAt == null && inv.status !== 'revoked');
  const cleanOrigin = origin.replace(/\/+$/, '');
  const usesOptions = [1, 5, 10] as const;
  const expiryOptions = [
    ['7', t('invite.adminExpiry7d')],
    ['30', t('invite.adminExpiry30d')],
    ['', t('invite.adminExpiryNever')],
  ] as const;

  return `<section class="tp-settings-group" id="settings-admin-invites" data-settings-admin-invites-section
    data-origin="${escapeHtml(cleanOrigin)}"
    data-label-default="${escapeHtml(t('invite.adminGenerateBtn'))}"
    data-label-busy="${escapeHtml(t('invite.adminGeneratingBtn'))}"
    data-label-copy="${escapeHtml(t('invite.adminCopyLink'))}"
    data-label-copied="${escapeHtml(t('invite.adminLinkCopied'))}"
    data-label-copy-failed="${escapeHtml(t('invite.adminCopyFailed'))}"
    data-label-revoke="${escapeHtml(t('invite.adminRevokeBtn'))}"
    data-label-revoked="${escapeHtml(t('invite.adminRevoked'))}"
    data-label-active="${escapeHtml(t('invite.adminActive'))}"
    data-label-never="${escapeHtml(t('invite.adminNeverExpires'))}"
    data-label-used-tpl="${escapeHtml(t('invite.adminUsedCount'))}"
    data-msg-created="${escapeHtml(t('invite.adminCreatedToast'))}"
    data-msg-revoked="${escapeHtml(t('invite.adminRevokedToast'))}"
    data-msg-failed="${escapeHtml(t('invite.adminActionFailed'))}">
    <div class="tp-sec-bar">
      <h2 class="tp-sec-title">${escapeHtml(t('invite.adminSectionTitle'))}</h2>
    </div>
    <div class="tp-setting-row">
      <div class="tp-setting-label">${escapeHtml(t('invite.adminCreateLabel'))}</div>
      <div class="tp-setting-control">
        <form class="tp-admin-invite-form" data-admin-invite-form novalidate>
          <div class="tp-admin-invite-controls">
            <div class="tp-admin-invite-group">
              <span class="tp-admin-invite-sublabel">${escapeHtml(t('invite.adminMaxUsesLabel'))}</span>
              <div class="tp-nsfw-segmented" role="group" aria-label="${escapeHtml(t('invite.adminMaxUsesLabel'))}">
                ${usesOptions.map(count => `<button type="button" class="tp-nsfw-seg-btn${count === 1 ? ' is-active' : ''}" data-admin-invite-uses="${count}" aria-pressed="${count === 1 ? 'true' : 'false'}">${escapeHtml(t('invite.adminUsesOption', { count }))}</button>`).join('')}
              </div>
              <input type="hidden" name="maxUses" value="1" data-admin-invite-uses-input />
            </div>
            <div class="tp-admin-invite-group">
              <span class="tp-admin-invite-sublabel">${escapeHtml(t('invite.adminExpiryLabel'))}</span>
              <div class="tp-nsfw-segmented" role="group" aria-label="${escapeHtml(t('invite.adminExpiryLabel'))}">
                ${expiryOptions.map(([val, label]) => `<button type="button" class="tp-nsfw-seg-btn${val === '7' ? ' is-active' : ''}" data-admin-invite-expiry="${val}" aria-pressed="${val === '7' ? 'true' : 'false'}">${escapeHtml(label)}</button>`).join('')}
              </div>
              <input type="hidden" name="expiresInDays" value="7" data-admin-invite-expiry-input />
            </div>
          </div>
          <div class="tp-inline-input-group tp-admin-invite-submit-row">
            <input type="text" name="note" maxlength="${INVITE_NOTE_MAX}" placeholder="${escapeHtml(t('invite.adminNotePlaceholder'))}" aria-label="${escapeHtml(t('invite.adminNoteLabel'))}" class="tp-input" data-admin-invite-note-input />
            <button type="submit" class="tp-btn-solid" data-admin-invite-submit>${escapeHtml(t('invite.adminGenerateBtn'))}</button>
          </div>
        </form>
      </div>
    </div>
    <div class="tp-setting-row tp-setting-row-last">
      <div class="tp-setting-label">${escapeHtml(t('invite.adminListLabel'))}</div>
      <div class="tp-setting-control">
        <div class="tp-key-list tp-invite-list" data-admin-invite-list>
          ${visibleInvites.map(inv => renderAdminInviteRow(inv, cleanOrigin)).join('')}
        </div>
        <p class="tp-meta-text" data-admin-invite-empty${visibleInvites.length > 0 ? ' hidden' : ''}>${escapeHtml(t('invite.adminEmpty'))}</p>
      </div>
    </div>
  </section>`;
}
