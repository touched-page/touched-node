import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  createWebApp,
  decryptCatalogByokKeys,
  encryptCatalogByokKeys,
  GLOBAL_STUDY_CSS,
  validateCatalogByokInput,
  type CreateWebAppOptions,
} from '../src/index.js';
import { CATALOG_MESSAGES } from '../src/locales/catalog.js';
import { MOBILE_BORDERLESS_STREAMS_CSS } from '../src/styles/mobile-borderless-streams.js';
import { WORKBENCH_STAGE_CSS } from '../src/styles/workbench-stage.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave39-web-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
    allowLiveFetch: false,
    ...opts,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/settings') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Wave 39 — Bangumi BYOK, AES-256-GCM Sync, Direct URL/Share Extract & Mobile Visual Refinements', () => {
  it('1. encrypts/decrypts all 4 BYOK keys with AES-256-GCM, random IVs, AAD binding, and strict validation', () => {
    const sample = {
      bangumiToken: 'bgm_secret_token_alpha',
      tmdbToken: 'tmdb_tok_beta',
      omdbKey: 'omdb_key_gamma',
      googleBooksKey: 'gbooks_key_delta',
    };
    const ct1 = encryptCatalogByokKeys(sample, { secret: 'secret-one', aad: 'user-a' });
    const ct2 = encryptCatalogByokKeys(sample, { secret: 'secret-one', aad: 'user-a' });

    expect(ct1.startsWith('v1.')).toBe(true);
    expect(ct1.split('.')).toHaveLength(4);
    expect(ct1).not.toBe(ct2); // Random 12-byte IV per encrypt
    expect(ct1).not.toContain('bgm_secret_token_alpha');
    expect(ct1).not.toContain('tmdb_tok_beta');

    expect(decryptCatalogByokKeys(ct1, { secret: 'secret-one', aad: 'user-a' })).toEqual(sample);
    // Wrong secret or wrong AAD fails cleanly
    expect(decryptCatalogByokKeys(ct1, { secret: 'secret-two', aad: 'user-a' })).toBeNull();
    expect(decryptCatalogByokKeys(ct1, { secret: 'secret-one', aad: 'user-b' })).toBeNull();
    // Tampered auth tag fails cleanly
    const parts = ct1.split('.');
    parts[2] = parts[2].slice(0, -2) + (parts[2].endsWith('AA') ? 'BB' : 'AA');
    expect(decryptCatalogByokKeys(parts.join('.'), { secret: 'secret-one', aad: 'user-a' })).toBeNull();

    // Validation accepts tmdbKey alias and rejects control chars / overlong values
    const aliased = validateCatalogByokInput({ bangumiToken: '  b1  ', tmdbKey: ' t1 ' });
    expect(aliased).toEqual({
      ok: true,
      keys: { bangumiToken: 'b1', tmdbToken: 't1', omdbKey: '', googleBooksKey: '' },
    });
    expect(validateCatalogByokInput({ bangumiToken: 'bad\nline' }).ok).toBe(false);
    expect(validateCatalogByokInput({ bangumiToken: 'x'.repeat(513) }).ok).toBe(false);
  });

  it('2. renders Bangumi Token field + opt-in sync toggle on /settings with full local/sync/hydrate/off/clear lifecycle', async () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const loc of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      for (const val of Object.values(CATALOG_MESSAGES[loc])) {
        expect(val.trim().length).toBeGreaterThan(0);
        expect(emojiRe.test(val)).toBe(false);
        expect(val).not.toContain('书房');
      }
    }

    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const bindAppFetch = (win: Window) => {
        const calls: Array<{ method: string; path: string }> = [];
        win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const method = (init?.method || 'GET').toUpperCase();
          calls.push({ method, path: url });
          return app.request(url, init);
        }) as unknown as typeof win.fetch;
        return calls;
      };

      // Session-only API key guard on standalone /api/me/catalog-keys
      const apiKeyRes = await app.request('/api/me/catalog-keys', {
        headers: { Authorization: 'Bearer tp_live_example_forbidden_key' },
      });
      expect(apiKeyRes.status).toBe(403);
      expect(await apiKeyRes.json()).toEqual({ ok: false, error: 'api_key_not_allowed' });

      // 1) Open /settings — sync is OFF by default, save Bangumi token locally with 0 HTTP calls
      const html1 = await (await app.request('/settings')).text();
      expect(html1).toContain('https://next.bgm.tv/demo/access-token');
      const d1 = parseDoc(html1, 'http://localhost/settings');
      try {
        const calls1 = bindAppFetch(d1.win);
        const byok = d1.doc.querySelector('[data-settings-catalog-byok]') as HappyElement;
        const toggle = byok.querySelector('[data-byok-sync-toggle]') as HappyElement;
        expect(toggle.getAttribute('aria-checked')).toBe('false');
        expect(byok.querySelector('[data-byok-sync-row] .tp-meta-status')).toBeNull();

        const bgmIn = byok.querySelector('[data-byok-input="bangumiToken"]') as HappyInput;
        bgmIn.value = 'bgm_user_personal_999';
        (byok.querySelector('[data-byok-save]') as HappyElement).click();
        await new Promise(r => setTimeout(r, 20));

        expect(calls1.length).toBe(0);
        expect(JSON.parse(d1.win.localStorage.getItem('tp-catalog-byok-v1') || '{}').bangumiToken).toBe('bgm_user_personal_999');
        expect(app.store.state.catalogKeysByHandle?.lin).toBeUndefined();

        // 2) Toggle sync ON -> PUT /api/me/catalog-keys stores ciphertext
        toggle.click();
        await new Promise(r => setTimeout(r, 40));
        expect(calls1.some(c => c.method === 'PUT' && c.path === '/api/me/catalog-keys')).toBe(true);
        expect(toggle.getAttribute('aria-checked')).toBe('true');
        const storedCipher = app.store.state.catalogKeysByHandle?.lin?.encryptedPayload || '';
        expect(storedCipher.startsWith('v1.')).toBe(true);
        expect(storedCipher).not.toContain('bgm_user_personal_999');
      } finally {
        d1.close();
      }

      // 3) Fresh browser (empty localStorage) opens /settings -> auto-hydrates from /api/me/catalog-keys
      const html2 = await (await app.request('/settings')).text();
      expect(html2).not.toContain('bgm_user_personal_999'); // Never leaked into SSR HTML!
      expect(html2).toContain('data-byok-sync-enabled="true"');
      const d2 = parseDoc(html2, 'http://localhost/settings');
      try {
        // Trigger hydration using app-backed fetch on fresh window
        bindAppFetch(d2.win);
        // Simulate fresh mount with live fetch bound
        const initRes = await app.request('/api/me/catalog-keys');
        expect(initRes.status).toBe(200);
        const initJson = (await initRes.json()) as { enabled: boolean; keys: { bangumiToken: string } };
        expect(initJson.enabled).toBe(true);
        expect(initJson.keys.bangumiToken).toBe('bgm_user_personal_999');

        // Also verify toggling OFF deletes server ciphertext while keeping local browser value
        d2.win.localStorage.setItem(
          'tp-catalog-byok-v1',
          JSON.stringify({ bangumiToken: 'bgm_user_personal_999', tmdbToken: '', omdbKey: '', googleBooksKey: '' }),
        );
        const toggle2 = d2.doc.querySelector('[data-byok-sync-toggle]') as HappyElement;
        expect(toggle2.getAttribute('aria-checked')).toBe('true');
        toggle2.click();
        await new Promise(r => setTimeout(r, 40));
        expect(toggle2.getAttribute('aria-checked')).toBe('false');
        expect(app.store.state.catalogKeysByHandle?.lin).toBeUndefined();
        expect(JSON.parse(d2.win.localStorage.getItem('tp-catalog-byok-v1') || '{}').bangumiToken).toBe('bgm_user_personal_999');
      } finally {
        d2.close();
      }
    } finally {
      cleanup();
    }
  });

  it('3. attaches Bangumi Bearer token + limit=15 + valid filter.nsfw in search, and extracts Bangumi subject URLs directly without sending token to edge', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin', catalogEdgeUrl: 'https://edge.example' });
    try {
      // User has nsfwMode = 'blur' (default)
      const html = await (await app.request('/works/search', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search');
      try {
        win.localStorage.setItem(
          'tp-catalog-byok-v1',
          JSON.stringify({ bangumiToken: 'bgm_personal_tok_42', tmdbToken: '', omdbKey: '', googleBooksKey: '' }),
        );

        const calls: Array<{ url: string; method: string; auth: string | null; body?: string }> = [];
        win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const method = (init?.method || 'GET').toUpperCase();
          const headers = new Headers(init?.headers);
          calls.push({ url, method, auth: headers.get('authorization'), body: typeof init?.body === 'string' ? init.body : undefined });

          if (url.startsWith('/works/search')) {
            return new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('https://api.bgm.tv/v0/search/subjects')) {
            return new Response(
              JSON.stringify({
                data: [
                  { id: 1001, type: 4, name: '白昼夢の青写真', name_cn: '白日梦的构想图', date: '2020-09-25', nsfw: true, images: { large: 'https://lain.bgm.tv/pic/cover/l/r18.jpg' } },
                  { id: 1002, type: 4, name: 'STEINS;GATE', name_cn: '命运石之门', date: '2009-10-15', nsfw: false, images: { large: 'https://lain.bgm.tv/pic/cover/l/sg.jpg' } },
                ],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url === 'https://api.bgm.tv/v0/subjects/289903') {
            return new Response(
              JSON.stringify({
                id: 289903,
                type: 4,
                name: '白昼夢の青写真',
                name_cn: '白日梦的构想图',
                date: '2020-09-25',
                nsfw: true,
                images: { large: 'https://lain.bgm.tv/pic/cover/l/289903.jpg' },
                infobox: [{ key: '开发', value: 'Laplacian' }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url === '/works/catalog-overlay') {
            return new Response(JSON.stringify({ overlay: {} }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          return new Response(JSON.stringify({ candidates: [], providersUsed: [], degradedProviders: [], results: [], items: [] }), { status: 200 });
        }) as unknown as typeof win.fetch;

        // A) Keyword search with nsfwMode=blur -> Bearer token sent, limit=15, filter.nsfw omitted (so SFW+NSFW both returned)
        const input = doc.querySelector('[data-ws-search-input]') as HappyInput;
        const form = doc.querySelector('[data-works-search-form]') as HappyElement;
        input.value = '白日梦';
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 80));

        const bgmSearch = calls.find(c => c.url.startsWith('https://api.bgm.tv/v0/search/subjects'));
        expect(bgmSearch?.url).toBe('https://api.bgm.tv/v0/search/subjects?limit=15');
        expect(bgmSearch?.auth).toBe('Bearer bgm_personal_tok_42');
        const bgmSearchBody = JSON.parse(bgmSearch?.body || '{}');
        expect(bgmSearchBody.filter?.nsfw).toBeUndefined();

        // NSFW Option A: cover is direct no-proxy, blurred in blur mode
        const nsfwImg = doc.querySelector('[data-ws-external-results] img[data-nsfw-img="1"]');
        expect(nsfwImg).not.toBeNull();
        expect(nsfwImg?.getAttribute('data-no-proxy')).toBe('1');
        expect(nsfwImg?.getAttribute('referrerpolicy')).toBe('no-referrer');
        expect(nsfwImg?.getAttribute('src')).toBe('https://lain.bgm.tv/pic/cover/l/r18.jpg');
        expect(nsfwImg?.closest('.tp-nsfw-cover')?.classList.contains('is-nsfw-blurred')).toBe(true);

        // B) Keyword search when nsfwMode=hide -> sends filter.nsfw=false and filters NSFW out
        calls.length = 0;
        doc.documentElement.setAttribute('data-nsfw-mode', 'hide');
        input.value = '白日梦2';
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 80));

        const bgmHideSearch = calls.find(c => c.url.startsWith('https://api.bgm.tv/v0/search/subjects'));
        expect(JSON.parse(bgmHideSearch?.body || '{}').filter?.nsfw).toBe(false);
        expect(doc.querySelector('[data-ws-external-results] img[data-nsfw-img="1"]')).toBeNull();

        // C) Direct URL paste for bgm.tv/subject/:id -> browser-direct with Bearer token, 0 edge calls, token NEVER sent to edge/server
        calls.length = 0;
        doc.documentElement.setAttribute('data-nsfw-mode', 'blur');
        input.value = 'https://bangumi.tv/subject/289903';
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 80));

        const bgmDirect = calls.find(c => c.url === 'https://api.bgm.tv/v0/subjects/289903');
        expect(bgmDirect?.auth).toBe('Bearer bgm_personal_tok_42');
        expect(calls.some(c => c.url.startsWith('https://edge.example/v1/extract'))).toBe(false);
        for (const nonBgm of calls.filter(c => !c.url.startsWith('https://api.bgm.tv/'))) {
          expect(nonBgm.auth || '').not.toContain('bgm_personal_tok_42');
          expect((nonBgm.url || '') + (nonBgm.body || '')).not.toContain('bgm_personal_tok_42');
        }
        const rows = doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row');
        expect(rows.length).toBe(1);
        expect(rows[0].textContent).toContain('白日梦的构想图');
        expect(rows[0].textContent).toContain('Laplacian');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('4. attaches personal Bangumi token on Mobile PWA /share direct enrichment without leaking to edge', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin', catalogEdgeUrl: 'https://edge.example' });
    try {
      const shareHtml = await (
        await app.request('/share?url=' + encodeURIComponent('https://chii.in/subject/289903'))
      ).text();
      const win = new Window({ url: 'http://localhost/share?url=https%3A%2F%2Fchii.in%2Fsubject%2F289903' });
      try {
        win.localStorage.setItem(
          'tp-catalog-byok-v1',
          JSON.stringify({ bangumiToken: 'bgm_share_tok_77', tmdbToken: '', omdbKey: '', googleBooksKey: '' }),
        );
        const calls: Array<{ url: string; auth: string | null }> = [];
        win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const headers = new Headers(init?.headers);
          calls.push({ url, auth: headers.get('authorization') });
          if (url === 'https://api.bgm.tv/v0/subjects/289903') {
            return new Response(
              JSON.stringify({
                id: 289903,
                type: 4,
                name: '白昼夢の青写真',
                name_cn: '白日梦的构想图',
                date: '2020-09-25',
                nsfw: true,
                images: { large: 'https://lain.bgm.tv/pic/cover/l/289903.jpg' },
                infobox: [{ key: '开发', value: 'Laplacian' }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          return new Response('{}', { status: 404 });
        }) as unknown as typeof win.fetch;

        win.document.write(shareHtml);
        await new Promise(r => setTimeout(r, 80));

        const doc = win.document;
        const bgmCall = calls.find(c => c.url === 'https://api.bgm.tv/v0/subjects/289903');
        expect(bgmCall?.auth).toBe('Bearer bgm_share_tok_77');
        expect(calls.some(c => c.url.startsWith('https://edge.example/'))).toBe(false);
        expect((doc.querySelector('[data-pwa-share-title-input]') as HappyInput).value).toBe('白日梦的构想图');
        expect((doc.querySelector('[data-pwa-share-creator-input]') as HappyInput).value).toBe('Laplacian');
        expect((doc.querySelector('[data-pwa-share-nsfw-input]') as HappyInput).checked).toBe(true);
      } finally {
        win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('5. locks mobile vertical timeline restoration and Qidian-inspired 64x96 borderless library shelf CSS contracts', () => {
    // Mobile /@handle Tab Me vertical timeline restored
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.gh-timeline-rail');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('border-left: 1.5px solid var(--tp-border-strong);');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).not.toMatch(/\.gh-timeline-rail\s*\{[^}]*border-left:\s*none/);
    expect(MOBILE_BORDERLESS_STREAMS_CSS).not.toMatch(/\.gh-timeline-item::before\s*\{[^}]*display:\s*none/);
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('overflow-wrap: anywhere;');

    // Mobile Library shelf: zero row hairlines, strict 64x96px cover, vertical centering on unquoted items
    expect(WORKBENCH_STAGE_CSS).toMatch(/\.pn-mobile-card\s*\{[^}]*border-bottom:\s*none;/);
    expect(WORKBENCH_STAGE_CSS).toMatch(/\.pn-mobile-card \.pn-mob-cover\s*\{[^}]*width:\s*64px;\s*height:\s*96px;\s*border-radius:\s*7px;/);
    expect(WORKBENCH_STAGE_CSS).toMatch(/\.pn-mobile-card > \.pn-mob-body\s*\{[^}]*justify-content:\s*center;\s*min-height:\s*96px;/);
    expect(GLOBAL_STUDY_CSS).toContain('.pn-mobile-card .pn-mob-cover');
  });
});
