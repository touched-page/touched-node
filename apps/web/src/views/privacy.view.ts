import { escapeHtml } from '@touched/widgets';
import { t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import { resolveConfiguredContactEmail } from './guidelines.view.js';

export interface PrivacyViewModel {
  display: RenderDisplayContext;
  contactEmail?: string;
}

const BACK_ARROW_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';

const SETTINGS_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';

export function renderPrivacyPage(vm: PrivacyViewModel): string {
  return withDisplayContext(vm.display, () => {
    const email = resolveConfiguredContactEmail(vm.contactEmail);
    const hasViewer = Boolean(vm.display.viewer);

    const listSection = (id: string, titleKey: Parameters<typeof t>[0], itemKeys: [Parameters<typeof t>[0], Parameters<typeof t>[0]]) => `
          <section class="tp-guidelines-section" aria-labelledby="${id}">
            <h2 id="${id}" class="tp-guidelines-sec-title">${escapeHtml(t(titleKey))}</h2>
            <ul class="tp-guidelines-list">
              <li>${escapeHtml(t(itemKeys[0]))}</li>
              <li>${escapeHtml(t(itemKeys[1]))}</li>
            </ul>
          </section>`;

    const bodyHtml = `
      <div class="tp-guidelines-shell" data-privacy-page>
        <div class="tp-guidelines-topbar">
          <a href="/" class="tp-guidelines-back">${BACK_ARROW_SVG}<span>${escapeHtml(t('guardrails.backToDiscover'))}</span></a>
          ${hasViewer ? `<a href="/settings" class="tp-guidelines-back">${SETTINGS_SVG}<span>${escapeHtml(t('guardrails.openSettings'))}</span></a>` : ''}
        </div>

        <header class="tp-guidelines-hero">
          <h1 class="tp-guidelines-title">${escapeHtml(t('legal.privacyTitle'))}</h1>
          <p class="tp-guidelines-lead">${escapeHtml(t('legal.privacyLead'))}</p>
        </header>

        <article class="tp-guidelines-card">
          ${listSection('priv-sec-1', 'legal.sec1Title', ['legal.sec1Item1', 'legal.sec1Item2'])}
          ${listSection('priv-sec-2', 'legal.sec2Title', ['legal.sec2Item1', 'legal.sec2Item2'])}
          ${listSection('priv-sec-3', 'legal.sec3Title', ['legal.sec3Item1', 'legal.sec3Item2'])}
          ${listSection('priv-sec-4', 'legal.sec4Title', ['legal.sec4Item1', 'legal.sec4Item2'])}
          ${listSection('priv-sec-5', 'legal.sec5Title', ['legal.sec5Item1', 'legal.sec5Item2'])}
          <section class="tp-guidelines-section" aria-labelledby="priv-sec-6">
            <h2 id="priv-sec-6" class="tp-guidelines-sec-title">${escapeHtml(t('legal.sec6Title'))}</h2>
            <div class="tp-guidelines-contact-row">
              <span class="tp-guidelines-contact-label">${escapeHtml(t('legal.sec6ContactLabel'))}</span>
              <a href="mailto:${escapeHtml(email)}" class="tp-guidelines-contact-email" data-contact-email>${escapeHtml(email)}</a>
            </div>
            <p class="tp-guidelines-note">${escapeHtml(t('legal.sec6EmailHint'))}</p>
          </section>
        </article>
      </div>
    `;

    return renderPageLayout({
      title: t('legal.privacyTitle'),
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
    });
  });
}
