import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { APP_CLIENT_MESSAGES } from '../src/locales/app-client.js';
import { STEAM_SCAN_MESSAGES } from '../src/locales/steam-scan.js';
import {
  buildLocalGameMaterializePayload,
  chunkLocalGameOverlayKeys,
} from '../src/client/catalog-local-steam.js';
import {
  findInstalledGameMatch,
  parseLaunchableSourceRef,
} from '../src/client/app-game-launch.js';
import { matchesCatalogSourceIdentity } from '../src/utils/catalog-source-identity.js';
import { createWebStore } from '../src/persistence.js';
import { createMemoryWebRepository } from '../src/data/memory-repository.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

describe('Wave 51 — Multi-Store Local Game Scanner & 1-Click Desktop Game Launcher', () => {
  it('provides plain factual 5-locale copy for multi-store scanner and game launch with zero emojis', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    const launchKeys = [
      'appClient.launchGameBtn',
      'appClient.launchGameAria',
      'appClient.launchingGameToast',
      'appClient.launchGameFailedToast',
    ] as const;
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      expect(STEAM_SCAN_MESSAGES[locale]['steamScan.triggerBtn'].trim().length).toBeGreaterThan(0);
      expect(STEAM_SCAN_MESSAGES[locale]['steamScan.storeAll'].trim().length).toBeGreaterThan(0);
      expect(emojiRe.test(STEAM_SCAN_MESSAGES[locale]['steamScan.triggerBtn'])).toBe(false);
      for (const k of launchKeys) {
        const val = APP_CLIENT_MESSAGES[locale][k];
        expect(val.trim().length, `${locale}.${k}`).toBeGreaterThan(0);
        expect(emojiRe.test(val), `${locale}.${k} no emoji`).toBe(false);
        expect(val).not.toContain('书房');
      }
      expect(APP_CLIENT_MESSAGES[locale]['appClient.launchingGameToast']).toContain('{title}');
    }
    expect(STEAM_SCAN_MESSAGES['zh-CN']['steamScan.triggerBtn']).toBe('扫描本机游戏库');
    expect(STEAM_SCAN_MESSAGES.en['steamScan.triggerBtn']).toBe('Scan local games');
    expect(APP_CLIENT_MESSAGES['zh-CN']['appClient.launchGameBtn']).toBe('启动');
    expect(APP_CLIENT_MESSAGES.en['appClient.launchGameBtn']).toBe('Play');
  });

  it('builds verified Steam, GOG, and Epic materialize payloads that pass matchesCatalogSourceIdentity', () => {
    const samples = [
      buildLocalGameMaterializePayload({
        store: 'steam',
        externalId: '632470',
        name: 'Disco Elysium',
        coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900_2x.jpg',
      }),
      buildLocalGameMaterializePayload({
        store: 'gog',
        externalId: '1207658924',
        name: 'The Witcher 3: Wild Hunt',
      }),
      buildLocalGameMaterializePayload({
        store: 'epic',
        externalId: '77f2b98e2cef40c8a7437518bfac20e7',
        name: 'Alan Wake 2',
      }),
    ];

    for (const p of samples) {
      expect(
        matchesCatalogSourceIdentity(p.namespace, p.externalId, p.canonicalUrl),
        `${p.namespace}:${p.externalId} -> ${p.canonicalUrl} must pass verified catalog identity`,
      ).toBe(true);
    }

    const chunks = chunkLocalGameOverlayKeys(
      [
        { store: 'steam', externalId: '632470' },
        { store: 'gog', externalId: '1207658924' },
        { store: 'epic', externalId: 'Sugar' },
        { store: 'epic', externalId: '../evil' },
        { store: 'gog', externalId: '0' },
      ],
      50,
    );
    expect(chunks).toEqual([['steam:632470', 'gog:1207658924', 'epic:Sugar']]);
  });

  it('materializes GOG and Epic local games cleanly through /works/catalog-materialize', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    for (const payload of [
      buildLocalGameMaterializePayload({
        store: 'gog',
        externalId: '1207658924',
        name: 'The Witcher 3: Wild Hunt',
      }),
      buildLocalGameMaterializePayload({
        store: 'epic',
        externalId: 'AW2Main',
        name: 'Alan Wake 2',
      }),
    ]) {
      const res = await app.request('/works/catalog-materialize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      expect(res.status, `${payload.namespace} materialize HTTP status`).toBe(200);
      const data = (await res.json()) as { ok: boolean; publicId?: string; inLibrary?: boolean };
      expect(data.ok).toBe(true);
      expect(data.inLibrary).toBe(true);
      expect(data.publicId).toBeTruthy();
    }
  });

  it('shows multi-store filter chips ONLY when >= 2 stores are found and filters/imports across Steam + GOG + Epic', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    let scanMode: 'single' | 'multi' = 'single';
    const materialized: Array<Record<string, unknown>> = [];
    const overlayKeysSeen: string[][] = [];

    const win = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      (win as unknown as { __TP_STEAM_IMPORT_DELAY_MS__: number }).__TP_STEAM_IMPORT_DELAY_MS__ = 0;
      (win as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        setNativeTheme: () => Promise.resolve(),
        scanLocalGameLibraries: async () => {
          if (scanMode === 'single') {
            return {
              games: [
                {
                  store: 'steam',
                  externalId: '632470',
                  launchId: '632470',
                  name: 'Disco Elysium',
                  canonicalUrl: 'https://store.steampowered.com/app/632470/',
                  coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900_2x.jpg',
                  lastPlayed: 1733200000,
                },
              ],
              storesFound: ['steam'],
              rootsScanned: ['/home/lin/.local/share/Steam/steamapps'],
              totalFound: 1,
              truncated: false,
            };
          }
          return {
            games: [
              {
                store: 'steam',
                externalId: '632470',
                launchId: '632470',
                name: 'Disco Elysium',
                canonicalUrl: 'https://store.steampowered.com/app/632470/',
                coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900_2x.jpg',
                lastPlayed: 1733200000,
              },
              {
                store: 'gog',
                externalId: '1207658924',
                launchId: '1207658924',
                name: 'The Witcher 3: Wild Hunt',
                canonicalUrl: 'https://www.gog.com/en/game/1207658924',
              },
              {
                store: 'epic',
                externalId: 'AW2Main',
                launchId: 'AW2Main',
                name: 'Alan Wake 2',
                canonicalUrl: 'https://store.epicgames.com/p/AW2Main',
              },
            ],
            storesFound: ['steam', 'gog', 'epic'],
            rootsScanned: ['/Steam', '/GOG Games', '/Epic'],
            totalFound: 3,
            truncated: false,
          };
        },
      };

      (win as unknown as { fetch: typeof fetch }).fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/works/catalog-overlay') {
          const parsed = JSON.parse(String(init?.body || '{}')) as { keys: string[] };
          overlayKeysSeen.push(parsed.keys);
          return new Response(JSON.stringify({ overlay: {} }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (url === '/works/catalog-materialize') {
          const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
          materialized.push(parsed);
          return new Response(
            JSON.stringify({ ok: true, publicId: `w_${parsed.namespace}_${parsed.externalId}`, canonicalPath: `/works/w_${parsed.namespace}_${parsed.externalId}`, inLibrary: true }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
      }) as unknown as typeof fetch;

      bootWebScript(win, html);

      // 1. Single-store scan -> store chips strictly hidden
      (win.document.querySelector('[data-ws-steam-trigger]') as HTMLButtonElement).click();
      await vi.waitFor(() => {
        expect(win.document.querySelectorAll('[data-ws-game-key]').length).toBe(1);
      });
      const chipsWrap = win.document.querySelector('[data-ws-steam-store-chips]') as HTMLElement;
      expect(chipsWrap.hidden).toBe(true);
      expect(chipsWrap.querySelectorAll('[data-ws-steam-store]').length).toBe(0);

      // 2. Multi-store scan -> store chips appear (All / Steam / GOG / Epic)
      scanMode = 'multi';
      (win.document.querySelector('[data-ws-steam-rescan]') as HTMLButtonElement).click();
      await vi.waitFor(() => {
        expect(win.document.querySelectorAll('[data-ws-game-key]').length).toBe(3);
      });
      expect(overlayKeysSeen[1]).toEqual(['steam:632470', 'gog:1207658924', 'epic:AW2Main']);
      expect(chipsWrap.hidden).toBe(false);
      const chipVals = Array.from(chipsWrap.querySelectorAll('[data-ws-steam-store]')).map((b) => b.getAttribute('data-ws-steam-store'));
      expect(chipVals).toEqual(['all', 'steam', 'gog', 'epic']);

      // 3. Filter to GOG -> shows only GOG row and updates tab count
      (chipsWrap.querySelector('[data-ws-steam-store="gog"]') as HTMLButtonElement).click();
      expect(win.document.querySelectorAll('[data-ws-game-key]').length).toBe(1);
      expect(win.document.querySelector('[data-ws-game-key="gog:1207658924"]')).toBeTruthy();
      expect(win.document.querySelector('[data-ws-steam-tab="unimported"]')?.textContent).toBe('未入库 (1)');

      // 4. Click "+ 入库" on GOG row -> materializes verified GOG payload
      (win.document.querySelector('[data-ws-game-add="gog:1207658924"]') as HTMLButtonElement).click();
      await vi.waitFor(() => {
        expect(materialized.length).toBe(1);
      });
      expect(materialized[0]).toEqual({
        namespace: 'gog',
        externalId: '1207658924',
        title: 'The Witcher 3: Wild Hunt',
        mediaType: 'game',
        canonicalUrl: 'https://www.gog.com/en/game/1207658924',
        isNsfw: false,
      });

      // 5. Switch to Epic chip and materialize Epic game
      (chipsWrap.querySelector('[data-ws-steam-store="epic"]') as HTMLButtonElement).click();
      expect(win.document.querySelectorAll('[data-ws-game-key]').length).toBe(1);
      (win.document.querySelector('[data-ws-game-add="epic:AW2Main"]') as HTMLButtonElement).click();
      await vi.waitFor(() => {
        expect(materialized.length).toBe(2);
      });
      expect(materialized[1]).toEqual({
        namespace: 'epic',
        externalId: 'AW2Main',
        title: 'Alan Wake 2',
        mediaType: 'game',
        canonicalUrl: 'https://store.epicgames.com/p/AW2Main',
        isNsfw: false,
      });
    } finally {
      await win.happyDOM.close();
    }
  });

  it('parses launchable source refs and matches installed keys safely', () => {
    expect(parseLaunchableSourceRef({ ns: 'steam', externalId: '632470' })).toEqual({ store: 'steam', id: '632470' });
    expect(parseLaunchableSourceRef({ ns: 'gog', externalId: '1207658924' })).toEqual({ store: 'gog', id: '1207658924' });
    expect(parseLaunchableSourceRef({ ns: 'epic', externalId: 'AW2Main' })).toEqual({ store: 'epic', id: 'AW2Main' });
    expect(parseLaunchableSourceRef({ href: 'https://store.steampowered.com/app/367520/Hollow_Knight/' })).toEqual({ store: 'steam', id: '367520' });
    expect(parseLaunchableSourceRef({ ns: 'epic', externalId: '../evil' })).toBeNull();
    expect(parseLaunchableSourceRef({ ns: 'bangumi', externalId: '12345' })).toBeNull();

    const hit = findInstalledGameMatch(
      [{ store: 'gog', id: '1207658924' }],
      [{ store: 'gog', externalId: '1207658924', launchId: '1207658924', name: 'Witcher 3' }],
    );
    expect(hit?.launchId).toBe('1207658924');
    expect(findInstalledGameMatch([{ store: 'steam', id: '999999' }], [{ store: 'steam', externalId: '632470', launchId: '632470' }])).toBeNull();
  });

  it('mounts Play button ONLY on desktop app for signed-in users & installed works (Library stage + /works/:id)', async () => {
    const repo = createMemoryWebRepository(createWebStore());
    const addedSteam = await repo.createOrResolveWorkAndMark('lin', {
      title: 'Disco Elysium',
      mediaType: 'game',
      sourceNamespace: 'steam',
      sourceExternalId: '632470',
      sourceUrl: 'https://store.steampowered.com/app/632470/',
      allowLiveFetch: false,
    });
    const addedUninstalled = await repo.createOrResolveWorkAndMark('lin', {
      title: 'Hollow Knight',
      mediaType: 'game',
      sourceNamespace: 'steam',
      sourceExternalId: '367520',
      sourceUrl: 'https://store.steampowered.com/app/367520/',
      allowLiveFetch: false,
    });
    if (addedSteam.kind !== 'ok' || addedUninstalled.kind !== 'ok') {
      throw new Error('Failed to seed test works');
    }
    const steamWorkId = addedSteam.work.id;
    const uninstalledWorkId = addedUninstalled.work.id;

    const desktopBridge = () => {
      const launchCalls: Array<{ store: string; launchId: string }> = [];
      return {
        launchCalls,
        bridge: {
          platform: 'tauri',
          isDesktop: true,
          setNativeTheme: () => Promise.resolve(),
          getInstalledGameKeys: async () => [
            { store: 'steam', externalId: '632470', launchId: '632470', name: 'Disco Elysium' },
          ],
          launchLocalGame: async (store: string, launchId: string) => {
            launchCalls.push({ store, launchId });
          },
        },
      };
    };

    // 1. Guest on /works/:id with desktop bridge -> MUST stay invisible
    const guestApp = createWebApp({ repo, defaultUserHandle: null, allowLiveFetch: false });
    const guestWorkHtml = await (await guestApp.request(`/works/${steamWorkId}?hl=zh-CN`)).text();
    const guestWin = new Window({ url: `https://touched.page/works/${steamWorkId}?hl=zh-CN` });
    try {
      (guestWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = desktopBridge().bridge;
      bootWebScript(guestWin, guestWorkHtml);
      await new Promise((r) => setTimeout(r, 20));
      expect(guestWin.document.querySelector('[data-app-launch-btn]')).toBeNull();
    } finally {
      await guestWin.happyDOM.close();
    }

    // 2. Signed-in user in ordinary browser -> invisible
    const signedApp = createWebApp({ repo, defaultUserHandle: 'lin', allowLiveFetch: false });
    const workHtml = await (await signedApp.request(`/works/${steamWorkId}?hl=zh-CN`)).text();
    const webWin = new Window({ url: `https://touched.page/works/${steamWorkId}?hl=zh-CN` });
    try {
      bootWebScript(webWin, workHtml);
      await new Promise((r) => setTimeout(r, 20));
      expect(webWin.document.querySelector('[data-app-launch-btn]')).toBeNull();
    } finally {
      await webWin.happyDOM.close();
    }

    // 3. Signed-in user on mobile Tauri app (isDesktop: false) -> invisible
    const mobWin = new Window({ url: `https://touched.page/works/${steamWorkId}?hl=zh-CN` });
    try {
      (mobWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: false,
        setNativeTheme: () => Promise.resolve(),
      };
      bootWebScript(mobWin, workHtml);
      await new Promise((r) => setTimeout(r, 20));
      expect(mobWin.document.querySelector('[data-app-launch-btn]')).toBeNull();
    } finally {
      await mobWin.happyDOM.close();
    }

    // 4. Signed-in user on desktop app -> /works/:id installed game shows 启动 button & launches with Toast
    const deskWork = desktopBridge();
    const deskWorkWin = new Window({ url: `https://touched.page/works/${steamWorkId}?hl=zh-CN` });
    try {
      (deskWorkWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = deskWork.bridge;
      bootWebScript(deskWorkWin, workHtml);
      await vi.waitFor(() => {
        expect(deskWorkWin.document.querySelector('[data-app-launch-btn]')).toBeTruthy();
      });
      const btn = deskWorkWin.document.querySelector('[data-app-launch-btn]') as HTMLButtonElement;
      expect(btn.textContent?.trim()).toBe('启动');
      expect(btn.getAttribute('data-launch-store')).toBe('steam');
      expect(btn.getAttribute('data-launch-id')).toBe('632470');
      btn.click();
      await vi.waitFor(() => {
        expect(deskWork.launchCalls).toEqual([{ store: 'steam', launchId: '632470' }]);
        expect(deskWorkWin.document.body.textContent).toContain('正在启动《极乐迪斯科》');
      });
    } finally {
      await deskWorkWin.happyDOM.close();
    }

    // 5. Signed-in user on desktop app -> /works/:id uninstalled game stays invisible
    const uninstHtml = await (await signedApp.request(`/works/${uninstalledWorkId}?hl=zh-CN`)).text();
    const uninstWin = new Window({ url: `https://touched.page/works/${uninstalledWorkId}?hl=zh-CN` });
    try {
      (uninstWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = desktopBridge().bridge;
      bootWebScript(uninstWin, uninstHtml);
      await new Promise((r) => setTimeout(r, 25));
      expect(uninstWin.document.querySelector('[data-app-launch-btn]')).toBeNull();
    } finally {
      await uninstWin.happyDOM.close();
    }

    // 6. Signed-in user on desktop app -> /@lin?tab=library stage shows 启动 for installed & removes on switch to uninstalled
    const libHtml = await (await signedApp.request(`/@lin?tab=library&work=${steamWorkId}&hl=zh-CN`)).text();
    const libDesk = desktopBridge();
    const libWin = new Window({ url: `https://touched.page/@lin?tab=library&work=${steamWorkId}&hl=zh-CN` });
    try {
      (libWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = libDesk.bridge;
      bootWebScript(libWin, libHtml);
      await vi.waitFor(() => {
        expect(libWin.document.querySelector('.pn-stage [data-app-launch-btn]')).toBeTruthy();
      });
      const stageBtn = libWin.document.querySelector('.pn-stage [data-app-launch-btn]') as HTMLButtonElement;
      expect(stageBtn.textContent?.trim()).toBe('启动');
      stageBtn.click();
      await vi.waitFor(() => {
        expect(libDesk.launchCalls).toEqual([{ store: 'steam', launchId: '632470' }]);
      });

      // Switch sidebar item to uninstalled work -> 启动 button disappears immediately
      const otherItem = libWin.document.querySelector(`[data-pn-work-select="${uninstalledWorkId}"]`) as HTMLButtonElement;
      expect(otherItem).toBeTruthy();
      otherItem.click();
      expect(libWin.document.querySelector('.pn-stage [data-app-launch-btn]')).toBeNull();

      // Switch back to installed work -> 启动 button reappears immediately
      const steamItem = libWin.document.querySelector(`[data-pn-work-select="${steamWorkId}"]`) as HTMLButtonElement;
      steamItem.click();
      expect(libWin.document.querySelector('.pn-stage [data-app-launch-btn]')).toBeTruthy();
    } finally {
      await libWin.happyDOM.close();
    }
  });
});
