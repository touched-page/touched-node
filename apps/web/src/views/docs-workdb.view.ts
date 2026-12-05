import { escapeHtml } from '@touched/widgets';
import { t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import type { DocsWorkdbMessageKey } from '../locales/docs-workdb.js';

export interface DocsWorkdbViewModel {
  display: RenderDisplayContext;
}

const BACK_ARROW_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';

const GUIDELINES_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>';

interface DocsWorkdbSectionSpec {
  id: 'personal-edits' | 'shared-accuracy' | 'multi-platform' | 'safe-split';
  titleKey: DocsWorkdbMessageKey;
  itemKeys: ReadonlyArray<DocsWorkdbMessageKey>;
}

const SECTIONS: ReadonlyArray<DocsWorkdbSectionSpec> = [
  {
    id: 'personal-edits',
    titleKey: 'docsWorkdb.sec1Title',
    itemKeys: ['docsWorkdb.sec1Item1', 'docsWorkdb.sec1Item2', 'docsWorkdb.sec1Item3'],
  },
  {
    id: 'shared-accuracy',
    titleKey: 'docsWorkdb.sec2Title',
    itemKeys: ['docsWorkdb.sec2Item1', 'docsWorkdb.sec2Item2', 'docsWorkdb.sec2Item3'],
  },
  {
    id: 'multi-platform',
    titleKey: 'docsWorkdb.sec3Title',
    itemKeys: ['docsWorkdb.sec3Item1', 'docsWorkdb.sec3Item2', 'docsWorkdb.sec3Item3'],
  },
  {
    id: 'safe-split',
    titleKey: 'docsWorkdb.sec4Title',
    itemKeys: ['docsWorkdb.sec4Item1', 'docsWorkdb.sec4Item2', 'docsWorkdb.sec4Item3'],
  },
];

export function renderDocsWorkdbPage(vm: DocsWorkdbViewModel): string {
  return withDisplayContext(vm.display, () => {
    const sectionsHtml = SECTIONS.map(
      sec => `
          <section id="${sec.id}" class="tp-guidelines-section" data-docs-section="${sec.id}" aria-labelledby="workdb-h-${sec.id}">
            <h2 id="workdb-h-${sec.id}" class="tp-guidelines-sec-title">${escapeHtml(t(sec.titleKey))}</h2>
            <ul class="tp-guidelines-list">
              ${sec.itemKeys.map(key => `<li>${escapeHtml(t(key))}</li>`).join('\n              ')}
            </ul>
          </section>`,
    ).join('');

    const bodyHtml = `
      <div class="tp-guidelines-shell" data-docs-workdb-page>
        <div class="tp-guidelines-topbar">
          <a href="/" class="tp-guidelines-back" data-docs-back-discover>${BACK_ARROW_SVG}<span>${escapeHtml(t('guardrails.backToDiscover'))}</span></a>
          <a href="/guidelines" class="tp-guidelines-back" data-docs-open-guidelines>${GUIDELINES_SVG}<span>${escapeHtml(t('guardrails.footerLink'))}</span></a>
        </div>

        <header class="tp-guidelines-hero">
          <h1 class="tp-guidelines-title">${escapeHtml(t('docsWorkdb.title'))}</h1>
          <p class="tp-guidelines-lead">${escapeHtml(t('docsWorkdb.lead'))}</p>
        </header>

        <article class="tp-guidelines-card">
          ${sectionsHtml}
          <div class="tp-guidelines-contact-row" data-docs-workdb-links style="margin-top:1.15rem;margin-bottom:0;">
            <span class="tp-guidelines-contact-label">${escapeHtml(t('docsWorkdb.relatedLabel'))}</span>
            <a href="/guidelines" class="tp-guidelines-contact-email">${escapeHtml(t('docsWorkdb.linkGuidelines'))}</a>
            <span class="tp-site-footer-sep" aria-hidden="true">·</span>
            <a href="/guidelines#publish-unlock" class="tp-guidelines-contact-email">${escapeHtml(t('docsWorkdb.linkUnlock'))}</a>
            <span class="tp-site-footer-sep" aria-hidden="true">·</span>
            <a href="/docs" target="_blank" rel="noopener noreferrer" class="tp-guidelines-contact-email">${escapeHtml(t('guardrails.docsLink'))}</a>
          </div>
        </article>
      </div>
    `;

    return renderPageLayout({
      title: t('docsWorkdb.title'),
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
    });
  });
}
