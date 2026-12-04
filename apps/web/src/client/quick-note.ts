import type { ClientScriptConfig, ClientScriptParts } from './index.js';

export function renderQuickNoteScript(_config: ClientScriptConfig): ClientScriptParts {
  return {
    setup: '',
    clicks: {
      outside: '',
      quickNote: `      const clickableNote = e.target.closest('.tp-note-prose[data-note-href]');
      if (clickableNote && !e.target.closest('a, button, input, textarea, select, [data-spoiler-reveal]')) {
        const selText = window.getSelection ? window.getSelection().toString() : '';
        if (!selText) {
          const href = clickableNote.getAttribute('data-note-href');
          if (href) {
            if (typeof window.__tpSoftNavigate === 'function' && window.__tpSoftNav && window.__tpSoftNav.classifyRoute(href)) {
              void window.__tpSoftNavigate(href, { mode: 'push' });
            } else {
              window.location.assign(href);
            }
            return;
          }
        }
      }
`,
    },
    submit: '',
    after: '',
  };
}
