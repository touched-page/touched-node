import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { STEAM_SCAN_MESSAGES } from '../src/locales/steam-scan.js';
import {
  buildSteamMaterializePayload,
  chunkSteamOverlayKeys,
  formatSteamLastPlayed,
} from '../src/client/catalog-local-steam.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

describe('Wave 50 — Desktop Local Steam Game Library Scanner UI', () => {
  it('provides plain factual 5-locale copy with zero color emojis or banned terms', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    const keys = Object.keys(STEAM_SCAN_MESSAGES['zh-CN']) as Array<keyof (typeof STEAM_SCAN_MESSAGES)['zh-CN']>;
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const dict = STEAM_SCAN_MESSAGES[locale];
      for (const key of keys) {
        const val = dict[key];
        expect(val.trim().length, `${locale}.${key} must be non-empty`).toBeGreaterThan(0);
        expect(emojiRe.test(val), `${locale}.${key} must not contain emojis`).toBe(false);
        expect(val, `${locale}.${key} must not contain 书房`).not.toContain('书房');
      }
      expect(dict['steamScan.tabUnimported']).toContain('{count}');
      expect(dict['steamScan.tabInLibrary']).toContain('{count}');
      expect(dict['steamScan.progressTpl']).toContain('{done}');
      expect(dict['steamScan.progressTpl']).toContain('{total}');
      expect(dict['steamScan.lastPlayedTpl']).toContain('{date}');
    }
  });

  it('chunks overlay keys cleanly, builds verified Steam materialize payloads, and formats dates', () => {
    const ids = Array.from({ length: 65 }, (_, i) => String(1000 + i));
    ids.push('1000', 'bad-id', '0', '');
    const chunks = chunkSteamOverlayKeys(ids, 50);
    expect(chunks.length).toBe(2);
    expect(chunks[0]!.length).toBe(50);
    expect(chunks[1]!.length).toBe(15);
    expect(chunks[0]![0]).toBe('steam:1000');

    const payload = buildSteamMaterializePayload({
      appId: '632470',
      name: 'Disco Elysium',
      coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900_2x.jpg',
    });
    expect(payload).toEqual({
      namespace: 'steam',
      externalId: '632470',
      title: 'Disco Elysium',
      mediaType: 'game',
      canonicalUrl: 'https://store.steampowered.com/app/632470/',
      coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900_2x.jpg',
      isNsfw: false,
    });

    expect(formatSteamLastPlayed(1733200000)).toBe('2024-12-03');
    expect(formatSteamLastPlayed(0)).toBe('');
    expect(formatSteamLastPlayed(null)).toBe('');
  });

  it('keeps Steam scanner strictly hidden on guest, ordinary browser, and mobile app', async () => {
    const guestApp = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const guestHtml = await (await guestApp.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();
    expect(guestHtml).not.toContain('data-ws-steam-trigger');
    expect(guestHtml).not.toContain('data-ws-steam-section');

    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    // 1. Ordinary web browser
    const browserWin = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      bootWebScript(browserWin, html);
      expect((browserWin.document.querySelector('[data-ws-steam-trigger]') as HTMLElement).hidden).toBe(true);
      expect((browserWin.document.querySelector('[data-ws-steam-section]') as HTMLElement).hidden).toBe(true);
    } finally {
      await browserWin.happyDOM.close();
    }

    // 2. Mobile Tauri App (isDesktop: false)
    const mobileWin = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      (mobileWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: false,
        setNativeTheme: () => Promise.resolve(),
      };
      bootWebScript(mobileWin, html);
      expect((mobileWin.document.querySelector('[data-ws-steam-trigger]') as HTMLElement).hidden).toBe(true);
      expect((mobileWin.document.querySelector('[data-ws-steam-section]') as HTMLElement).hidden).toBe(true);
    } finally {
      await mobileWin.happyDOM.close();
    }
  });

  it('batches overlay checks, splits unimported vs in-library, imports single & sequential with quota stop, and supports folder picker', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    const games55 = Array.from({ length: 55 }, (_, i) => ({
      appId: String(20000 + i),
      name: `Test Game ${i + 1}`,
      lastPlayed: i < 5 ? 1733200000 - i * 86400 : null,
      sizeOnDisk: 1024 * 1024,
      coverUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${20000 + i}/library_600x900_2x.jpg`,
    }));

    const overlayBatches: string[][] = [];
    const materializedPayloads: Array<Record<string, unknown>> = [];
    const scanCalls: Array<string | null> = [];
    let scanMode: 'full' | 'empty' | 'custom' = 'full';
    let quotaHitAfter = 2;
    let bulkCalls = 0;

    const deskWin = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      (deskWin as unknown as { __TP_STEAM_IMPORT_DELAY_MS__: number }).__TP_STEAM_IMPORT_DELAY_MS__ = 0;
      (deskWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        setNativeTheme: () => Promise.resolve(),
        scanLocalSteamLibrary: async (customDir: string | null) => {
          scanCalls.push(customDir);
          if (scanMode === 'empty') {
            return { games: [], rootsScanned: [], totalFound: 0, truncated: false };
          }
          if (scanMode === 'custom') {
            return {
              games: [games55[0]!],
              rootsScanned: [customDir || '/custom/steamapps'],
              totalFound: 1,
              truncated: false,
            };
          }
          return {
            games: games55,
            rootsScanned: ['/home/lin/.local/share/Steam/steamapps'],
            totalFound: 55,
            truncated: false,
          };
        },
        pickSteamLibraryFolder: async () => 'D:\\SteamLibrary',
      };

      const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/works/catalog-overlay') {
          const parsed = JSON.parse(String(init?.body || '{}')) as { keys: string[] };
          overlayBatches.push(parsed.keys);
          const overlay: Record<string, unknown> = {};
          // Mark first 52 games as already in library, leaving 3 unimported (20052, 20053, 20054)
          for (const key of parsed.keys) {
            const id = Number(key.replace('steam:', ''));
            if (id < 20052) {
              overlay[key] = { existingWorkId: `w_${id}`, existingPublicId: `pub${id}`, inLibrary: true };
            }
          }
          return new Response(JSON.stringify({ overlay }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (url === '/works/catalog-materialize') {
          const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
          materializedPayloads.push(parsed);
          if (materializedPayloads.length > 1) {
            bulkCalls += 1;
            if (bulkCalls > quotaHitAfter - 1) {
              return new Response(JSON.stringify({ ok: false, error: 'unsigned_new_work_daily_limit' }), {
                status: 429,
                headers: { 'content-type': 'application/json' },
              });
            }
          }
          const extId = String(parsed.externalId || '');
          return new Response(
            JSON.stringify({ ok: true, publicId: `p${extId}`, canonicalPath: `/works/p${extId}`, inLibrary: true }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
      });
      (deskWin as unknown as { fetch: typeof fetch }).fetch = fetchMock as unknown as typeof fetch;

      bootWebScript(deskWin, html);

      const trigger = deskWin.document.querySelector('[data-ws-steam-trigger]') as HTMLButtonElement;
      const section = deskWin.document.querySelector('[data-ws-steam-section]') as HTMLElement;
      expect(trigger.hidden).toBe(false);
      expect(section.hidden).toBe(true);

      // 1. Trigger scan -> 2 batched overlay calls (50 + 5), splits 3 unimported vs 52 in library
      trigger.click();
      await vi.waitFor(() => {
        expect(deskWin.document.querySelectorAll('[data-ws-steam-row]').length).toBe(3);
      });
      expect(section.hidden).toBe(false);
      expect(overlayBatches.map((b) => b.length)).toEqual([50, 5]);
      expect(deskWin.document.querySelector('[data-ws-steam-tab="unimported"]')?.textContent).toBe('未入库 (3)');
      expect(deskWin.document.querySelector('[data-ws-steam-tab="in_library"]')?.textContent).toBe('已在库中 (52)');

      // 2. Single 1-click "+ 入库" on first unimported game (20052)
      const firstAdd = deskWin.document.querySelector('[data-ws-steam-add="20052"]') as HTMLButtonElement;
      expect(firstAdd).toBeTruthy();
      firstAdd.click();
      await vi.waitFor(() => {
        expect(deskWin.document.querySelector('[data-ws-steam-tab="unimported"]')?.textContent).toBe('未入库 (2)');
      });
      expect(deskWin.document.querySelector('[data-ws-steam-tab="in_library"]')?.textContent).toBe('已在库中 (53)');
      expect(materializedPayloads[0]).toMatchObject({
        namespace: 'steam',
        externalId: '20052',
        title: 'Test Game 53',
        mediaType: 'game',
        canonicalUrl: 'https://store.steampowered.com/app/20052/',
      });
      expect(deskWin.document.querySelector('[data-ws-steam-row="20052"] a[data-added="true"]')?.getAttribute('href')).toBe('/works/p20052');

      // 3. Sequential "收录全部未入库" imports 20053, then hits 429 quota on 20054 and pauses cleanly
      const importAllBtn = deskWin.document.querySelector('[data-ws-steam-import-all]') as HTMLButtonElement;
      importAllBtn.click();
      await vi.waitFor(() => {
        expect(materializedPayloads.length).toBe(3);
        expect(deskWin.document.querySelector('[data-ws-steam-tab="unimported"]')?.textContent).toBe('未入库 (1)');
      });
      expect(deskWin.document.querySelector('[data-ws-steam-row="20053"] a[data-added="true"]')).toBeTruthy();
      expect(deskWin.document.querySelector('[data-ws-steam-add="20054"]')).toBeTruthy();

      // 4. Switch to "已在库中" tab
      (deskWin.document.querySelector('[data-ws-steam-tab="in_library"]') as HTMLButtonElement).click();
      expect(deskWin.document.querySelectorAll('[data-ws-steam-row]').length).toBe(54);

      // 5. Empty scan shows Choose Folder CTA -> picking folder rescans custom dir
      scanMode = 'empty';
      (deskWin.document.querySelector('[data-ws-steam-rescan]') as HTMLButtonElement).click();
      await vi.waitFor(() => {
        expect((deskWin.document.querySelector('[data-ws-steam-empty]') as HTMLElement).hidden).toBe(false);
      });
      const pickBtn = deskWin.document.querySelector('[data-ws-steam-empty-pick]') as HTMLButtonElement;
      expect(pickBtn.hidden).toBe(false);

      // Close button uses outline icon-button styling matching sibling 32px controls
      const closeBtn = deskWin.document.querySelector('[data-ws-steam-close]') as HTMLButtonElement;
      expect(closeBtn.classList.contains('tp-btn-outline')).toBe(true);
      expect(closeBtn.classList.contains('tp-btn-sm')).toBe(true);
      expect(closeBtn.classList.contains('tp-icon-btn')).toBe(true);

      scanMode = 'custom';
      pickBtn.click();
      await vi.waitFor(() => {
        expect(scanCalls.includes('D:\\SteamLibrary')).toBe(true);
      });
    } finally {
      await deskWin.happyDOM.close();
    }
  });

  it('guards closed header dropdown phantom layout and CJK feed verb mid-word wrapping', () => {
    expect(GLOBAL_STUDY_CSS).toMatch(/\.header-dropdown:not\(\[open\]\)\s*>\s*\.header-dropdown-menu\s*\{\s*display:\s*none;/);
    expect(GLOBAL_STUDY_CSS).toMatch(/\.tp-feed-action-verb\s*\{[^}]*white-space:\s*nowrap;/);
  });
});
