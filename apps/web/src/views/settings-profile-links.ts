import { escapeHtml } from '@touched/widgets';
import type { DemoUserStudy } from '../data.js';
import { t } from '../i18n.js';
import { URL_MAX } from '../utils/limits.js';

export function renderSettingsProfileExternalLinkRows(study: DemoUserStudy): string {
  const pubLbl = escapeHtml(t('settings.visibilityPublic'));
  const privLbl = escapeHtml(t('settings.visibilityPrivate'));
  const blogPub = Boolean(study.blogUrlPublic);
  const nodePub = Boolean(study.nodeUrlPublic);

  return `
        <div class="tp-setting-row">
          <div class="tp-setting-label">${t('profileBlog')}</div>
          <div class="tp-setting-control">
            <input name="blogUrl" type="url" maxlength="${URL_MAX}" value="${escapeHtml(study.blogUrl)}" placeholder="https://..." class="tp-input" aria-label="${t('profileBlog')}" />
            <label class="tp-consent-check" data-blog-public-toggle>
              <input type="hidden" name="blogUrlPublicPresent" value="1" />
              <input type="checkbox" name="blogUrlPublic" value="1" ${blogPub ? 'checked' : ''} data-label-public="${pubLbl}" data-label-private="${privLbl}" />
              <span class="tp-consent-switch" aria-hidden="true"></span>
              <span class="tp-consent-copy">${escapeHtml(t('settings.blogUrlPublicToggle'))}</span>
              <span class="tp-meta-status${blogPub ? ' is-ok' : ''}" data-blog-public-status>${blogPub ? pubLbl : privLbl}</span>
            </label>
          </div>
        </div>

        <div class="tp-setting-row" data-settings-node-url-row>
          <div class="tp-setting-label">${escapeHtml(t('settings.nodeUrlLabel'))}</div>
          <div class="tp-setting-control">
            <input name="nodeUrl" type="url" maxlength="${URL_MAX}" value="${escapeHtml(study.nodeUrl || '')}" placeholder="https://your-node.example/touched.json" class="tp-input" aria-label="${escapeHtml(t('settings.nodeUrlLabel'))}" autocomplete="off" spellcheck="false" />
            <label class="tp-consent-check" data-node-public-toggle>
              <input type="hidden" name="nodeUrlPublicPresent" value="1" />
              <input type="checkbox" name="nodeUrlPublic" value="1" ${nodePub ? 'checked' : ''} data-label-public="${pubLbl}" data-label-private="${privLbl}" />
              <span class="tp-consent-switch" aria-hidden="true"></span>
              <span class="tp-consent-copy">${escapeHtml(t('settings.nodeUrlPublicToggle'))}</span>
              <span class="tp-meta-status${nodePub ? ' is-ok' : ''}" data-node-public-status>${nodePub ? pubLbl : privLbl}</span>
            </label>
          </div>
        </div>`;
}
