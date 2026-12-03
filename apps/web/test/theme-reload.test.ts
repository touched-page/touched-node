import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { WORK_CARD_STYLES } from '@touched/widgets';
import { createWebApp, GLOBAL_STUDY_CSS, renderPageLayout } from '../src/index.js';
import { renderOfflinePage } from '../src/views/pwa-offline.view.js';
import { createBlogTemplateApp } from '../src/single-tenant/app.js';

function bootWindow(html: string, opts: { url?: string; prefersLight?: boolean; storedTheme?: string } = {}) {
  const win = new Window({ url: opts.url ?? 'http://localhost/' });
  if (opts.storedTheme !== undefined) {
    win.localStorage.setItem('tp-theme', opts.storedTheme);
  }
  const prefersLight = Boolean(opts.prefersLight);
  Object.defineProperty(win, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: light') ? prefersLight : !prefersLight,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Light Theme Reload & Anti-Mixed-State Hardening', () => {
  it('1. SSR emits light theme attributes, color-scheme meta & selected option when tp_theme=light cookie or ?theme=light is present', async () => {
    const app = createWebApp({ allowLiveFetch: false, seedDemo: true });

    const cookieRes = await app.request('http://localhost/', {
      headers: { cookie: 'tp_theme=light; tp_hl=zh-CN' },
    });
    expect(cookieRes.status).toBe(200);
    const cookieHtml = await cookieRes.text();
    expect(cookieHtml).toContain('data-theme="light" data-theme-mode="light"');
    expect(cookieHtml).toContain('style="color-scheme:only light;"');
    expect(cookieHtml).toContain('<meta name="color-scheme" content="only light" id="tp-color-scheme-meta" />');
    expect(cookieHtml).toContain('<meta name="theme-color" content="#F4F5F8" id="tp-theme-color-meta" />');
    expect(cookieHtml).toContain('<option value="light" selected>');

    const queryRes = await app.request('http://localhost/?theme=light&hl=zh-CN');
    expect(queryRes.status).toBe(200);
    expect(queryRes.headers.get('set-cookie')).toContain('tp_theme=light');
    const queryHtml = await queryRes.text();
    expect(queryHtml).toContain('data-theme="light" data-theme-mode="light"');
  });

  it('2. Early theme bootstrap <script> executes BEFORE stylesheet in layout, offline page, and single-tenant pages', async () => {
    const html = renderPageLayout({ title: 'Discover', bodyHtml: '<p>Hi</p>' });
    const firstScriptIdx = html.indexOf('<script>');
    const firstStyleIdx = html.indexOf('<link rel="stylesheet" href="/assets/app.');
    expect(firstScriptIdx).toBeGreaterThan(-1);
    expect(firstStyleIdx).toBeGreaterThan(firstScriptIdx);

    const offlineHtml = renderOfflinePage('zh-CN');
    expect(offlineHtml.indexOf('<script>')).toBeLessThan(offlineHtml.indexOf('<style>'));
    expect(offlineHtml).toContain('id="tp-color-scheme-meta"');
    expect(offlineHtml).toContain('color-scheme: only light;');

    const blogApp = createBlogTemplateApp({
      space: {
        user: { handle: 'lin', displayName: '林', bio: '' },
        works: [],
        states: [],
        articles: [],
        topics: [],
        topicItems: [],
        sourceRefs: [],
        articleWorkLinks: [],
      },
    });
    const stRes = await blogApp.request('http://localhost/');
    const stHtml = await stRes.text();
    expect(stHtml.indexOf('<script>')).toBeLessThan(stHtml.indexOf('<style>'));
    expect(stHtml).toContain('id="tp-color-scheme-meta"');
    expect(stHtml).toContain('color-scheme: only light;');
  });

  it('3. Early bootstrap & applyThemeMode preserve Light mode on reload under OS dark mode and handle system/dark switches', () => {
    const html = renderPageLayout({
      title: 'Test',
      bodyHtml: '<button type="button" data-theme-toggle><span data-theme-label></span></button>',
    });

    // Reload with tp-theme="light" while OS prefers-color-scheme is DARK
    const session = bootWindow(html, { prefersLight: false, storedTheme: 'light' });
    try {
      const root = session.doc.documentElement;
      expect(root.getAttribute('data-theme')).toBe('light');
      expect(root.getAttribute('data-theme-mode')).toBe('light');
      expect(root.style.colorScheme).toBe('only light');
      expect(session.doc.getElementById('tp-color-scheme-meta')?.getAttribute('content')).toBe('only light');
      expect(session.doc.getElementById('tp-theme-color-meta')?.getAttribute('content')).toBe('#F4F5F8');

      // Switch to system while OS is dark -> effective dark, mode system
      const sel = session.doc.querySelector('[data-theme-select]') as HTMLSelectElement;
      expect(sel.value).toBe('light');
      sel.value = 'system';
      sel.dispatchEvent(new session.win.Event('change', { bubbles: true }));
      expect(root.getAttribute('data-theme-mode')).toBe('system');
      expect(root.getAttribute('data-theme')).toBe('dark');
      expect(root.style.colorScheme).toBe('dark');
      expect(session.doc.getElementById('tp-color-scheme-meta')?.getAttribute('content')).toBe('dark');
      expect(session.win.localStorage.getItem('tp-theme')).toBe('system');

      // Clicking [data-theme-toggle] from system(dark) MUST update BOTH data-theme AND data-theme-mode to light
      const toggleBtn = session.doc.querySelector('[data-theme-toggle]') as HTMLButtonElement;
      toggleBtn.click();
      expect(root.getAttribute('data-theme')).toBe('light');
      expect(root.getAttribute('data-theme-mode')).toBe('light');
      expect(root.style.colorScheme).toBe('only light');
      expect(session.doc.getElementById('tp-color-scheme-meta')?.getAttribute('content')).toBe('only light');
      expect(session.win.localStorage.getItem('tp-theme')).toBe('light');
      expect(sel.value).toBe('light');

      // Toggle again -> dark & dark
      toggleBtn.click();
      expect(root.getAttribute('data-theme')).toBe('dark');
      expect(root.getAttribute('data-theme-mode')).toBe('dark');
      expect(root.style.colorScheme).toBe('dark');
      expect(session.win.localStorage.getItem('tp-theme')).toBe('dark');
    } finally {
      session.close();
    }

    // Reload with tp-theme="system" under OS prefers-color-scheme: light -> resolves to light
    const sysLight = bootWindow(html, { prefersLight: true, storedTheme: 'system' });
    try {
      expect(sysLight.doc.documentElement.getAttribute('data-theme')).toBe('light');
      expect(sysLight.doc.documentElement.getAttribute('data-theme-mode')).toBe('system');
      expect(sysLight.doc.documentElement.style.colorScheme).toBe('only light');
    } finally {
      sysLight.close();
    }
  });

  it('4. GLOBAL_STUDY_CSS & WORK_CARD_STYLES enforce color-scheme and cover all previously leaking light-mode selectors', () => {
    let depth = 0;
    let minDepth = 0;
    for (let i = 0; i < GLOBAL_STUDY_CSS.length; i += 1) {
      const ch = GLOBAL_STUDY_CSS[i];
      if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth < minDepth) minDepth = depth;
      }
    }
    expect(depth).toBe(0);
    expect(minDepth).toBe(0);

    expect(GLOBAL_STUDY_CSS).toContain('color-scheme: dark;');
    expect(GLOBAL_STUDY_CSS).toContain('color-scheme: only light;');
    expect(WORK_CARD_STYLES).toContain('color-scheme: only light;');

    const requiredLightSelectors = [
      'html[data-theme="light"] .pn-hero-banner {',
      'html[data-theme="light"] .pn-hero-banner .pn-hero-shade {',
      'html[data-theme="light"] .pn-hero-banner .pn-btn-glass {',
      'html[data-theme="light"] .np-ruby-badge[data-tier="ready"]',
      'html[data-theme="light"] .poster-badge-tr[data-tier="ready"]',
      'html[data-theme="light"] .emby-poster-frame {',
      'html[data-theme="light"] .pn-hero-banner .pn-stage-collect-btn[data-collected="true"]',
      'html[data-theme="light"] .header-space-tabs {',
      'html[data-theme="light"] .np-avatar-ring .np-avatar-fallback',
      'html[data-theme="light"] .pn-modal-dialog::backdrop',
      'html[data-theme="light"] .tp-add-work-dialog::backdrop',
      'html[data-theme="light"] .tp-tm-toast',
      'html[data-theme="light"] .tp-tm-quick-popover',
      'html[data-theme="light"] .pn-topic-count-pill',
    ];
    for (const selector of requiredLightSelectors) {
      expect(GLOBAL_STUDY_CSS).toContain(selector);
    }
    expect(GLOBAL_STUDY_CSS).not.toMatch(
      /html\[data-theme="light"\]\s+\.pn-hero-banner\s+\.pn-stage-collect-btn\[data-collected="true"\]\s*\{[^}]*#A7F3D0/i,
    );
    // Light mode rose glow must only apply to tier 5, never bleed onto base .np-ruby-badge / ready / archive / tier 2
    expect(GLOBAL_STUDY_CSS).not.toMatch(
      /html\[data-theme="light"\]\s+\.np-ruby-badge\s*\{[^}]*225,\s*29,\s*72/i,
    );
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .np-ruby-badge { box-shadow: none; }');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .np-ruby-badge[data-tier="5"] { box-shadow: 0 2px 8px rgba(225, 29, 72, 0.25); }');
    expect(GLOBAL_STUDY_CSS).toMatch(
      /html\[data-theme="light"\]\s+\.np-ruby-badge\[data-tier="ready"\]\s*\{[^}]*box-shadow:\s*none/i,
    );
    expect(GLOBAL_STUDY_CSS).toMatch(
      /html\[data-theme="light"\]\s+#pn-edit-tier-preview\[data-tier="ready"\]\s*\{[^}]*box-shadow:\s*none/i,
    );
  });
});
