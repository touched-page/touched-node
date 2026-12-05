import { escapeHtml } from '@touched/widgets';
import { getPublishUnlockThresholds } from '@touched/shared';
import { t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import { resolveConfiguredContactEmail, resolveConfiguredFeedbackUrl } from '../utils/feedback-links.js';

export { resolveConfiguredContactEmail, resolveConfiguredFeedbackUrl };

export interface GuidelinesViewModel {
  display: RenderDisplayContext;
  contactEmail?: string;
  feedbackUrl?: string;
}

const BACK_ARROW_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';

const SETTINGS_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';

export function renderGuidelinesPage(vm: GuidelinesViewModel): string {
  return withDisplayContext(vm.display, () => {
    const email = resolveConfiguredContactEmail(vm.contactEmail);
    const feedbackUrl = resolveConfiguredFeedbackUrl(vm.feedbackUrl);
    const hasViewer = Boolean(vm.display.viewer);
    const thresholds = getPublishUnlockThresholds();

    const bodyHtml = `
      <div class="tp-guidelines-shell" data-guidelines-page>
        <div class="tp-guidelines-topbar">
          <a href="/" class="tp-guidelines-back">${BACK_ARROW_SVG}<span>${escapeHtml(t('guardrails.backToDiscover'))}</span></a>
          ${hasViewer ? `<a href="/settings" class="tp-guidelines-back">${SETTINGS_SVG}<span>${escapeHtml(t('guardrails.openSettings'))}</span></a>` : ''}
        </div>

        <header class="tp-guidelines-hero">
          <h1 class="tp-guidelines-title">${escapeHtml(t('guardrails.pageTitle'))}</h1>
          <p class="tp-guidelines-lead">${escapeHtml(t('guardrails.pageLead'))}</p>
        </header>

        <article class="tp-guidelines-card">
          <section class="tp-guidelines-section" aria-labelledby="gl-sec-1">
            <h2 id="gl-sec-1" class="tp-guidelines-sec-title">${escapeHtml(t('guardrails.sec1Title'))}</h2>
            <ul class="tp-guidelines-list">
              <li>${escapeHtml(t('guardrails.sec1Item1'))}</li>
              <li>${escapeHtml(t('guardrails.sec1Item2'))}</li>
              <li>${escapeHtml(t('guardrails.sec1Item3'))}</li>
            </ul>
          </section>

          <section class="tp-guidelines-section" aria-labelledby="gl-sec-2">
            <h2 id="gl-sec-2" class="tp-guidelines-sec-title">${escapeHtml(t('guardrails.sec2Title'))}</h2>
            <ul class="tp-guidelines-list">
              <li>${escapeHtml(t('guardrails.sec2Item1'))}</li>
              <li>${escapeHtml(t('guardrails.sec2Item2'))}</li>
              <li>${escapeHtml(t('guardrails.sec2Item3'))}</li>
            </ul>
          </section>

          <section class="tp-guidelines-section" aria-labelledby="gl-sec-3">
            <h2 id="gl-sec-3" class="tp-guidelines-sec-title">${escapeHtml(t('guardrails.sec3Title'))}</h2>
            <ul class="tp-guidelines-list">
              <li>${escapeHtml(t('guardrails.sec3Item1'))}</li>
              <li>${escapeHtml(t('guardrails.sec3Item2'))}</li>
              <li>${escapeHtml(t('guardrails.sec3Item3'))}</li>
            </ul>
          </section>

          <section class="tp-guidelines-section" aria-labelledby="gl-sec-4">
            <h2 id="gl-sec-4" class="tp-guidelines-sec-title">${escapeHtml(t('guardrails.sec4Title'))}</h2>
            <div class="tp-guidelines-contact-row">
              <span class="tp-guidelines-contact-label">${escapeHtml(t('guardrails.sec4IssuesLabel'))}</span>
              <a href="${escapeHtml(feedbackUrl)}" target="_blank" rel="noopener noreferrer" class="tp-guidelines-contact-email" data-feedback-issues-link>${escapeHtml(feedbackUrl.replace(/^https?:\/\//i, ''))}</a>
            </div>
            <div class="tp-guidelines-contact-row">
              <span class="tp-guidelines-contact-label">${escapeHtml(t('guardrails.sec4ContactLabel'))}</span>
              <a href="mailto:${escapeHtml(email)}" class="tp-guidelines-contact-email" data-contact-email>${escapeHtml(email)}</a>
            </div>
            <p class="tp-guidelines-note">${escapeHtml(t('guardrails.sec4InAppHint'))}</p>
            <p class="tp-guidelines-note">${escapeHtml(t('guardrails.sec4IssuesHint'))}</p>
            <p class="tp-guidelines-note">${escapeHtml(t('guardrails.sec4EmailHint'))}</p>
          </section>

          <section id="publish-unlock" class="tp-guidelines-section" aria-labelledby="gl-sec-publish-unlock" style="scroll-margin-top:5rem;">
            <h2 id="gl-sec-publish-unlock" class="tp-guidelines-sec-title">${escapeHtml(t('publishUnlock.faqTitle'))}</h2>
            <p class="tp-guidelines-note">${escapeHtml(t('publishUnlock.faqIntro'))}</p>
            <ul class="tp-guidelines-list">
              <li>${escapeHtml(t('publishUnlock.faqWayInvite'))}</li>
              <li>${escapeHtml(t('publishUnlock.faqWayLinuxdo', { tl: thresholds.linuxdoMinTrustLevel }))}</li>
              <li>${escapeHtml(t('publishUnlock.faqWayGithub', { days: thresholds.githubMinAgeDays }))}</li>
              <li>${escapeHtml(t('publishUnlock.faqWayCheckin', { days: thresholds.activeDaysRequired }))}</li>
            </ul>
            <p class="tp-guidelines-note">${escapeHtml(t('docsWorkdb.guidelinesCrossLinkPrefix'))}<a href="/docs/community-workdb" class="tp-guidelines-contact-email" data-guidelines-workdb-guide-link>${escapeHtml(t('docsWorkdb.guidelinesCrossLinkLabel'))}</a></p>
          </section>
        </article>
      </div>
    `;

    return renderPageLayout({
      title: t('guardrails.pageTitle'),
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
    });
  });
}
