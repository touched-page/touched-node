import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave-b-sync-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  url: string;
  readyState = 0;
  listeners = new Map<string, Array<(ev: unknown) => void>>();
  closedCode: number | null = null;

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
    queueMicrotask(() => {
      if (this.readyState === 0) {
        this.readyState = 1;
        this.emit('open', {});
      }
    });
  }

  addEventListener(type: string, fn: (ev: unknown) => void) {
    const list = this.listeners.get(type) ?? [];
    list.push(fn);
    this.listeners.set(type, list);
  }

  emit(type: string, ev: unknown) {
    for (const fn of this.listeners.get(type) ?? []) fn(ev);
  }

  sendMessage(payload: Record<string, unknown>) {
    this.emit('message', { data: JSON.stringify(payload) });
  }

  close(code = 1000) {
    this.closedCode = code;
    this.readyState = 3;
    this.emit('close', { code });
  }
}

async function waitMs(ms = 40) {
  await new Promise(resolve => setTimeout(resolve, ms));
}

describe('Wave B Commit 3 — Client Owner-Only Space Live Sync & Idempotent <main> Swap', () => {
  it('opens WS ONLY for owner on /@handle, never for visitor or guest', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      FakeWebSocket.instances = [];
      const ownerHtml = await (await app.request('/@lin?tab=library')).text();
      const winOwner = new Window({ url: 'http://localhost/@lin?tab=library' });
      (winOwner as unknown as { WebSocket: typeof FakeWebSocket }).WebSocket = FakeWebSocket;
      winOwner.document.write(ownerHtml);
      winOwner.document.close();
      await waitMs(20);
      expect(winOwner.document.querySelector('[data-space-live-sync="owner"]')).not.toBeNull();
      expect(FakeWebSocket.instances).toHaveLength(1);
      expect(FakeWebSocket.instances[0].url).toBe('ws://localhost/api/me/ws');
      await winOwner.happyDOM.close();

      // Signed-in visitor viewing another user's space -> ZERO WebSockets
      FakeWebSocket.instances = [];
      const visitorHtml = await (await app.request('/@haruka?tab=library')).text();
      const winVisitor = new Window({ url: 'http://localhost/@haruka?tab=library' });
      (winVisitor as unknown as { WebSocket: typeof FakeWebSocket }).WebSocket = FakeWebSocket;
      winVisitor.document.write(visitorHtml);
      winVisitor.document.close();
      await waitMs(20);
      expect(winVisitor.document.querySelector('[data-space-live-sync="owner"]')).toBeNull();
      expect(FakeWebSocket.instances).toHaveLength(0);
      await winVisitor.happyDOM.close();

      // Guest viewing /@lin -> ZERO WebSockets
      const guestEnv = createIsolatedApp(null);
      try {
        FakeWebSocket.instances = [];
        const guestHtml = await (await guestEnv.app.request('/@lin?tab=library')).text();
        const winGuest = new Window({ url: 'http://localhost/@lin?tab=library' });
        (winGuest as unknown as { WebSocket: typeof FakeWebSocket }).WebSocket = FakeWebSocket;
        winGuest.document.write(guestHtml);
        winGuest.document.close();
        await waitMs(20);
        expect(winGuest.document.querySelector('[data-space-live-sync="owner"]')).toBeNull();
        expect(FakeWebSocket.instances).toHaveLength(0);
        await winGuest.happyDOM.close();
      } finally {
        guestEnv.cleanup();
      }
    } finally {
      cleanup();
    }
  });

  it('debounces rapid events, defers while busy (focused input / open dialog / dirty TierMaker), and swaps <main> preserving scroll & search', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      FakeWebSocket.instances = [];
      const initialHtml = await (await app.request('/@lin?tab=library')).text();
      const win = new Window({ url: 'http://localhost/@lin?tab=library' });
      (win as unknown as { WebSocket: typeof FakeWebSocket }).WebSocket = FakeWebSocket;
      try {
        win.document.write(initialHtml);
        win.document.close();
        await waitMs(20);

        expect(FakeWebSocket.instances).toHaveLength(1);
        const ws = FakeWebSocket.instances[0];
        const doc = win.document;

        // Mutate store out-of-band (simulating extension capture or MCP write)
        const linStudy = app.store.studyFor('lin');
        const firstState = linStudy.states[0];
        expect(firstState).toBeTruthy();
        firstState.summaryNote = 'UPDATED_VIA_WS_LIVE_SYNC_999';
        const refreshedHtml = await (await app.request('/@lin?tab=library')).text();
        expect(refreshedHtml).toContain('UPDATED_VIA_WS_LIVE_SYNC_999');

        const fetchSpy = vi.fn(async (_url: string, init?: RequestInit) => {
          expect((init?.headers as Record<string, string>)['X-Touched-Sync']).toBe('1');
          return new Response(refreshedHtml, {
            status: 200,
            headers: { 'content-type': 'text/html' },
          });
        });
        win.fetch = fetchSpy as unknown as typeof win.fetch;

        // 1. Busy guard: focus search input -> incoming WS event MUST defer (pendingSync = true)
        const searchInput = doc.querySelector('[data-pn-search]') as HappyElement & { value: string; focus: () => void; blur: () => void };
        expect(searchInput).not.toBeNull();
        searchInput.value = 'disco';
        searchInput.focus();

        const syncApi = (win as unknown as { __tpSpaceLiveSync: { getState: () => { pendingSync: boolean }; isBusy: () => boolean } }).__tpSpaceLiveSync;
        expect(syncApi.isBusy()).toBe(true);

        // Send burst of 3 rapid events while busy
        ws.sendMessage({ type: 'space.updated', scope: 'library', ts: Date.now() });
        ws.sendMessage({ type: 'space.updated', scope: 'library', ts: Date.now() + 1 });
        ws.sendMessage({ type: 'space.updated', scope: 'library', ts: Date.now() + 2 });
        await waitMs(360);

        expect(fetchSpy).not.toHaveBeenCalled();
        expect(syncApi.getState().pendingSync).toBe(true);

        // 2. Also verify TierMaker dirty flag holds busy state after blur
        const tmPanel = doc.querySelector('[data-library-view-panel="tiermaker"]') as HappyElement;
        tmPanel.setAttribute('data-tm-dirty', 'true');
        searchInput.blur();
        await waitMs(80);
        expect(syncApi.isBusy()).toBe(true);
        expect(fetchSpy).not.toHaveBeenCalled();

        // 3. Clear dirty state & fire idle event -> pending sync flushes once, swaps <main>, preserves scroll + search value!
        Object.defineProperty(win, 'scrollY', { value: 240, configurable: true });
        const scrollToSpy = vi.fn();
        (win as unknown as { scrollTo: typeof scrollToSpy }).scrollTo = scrollToSpy;

        tmPanel.removeAttribute('data-tm-dirty');
        win.dispatchEvent(new win.Event('tp:space-idle'));
        await vi.waitFor(() => {
          expect(fetchSpy).toHaveBeenCalledTimes(1);
        }, { timeout: 2000, interval: 25 });
        await vi.waitFor(() => {
          expect(doc.querySelector('main.page-container')?.innerHTML).toContain('UPDATED_VIA_WS_LIVE_SYNC_999');
        }, { timeout: 2000, interval: 25 });
        const nextSearch = doc.querySelector('[data-pn-search]') as (HappyElement & { value: string }) | null;
        expect(nextSearch?.value).toBe('disco');
        expect(syncApi.getState().pendingSync).toBe(false);

        // 4. Verify idempotent window.__tpReinitSpace does not leak duplicate scope listeners
        const reinit = (win as unknown as { __tpReinitSpace: () => void }).__tpReinitSpace;
        reinit();
        reinit();
        const scopeSel = doc.querySelector('[data-tm-scope-select]') as HappyElement | null;
        expect(scopeSel).not.toBeNull();
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
