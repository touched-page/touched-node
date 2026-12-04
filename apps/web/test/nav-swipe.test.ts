import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import { NAV_SWIPE_SCRIPT } from '../src/client/nav-swipe.js';

function dispatchTouchSwipe(win: Window, target: Element, startX: number, endX: number, startY = 150, endY = 150) {
  target.dispatchEvent(
    Object.assign(new win.Event('touchstart', { bubbles: true }), {
      touches: [{ clientX: startX, clientY: startY }],
    }),
  );
  target.dispatchEvent(
    Object.assign(new win.Event('touchend', { bubbles: true }), {
      changedTouches: [{ clientX: endX, clientY: endY }],
    }),
  );
}

describe('tab swipe starting on a poster', () => {
  it.each([
    { name: 'fitting wall', width: 320, start: 0, end: 0, dx: -100, next: 'blog' },
    { name: 'minor overflow', width: 328, start: 0, end: 0, dx: -100, next: 'blog' },
    { name: 'stationary strip does not swallow left swipe', width: 640, start: 0, end: 0, dx: -100, next: 'blog' },
    { name: 'stationary strip does not swallow right swipe', width: 640, start: 80, end: 80, dx: 100, next: 'me' },
    { name: 'strip actually scrolled towards the left', width: 640, start: 80, end: 140, dx: -100 },
    { name: 'strip actually scrolled towards the right', width: 640, start: 80, end: 20, dx: 100 },
    { name: 'strip moved and then reached the edge', width: 640, start: 185, end: 320, dx: -100 },
    { name: 'strip moved even though it started at the edge', width: 640, start: 320, end: 300, dx: -100 },
    { name: 'already at the right edge', width: 640, start: 319, end: 320, dx: -100, next: 'blog' },
    { name: 'already at the left edge', width: 640, start: 2, end: 0, dx: 100, next: 'me' },
  ])('$name', async ({ width, start, end, dx, next }) => {
    const win = new Window();
    try {
      const doc = win.document;
      doc.body.innerHTML = `<div data-carousel-track style="overflow-x:auto"><a href="/works/test"><img alt=""></a></div>
        <button id="me"></button><button id="blog"></button>`;
      const track = doc.querySelector('[data-carousel-track]')!;
      Object.defineProperties(track, { scrollWidth: { value: width }, clientWidth: { value: 320 } });
      track.scrollLeft = start;
      const tabs = [...doc.querySelectorAll('button')];
      tabs[dx < 0 ? 0 : 1].classList.add('is-active');
      const activate = vi.fn();
      new Function('document', 'getComputedStyle', 'getVisiblePillTabs', 'activatePillTabByElement', NAV_SWIPE_SCRIPT)(
        doc, win.getComputedStyle.bind(win), () => tabs, activate,
      );
      const poster = track.querySelector('img')!;
      const dispatch = (type: string, points: string, clientX: number) => {
        poster.dispatchEvent(Object.assign(new win.Event(type, { bubbles: true }), {
          [points]: [{ clientX, clientY: 150 }],
        }));
      };
      dispatch('touchstart', 'touches', 150);
      track.scrollLeft = end;
      dispatch('touchend', 'changedTouches', 150 + dx);
      if (next) expect(activate).toHaveBeenCalledExactlyOnceWith(doc.getElementById(next));
      else expect(activate).not.toHaveBeenCalled();
    } finally {
      await win.happyDOM.close();
    }
  });
});

describe('Wave 14 — Mobile Swipe-Through Navigation (WorkEditor & Add Work Studio)', () => {
  it('ignores hidden [data-work-edit-tablist] ([hidden], display:none, or 0x0 with active layout) and flows 搜索 <-> 新建 (基本信息/评价/主题) -> 库', async () => {
    const win = new Window();
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <nav class="header-space-tabs">
          <a id="pill-lib" class="np-tab-trigger" data-pill-return-link="works-search" href="/@lin?tab=library">库</a>
          <a id="pill-search" class="np-tab-trigger" data-ws-studio-tab="search">搜索</a>
          <a id="pill-create" class="np-tab-trigger is-active" data-ws-studio-tab="create">新建</a>
        </nav>
        <div id="search-panel" data-ws-panel="search" hidden><div id="search-surface">Search results</div></div>
        <div id="create-panel" data-ws-panel="create">
          <div id="create-tablist" data-work-edit-tablist>
            <button id="c-media" role="tab" data-work-edit-tab="media" class="is-active">基本信息</button>
            <button id="c-general" role="tab" data-work-edit-tab="general">评价</button>
            <button id="c-curation" role="tab" data-work-edit-tab="curation">主题</button>
          </div>
          <div id="create-surface"><input id="title-in" type="text" /><textarea id="note-in"></textarea></div>
        </div>
      `;

      const pillLib = doc.getElementById('pill-lib') as unknown as HappyElement;
      const pillSearch = doc.getElementById('pill-search') as unknown as HappyElement;
      const pillCreate = doc.getElementById('pill-create') as unknown as HappyElement;
      const pillTabs = [pillLib, pillSearch, pillCreate];
      const searchPanel = doc.getElementById('search-panel') as unknown as HappyElement;
      const createPanel = doc.getElementById('create-panel') as unknown as HappyElement;
      const createTablist = doc.getElementById('create-tablist') as unknown as HappyElement;
      const cardTabs = ['c-media', 'c-general', 'c-curation'].map(id => doc.getElementById(id) as unknown as HappyElement);

      // Simulate real browser layout rects (visible vs hidden)
      const rectOf = (visible: boolean) => ({ width: visible ? 280 : 0, height: visible ? 44 : 0, top: 0, left: 0, right: visible ? 280 : 0, bottom: visible ? 44 : 0, x: 0, y: 0, toJSON: () => ({}) });
      (doc.body as unknown as { getBoundingClientRect: () => unknown }).getBoundingClientRect = () => rectOf(true);
      const syncRects = () => {
        const visible = !createPanel.hidden && createPanel.style.display !== 'none';
        (createTablist as unknown as { getBoundingClientRect: () => unknown }).getBoundingClientRect = () => rectOf(visible);
        for (const t of cardTabs) (t as unknown as { getBoundingClientRect: () => unknown }).getBoundingClientRect = () => rectOf(visible);
      };
      syncRects();

      // Wire inner card tab clicks
      for (const tab of cardTabs) {
        tab.addEventListener('click', () => {
          for (const t of cardTabs) t.classList.toggle('is-active', t === tab);
        });
      }

      const navigated: string[] = [];
      const activatePill = vi.fn((targetBtn: HappyElement) => {
        if (targetBtn === pillSearch) {
          pillSearch.classList.add('is-active');
          pillCreate.classList.remove('is-active');
          searchPanel.hidden = false;
          createPanel.hidden = true;
          syncRects();
          return true;
        }
        if (targetBtn === pillCreate) {
          pillCreate.classList.add('is-active');
          pillSearch.classList.remove('is-active');
          searchPanel.hidden = true;
          createPanel.hidden = false;
          syncRects();
          return true;
        }
        if (targetBtn === pillLib) {
          navigated.push(pillLib.getAttribute('href') || '');
          return true;
        }
        return false;
      });

      new Function('document', 'getComputedStyle', 'getVisiblePillTabs', 'activatePillTabByElement', NAV_SWIPE_SCRIPT)(
        doc, win.getComputedStyle.bind(win), () => pillTabs, activatePill,
      );

      const createSurface = doc.getElementById('create-surface')!;
      const searchSurface = doc.getElementById('search-surface')!;
      const activeInnerId = () => cardTabs.find(t => t.classList.contains('is-active'))?.id;

      // Input / textarea exclusions remain intact
      dispatchTouchSwipe(win, doc.getElementById('title-in')!, 260, 100);
      dispatchTouchSwipe(win, doc.getElementById('note-in')!, 260, 100);
      expect(activeInnerId()).toBe('c-media');

      // Swipe left: 基本信息 -> 评价 -> 主题 (and stays at 主题 on further swipe left since 新建 is rightmost pill)
      dispatchTouchSwipe(win, createSurface, 260, 100);
      expect(activeInnerId()).toBe('c-general');
      dispatchTouchSwipe(win, createSurface, 260, 100);
      expect(activeInnerId()).toBe('c-curation');
      dispatchTouchSwipe(win, createSurface, 260, 100);
      expect(activeInnerId()).toBe('c-curation');
      expect(activatePill).not.toHaveBeenCalled();

      // Swipe right: 主题 -> 评价 -> 基本信息 -> 搜索 -> 库
      dispatchTouchSwipe(win, createSurface, 100, 260);
      expect(activeInnerId()).toBe('c-general');
      dispatchTouchSwipe(win, createSurface, 100, 260);
      expect(activeInnerId()).toBe('c-media');
      // At index 0 (基本信息): swiping right falls through cleanly to pill tab 搜索!
      dispatchTouchSwipe(win, createSurface, 100, 260);
      expect(pillSearch.classList.contains('is-active')).toBe(true);
      expect(createPanel.hidden).toBe(true);

      // Now on 搜索: hidden Create panel's tablist MUST NOT hijack swipes!
      // Swiping left goes 搜索 -> 新建
      dispatchTouchSwipe(win, searchSurface, 260, 100);
      expect(pillCreate.classList.contains('is-active')).toBe(true);
      expect(createPanel.hidden).toBe(false);

      // Swipe right back to 搜索, then swipe right AGAIN to 库!
      dispatchTouchSwipe(win, createSurface, 100, 260);
      expect(pillSearch.classList.contains('is-active')).toBe(true);

      // Even if hidden via display:none OR collapsed 0x0 rect without [hidden], hidden tablist is ignored
      createPanel.hidden = false;
      createPanel.style.display = 'none';
      syncRects();
      dispatchTouchSwipe(win, searchSurface, 100, 260);
      expect(navigated).toEqual(['/@lin?tab=library']);

      // Also test 0x0 rect (without [hidden] or display:none) while body has layout -> ignored!
      createPanel.style.display = '';
      (createTablist as unknown as { getBoundingClientRect: () => unknown }).getBoundingClientRect = () => rectOf(false);
      dispatchTouchSwipe(win, searchSurface, 100, 260);
      expect(navigated).toEqual(['/@lin?tab=library', '/@lin?tab=library']);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('Work Editor (/@handle/works/:id/edit): swiping right flows 媒体 -> 主题 -> 评价 -> 库 (boundary fallthrough)', async () => {
    const win = new Window();
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <nav class="header-space-tabs">
          <a id="pill-lib" class="np-tab-trigger" data-pill-return-link="work-edit" href="/@lin?tab=library&work=disco">库</a>
          <a id="pill-edit" class="np-tab-trigger is-active" aria-current="page">编辑</a>
        </nav>
        <div id="edit-tablist" data-work-edit-tablist>
          <button id="e-general" role="tab" data-work-edit-tab="general">评价</button>
          <button id="e-curation" role="tab" data-work-edit-tab="curation">主题</button>
          <button id="e-media" role="tab" data-work-edit-tab="media" class="is-active">媒体</button>
        </div>
        <div id="edit-surface">Editor body</div>
      `;
      const pillLib = doc.getElementById('pill-lib') as unknown as HappyElement;
      const pillEdit = doc.getElementById('pill-edit') as unknown as HappyElement;
      const cardTabs = ['e-general', 'e-curation', 'e-media'].map(id => doc.getElementById(id) as unknown as HappyElement);
      for (const tab of cardTabs) {
        tab.addEventListener('click', () => {
          for (const t of cardTabs) t.classList.toggle('is-active', t === tab);
        });
      }
      const activatePill = vi.fn();
      new Function('document', 'getComputedStyle', 'getVisiblePillTabs', 'activatePillTabByElement', NAV_SWIPE_SCRIPT)(
        doc, win.getComputedStyle.bind(win), () => [pillLib, pillEdit], activatePill,
      );

      const surface = doc.getElementById('edit-surface')!;
      // 媒体 -> 主题
      dispatchTouchSwipe(win, surface, 100, 260);
      expect(cardTabs[1].classList.contains('is-active')).toBe(true);
      expect(activatePill).not.toHaveBeenCalled();
      // 主题 -> 评价
      dispatchTouchSwipe(win, surface, 100, 260);
      expect(cardTabs[0].classList.contains('is-active')).toBe(true);
      expect(activatePill).not.toHaveBeenCalled();
      // 评价 -> 库 (falls through cleanly to outer pill return link!)
      dispatchTouchSwipe(win, surface, 100, 260);
      expect(activatePill).toHaveBeenCalledExactlyOnceWith(pillLib);
    } finally {
      await win.happyDOM.close();
    }
  });
});
