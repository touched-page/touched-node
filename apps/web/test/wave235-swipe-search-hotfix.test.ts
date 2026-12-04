import { Window, type HTMLElement as HappyElement, type HTMLFormElement as HappyForm, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createWebApp, GLOBAL_STUDY_CSS, type CreateWebAppOptions } from '../src/index.js';
import { NAV_SWIPE_SCRIPT } from '../src/client/nav-swipe.js';
import { renderWorkEditConsensusSlot } from '../src/views/work-edit-consensus.js';
import { withDisplayContext } from '../src/i18n.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave235-web-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
    allowLiveFetch: false,
    ...opts,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/', width = 1280, height = 800) {
  const win = new Window({ url, width, height });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Wave 23.5 — Mobile Swipe Hotfix, Global Search Cancel CSS & Home Global WorkDB Search', () => {
  it('1. Home / search bar (mobile + desktop rail) submits directly to /works/search?from=discover with 5-locale placeholders & single clear button', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const expectedPlaceholders: Record<string, string> = {
        'zh-CN': '搜索作品、作者或粘贴链接…',
        'zh-TW': '搜尋作品、作者或貼上連結…',
        en: 'Search works, creators, or paste a URL…',
        ja: '作品・作者を検索、またはURLを貼付…',
        ko: '작품·작가 검색 또는 링크 붙여넣기…',
      };
      for (const [hl, placeholder] of Object.entries(expectedPlaceholders)) {
        const html = await (await app.request(`/?tab=latest&hl=${hl}`)).text();
        const { doc, close } = parseDoc(html, `http://localhost/?tab=latest&hl=${hl}`);
        try {
          const forms = Array.from(doc.querySelectorAll('form[data-discover-search-form]'));
          expect(forms).toHaveLength(2);
          for (const form of forms) {
            expect(form.getAttribute('method')?.toUpperCase()).toBe('GET');
            expect(form.getAttribute('action')).toBe('/works/search');
            expect(form.querySelector('input[type="hidden"][name="from"]')?.getAttribute('value')).toBe('discover');
            const input = form.querySelector('input[type="search"][name="q"]');
            expect(input?.getAttribute('placeholder')).toBe(placeholder);
            expect(form.querySelectorAll('[data-discover-search-clear]')).toHaveLength(1);
          }
        } finally {
          await close();
        }
      }

      // Interactive submit uses Soft-Nav to /works/search?q=...&from=discover and clear button clears without navigating
      const html = await (await app.request('/?tab=latest')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/?tab=latest', 360, 700);
      try {
        const softNavCalls: Array<{ target: string; opts: unknown }> = [];
        (win as unknown as { __tpSoftNavigate?: (t: string, o: unknown) => Promise<boolean> }).__tpSoftNavigate = vi.fn(
          async (target: string, opts: unknown) => {
            softNavCalls.push({ target, opts });
            return true;
          },
        );
        const mobForm = doc.querySelector('.tp-discover-mob-search[data-discover-search-form]') as unknown as HappyForm;
        const mobInput = mobForm.querySelector('[data-discover-search-mob]') as unknown as HappyInput;
        const deskInput = doc.getElementById('np-discover-search') as unknown as HappyInput;
        const mobClear = mobForm.querySelector('[data-discover-search-clear]') as unknown as HappyElement;
        const liveCountBefore = doc.querySelector('[data-discover-live-count]')?.textContent;

        mobInput.value = '多巴胺';
        mobInput.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(deskInput.value).toBe('多巴胺');
        expect(mobClear.hidden).toBe(false);
        expect(doc.querySelector('[data-discover-live-count]')?.textContent).toBe(liveCountBefore);

        mobForm.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        expect(softNavCalls).toHaveLength(1);
        expect(softNavCalls[0].target).toBe('/works/search?q=%E5%A4%9A%E5%B7%B4%E8%83%BA&from=discover');

        mobClear.click();
        expect(mobInput.value).toBe('');
        expect(deskInput.value).toBe('');
        expect(mobClear.hidden).toBe(true);
        expect(softNavCalls).toHaveLength(1);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('2. /works/search?from=discover&q=多巴胺 renders 发现 搜索 新建 pill -> / and links in-site results to /works/:slug', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (
        await app.request('/works/search?from=discover&q=%E6%9E%81%E4%B9%90', {
          headers: { accept: 'text/html' },
        })
      ).text();
      const { doc, close } = parseDoc(html, 'http://localhost/works/search?from=discover&q=%E6%9E%81%E4%B9%90');
      try {
        const tabs = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(tabs.map(el => el.textContent?.trim())).toEqual(['发现', '搜索', '新建']);
        expect(tabs[0].getAttribute('href')).toBe('/');
        expect(tabs[1].classList.contains('is-active')).toBe(true);
        const titleLink = doc.querySelector('[data-ws-local-results] .tp-ws-item-title');
        const coverLink = doc.querySelector('[data-ws-local-results] a.tp-ws-thumb-wrap');
        expect(titleLink?.getAttribute('href')).toMatch(/^\/works\//);
        expect(coverLink?.getAttribute('href')).toBe(titleLink?.getAttribute('href'));
      } finally {
        await close();
      }

      const dopamineHtml = await (
        await app.request('/works/search?from=discover&q=%E5%A4%9A%E5%B7%B4%E8%83%BA', {
          headers: { accept: 'text/html' },
        })
      ).text();
      const dDoc = parseDoc(dopamineHtml, 'http://localhost/works/search?from=discover&q=%E5%A4%9A%E5%B7%B4%E8%83%BA');
      try {
        const tabs = Array.from(dDoc.doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(tabs.map(el => el.textContent?.trim())).toEqual(['发现', '搜索', '新建']);
        expect(tabs[0].getAttribute('href')).toBe('/');
        const searchIn = dDoc.doc.querySelector('[data-ws-search-input]') as unknown as HappyInput;
        expect(searchIn.value).toBe('多巴胺');
      } finally {
        await dDoc.close();
      }
    } finally {
      cleanup();
    }
  });

  it('3. Global CSS strips native Chromium/WebKit search cancel & decoration buttons on every input[type="search"]', () => {
    expect(GLOBAL_STUDY_CSS).toContain('input[type="search"]::-webkit-search-cancel-button');
    expect(GLOBAL_STUDY_CSS).toContain('input[type="search"]::-webkit-search-decoration');
    expect(GLOBAL_STUDY_CSS).toContain('input[type="search"]::-webkit-search-results-button');
    expect(GLOBAL_STUDY_CSS).toContain('input[type="search"]::-webkit-search-results-decoration');
    expect(GLOBAL_STUDY_CSS).toMatch(/input\[type="search"\]::-webkit-search-cancel-button[\s\S]*?-webkit-appearance:\s*none[\s\S]*?display:\s*none/);
  });

  it('4. nav-swipe.ts enforces 24px edge guard, touchmove horizontal intent lock (preventDefault), quick-flick (28px/120ms), vertical scroll immunity & late touchcancel recovery', async () => {
    expect(NAV_SWIPE_SCRIPT).toContain("document.addEventListener('touchmove'");
    expect(NAV_SWIPE_SCRIPT).toContain('{ passive: false }');
    expect(NAV_SWIPE_SCRIPT).toContain('clientX < 24');
    expect(NAV_SWIPE_SCRIPT).toContain('dt <= 260');

    const win = new Window({ url: 'http://localhost/@lin', width: 360, height: 700 });
    try {
      const doc = win.document;
      doc.body.innerHTML = `<div id="surface">content</div><button id="me" class="is-active"></button><button id="blog"></button><button id="lib"></button>`;
      const tabs = [...doc.querySelectorAll('button')];
      let activeIdx = 0;
      const activate = vi.fn((btn: Element) => {
        const next = tabs.indexOf(btn as never);
        if (next >= 0) {
          tabs.forEach((b, i) => b.classList.toggle('is-active', i === next));
          activeIdx = next;
        }
      });

      new Function('window', 'document', 'getComputedStyle', 'getVisiblePillTabs', 'activatePillTabByElement', NAV_SWIPE_SCRIPT)(
        win, doc, win.getComputedStyle.bind(win), () => tabs, activate,
      );

      const surface = doc.getElementById('surface')!;
      const sendTouch = (type: string, x: number, y: number, cancelable = true) => {
        const ev = new win.Event(type, { bubbles: true, cancelable });
        const key = type === 'touchend' ? 'changedTouches' : 'touches';
        Object.assign(ev, { [key]: [{ clientX: x, clientY: y }] });
        surface.dispatchEvent(ev);
        return ev;
      };

      // (a) Edge guard: startX = 10 (< 24) and startX = 350 (> 360 - 24) never switch tabs
      sendTouch('touchstart', 10, 300);
      sendTouch('touchmove', 90, 302);
      sendTouch('touchend', 110, 304);
      expect(activate).not.toHaveBeenCalled();

      sendTouch('touchstart', 350, 300);
      sendTouch('touchmove', 260, 302);
      sendTouch('touchend', 240, 304);
      expect(activate).not.toHaveBeenCalled();

      // (b) Quick flick: 28px horizontal with 10px vertical drift in <260ms locks x (preventDefault) & switches tab!
      sendTouch('touchstart', 200, 300);
      const moveEv = sendTouch('touchmove', 186, 305);
      expect(moveEv.defaultPrevented).toBe(true);
      sendTouch('touchend', 172, 310);
      expect(activeIdx).toBe(1);

      // (c) Vertical scroll (dx=10, dy=45): locks y (never preventDefault) & NEVER switches tab!
      sendTouch('touchstart', 180, 300);
      const vMove = sendTouch('touchmove', 184, 320);
      expect(vMove.defaultPrevented).toBe(false);
      sendTouch('touchend', 190, 345);
      expect(activeIdx).toBe(1);

      // (d) Late touchcancel after horizontal lock (dx=-32, dy=6) completes tab switch cleanly!
      sendTouch('touchstart', 220, 300);
      const hMove = sendTouch('touchmove', 204, 302);
      expect(hMove.defaultPrevented).toBe(true);
      sendTouch('touchmove', 188, 306);
      surface.dispatchEvent(new win.Event('touchcancel', { bubbles: true }));
      expect(activeIdx).toBe(2);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('5. Tab 3 consensus slot renders pending link_source proposals cleanly across all 5 locales with clickable source URL', () => {
    const expectedPrefix: Record<string, string> = {
      'zh-CN': '待关联来源',
      'zh-TW': '待關聯來源',
      en: 'Link source',
      ja: '出典追加の合意',
      ko: '출처 연결 합의',
    };
    for (const [locale, prefix] of Object.entries(expectedPrefix)) {
      const html = withDisplayContext({ locale, avatars: {} }, () =>
        renderWorkEditConsensusSlot({
          handle: 'lin',
          workId: '59wjs5ud',
          proposals: [
            {
              id: '11111111-1111-1111-1111-111111111111',
              kind: 'link_source',
              sourceNamespace: 'douban',
              sourceExternalId: '23691946',
              sourceCanonicalUrl: 'https://book.douban.com/subject/23691946/',
              targetWorkSlug: '59wjs5ud',
              targetWorkTitle: '多巴胺国度',
              yesCount: 1,
              noCount: 0,
              quorum: 2,
              viewerVote: null,
              status: 'pending',
            },
          ],
        }),
      );
      expect(html).toContain('data-consensus-kind="link_source"');
      expect(html).toContain(prefix);
      expect(html).toContain('href="https://book.douban.com/subject/23691946/"');
      expect(html).toContain('data-consensus-vote="yes"');
      expect(html).toContain('data-consensus-vote="no"');
    }
  });
});
