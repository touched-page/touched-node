import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLInputElement as HappyInput } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { createWebStore } from '../src/persistence.js';
import { proxyImageUrl } from '../src/i18n.js';
import { renderLibraryWorkbenchEvents } from '../src/client/library-workbench-events.js';
import { renderLibraryWorkbenchSetup } from '../src/client/library-workbench-setup.js';

vi.mock('node:dns/promises', () => {
  const lookup = async () => [{ address: '93.184.216.34', family: 4 }];
  return { default: { lookup }, lookup };
});

const doubanCover = 'https://img1.doubanio.com/view/subject/l/public/s1074291.jpg';
const config = { i18nStrings: { saved: 'Saved', saveFailed: 'Failed', sourceNames: {} } } as Parameters<typeof renderLibraryWorkbenchEvents>[0];

describe('protected image delivery', () => {
  it('proxies covers in article-embedded work cards during SSR', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    app.store.state.works['invisible-cities'].coverUrl = doubanCover;
    const response = await app.request('/articles/art-cities-1');
    expect(response.status).toBe(200);
    const window = new Window();
    try {
      window.document.body.innerHTML = await response.text();
      const covers = Array.from(window.document.querySelectorAll('img.cover-img'));
      expect(covers.length).toBeGreaterThan(0);
      expect(covers.some(img => img.getAttribute('src') === proxyImageUrl(doubanCover))).toBe(true);
      expect(covers.some(img => /^https?:\/\/[^/]*\.doubanio\.com\//i.test(img.getAttribute('src') || ''))).toBe(false);
    } finally { await window.happyDOM.close(); }
  });

  it('proxies protected hosts once and leaves other URLs untouched', () => {
    for (const url of [doubanCover, 'https://i.pximg.net/img/test.jpg', 'https://i0.hdslb.com/bfs/test.jpg']) {
      expect(proxyImageUrl(url)).toBe('/api/proxy/image?url=' + encodeURIComponent(url));
      expect(proxyImageUrl(proxyImageUrl(url))).toBe(proxyImageUrl(url));
    }
    for (const url of ['', undefined, 'data:image/svg+xml,test', 'https://example.com/cover.jpg', 'https://doubanio.com.evil.test/x.jpg']) {
      expect(proxyImageUrl(url)).toBe(url || '');
    }
  });

  it.each([
    [doubanCover, 'https://www.douban.com/'],
    ['https://i0.hdslb.com/bfs/test.jpg', 'https://www.bilibili.com/'],
    ['https://image.bilibili.com/test.jpg', 'https://www.bilibili.com/'],
    ['https://i.pximg.net/img/test.jpg', 'https://www.pixiv.net/'],
    ['https://example.com/test.jpg', 'https://example.com/'],
  ])('uses the source-site Referer for %s', async (url, referer) => {
    const fetcher = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/jpeg' } }));
    vi.stubGlobal('fetch', fetcher);
    try {
      const response = await createWebStore().fetchPublic(url);
      expect(response.ok).toBe(true);
      expect(fetcher).toHaveBeenCalledWith(new URL(url), expect.objectContaining({ headers: expect.objectContaining({ Referer: referer }), signal: expect.any(AbortSignal) }));
    } finally { vi.unstubAllGlobals(); }
  });

  it('renders proxied images while retaining original editable URLs and preview defaults', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const work = app.store.state.works['disco-elysium'];
    work.coverUrl = doubanCover;
    work.backdropUrl = undefined;
    const state = app.store.studyFor('lin').states.find(st => st.workId === work.id)!;
    state.customCoverUrl = undefined;
    state.customBackdropUrl = undefined;
    const window = new Window();
    try {
      const doc = window.document;
      doc.body.innerHTML = await (await app.request(`/@lin/works/${work.id}/edit?tab=media`)).text();
      const cover = doc.querySelector('input[name="customCoverUrl"]') as HappyInput;
      const backdrop = doc.querySelector('input[name="customBackdropUrl"]') as HappyInput;
      const preview = doc.getElementById('pn-edit-cover-preview')!;
      expect(preview.getAttribute('src')).toBe(proxyImageUrl(doubanCover));
      expect(cover.value).toBe('');
      expect(cover.getAttribute('placeholder')).toBe('沿用默认');
      expect(cover.getAttribute('data-default-value')).toBe(doubanCover);
      expect(backdrop.value).toBe('');
      expect(backdrop.getAttribute('placeholder')).toBe('可选，输入图片网址');
      expect(backdrop.getAttribute('data-default-value')).toBe('');
      const reset = new Function('document', 'rebuildCustomSelectMenu', renderLibraryWorkbenchEvents(config) + '\nreturn resetWorkEditPanelInputs;')(doc, () => {});
      const nextCover = 'https://img2.doubanio.com/view/subject/l/public/new.jpg';
      cover.value = nextCover;
      cover.dispatchEvent(new window.Event('input', { bubbles: true }));
      expect(preview.getAttribute('src')).toBe(proxyImageUrl(nextCover));
      expect(backdrop.value).toBe('');
      for (const eventType of ['input', 'change']) {
        cover.value = nextCover;
        cover.dispatchEvent(new window.Event('input', { bubbles: true }));
        preview.setAttribute('data-tp-proxied', '1');
        preview.setAttribute('data-tp-fallback', '1');
        cover.value = '';
        cover.dispatchEvent(new window.Event(eventType, { bubbles: true }));
        expect(preview.getAttribute('src')).toBe(proxyImageUrl(doubanCover));
        expect(preview.hasAttribute('data-tp-proxied')).toBe(false);
        expect(preview.hasAttribute('data-tp-fallback')).toBe(false);
      }
      reset(cover.closest('[data-work-edit-panel]'));
      expect(preview.getAttribute('src')).toBe(proxyImageUrl(doubanCover));
      expect(cover.value).toBe('');
      doc.body.innerHTML = await (await app.request(`/@lin?tab=library&work=${work.id}`)).text();
      const item = doc.querySelector(`[data-pn-work-select="${work.id}"]`)!;
      expect(item.getAttribute('data-pn-cover')).toBe(proxyImageUrl(doubanCover));
      expect(item.getAttribute('data-pn-backdrop')).toBe(proxyImageUrl(doubanCover));
      expect(item.getAttribute('data-pn-has-backdrop')).toBe('false');
      expect(doc.getElementById('pn-stage-boxart')?.getAttribute('src')).toBe(proxyImageUrl(doubanCover));
      const hero = doc.getElementById('pn-stage-hero')!;
      expect(hero.getAttribute('data-backdrop-mode')).toBe('ambient');
      expect(hero.getAttribute('style') || '').not.toContain('background-image');
      expect(hero.querySelector('.pn-hero-bg')?.getAttribute('style')).toContain(proxyImageUrl(doubanCover));
    } finally { await window.happyDOM.close(); }
  });

  it('distinguishes dedicated wide backdrops from ambient cover-aura mode across SSR and work switches', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const wideBackdrop = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_hero.jpg';
    const customWide = 'https://example.com/custom-wide-still.jpg';
    const disco = app.store.state.works['disco-elysium'];
    disco.backdropUrl = wideBackdrop;
    const frieren = app.store.state.works['frieren'];
    frieren.backdropUrl = undefined;
    const frierenState = app.store.studyFor('lin').states.find(st => st.workId === 'frieren')!;
    frierenState.customBackdropUrl = undefined;
    const window = new Window();
    try {
      const doc = window.document;
      // Dedicated work.backdropUrl -> backdrop mode
      doc.body.innerHTML = await (await app.request('/@lin?tab=library&work=disco-elysium')).text();
      const hero = doc.getElementById('pn-stage-hero')!;
      const heroBg = hero.querySelector('.pn-hero-bg') as HTMLElement;
      expect(hero.getAttribute('data-backdrop-mode')).toBe('backdrop');
      expect(hero.getAttribute('style') || '').not.toContain('background-image');
      expect(heroBg?.getAttribute('style')).toContain(wideBackdrop);
      const discoItem = doc.querySelector('[data-pn-work-select="disco-elysium"]')!;
      const frierenItem = doc.querySelector('[data-pn-work-select="frieren"]')!;
      expect(discoItem.getAttribute('data-pn-has-backdrop')).toBe('true');
      expect(frierenItem.getAttribute('data-pn-has-backdrop')).toBe('false');

      // Client-side switch from backdrop work -> ambient work -> backdrop work
      const selectWork = new Function('window', 'document', renderLibraryWorkbenchSetup(config) + '\nreturn selectWorkOnStage;')(window, doc);
      selectWork(frierenItem, true);
      expect(hero.getAttribute('data-backdrop-mode')).toBe('ambient');
      expect(heroBg.style.backgroundImage).toContain(frieren.coverUrl!);
      expect(hero.style.backgroundImage).toBe('');
      selectWork(discoItem, true);
      expect(hero.getAttribute('data-backdrop-mode')).toBe('backdrop');
      expect(heroBg.style.backgroundImage).toContain(wideBackdrop);

      // Custom backdrop on a work without work.backdropUrl -> backdrop mode
      frierenState.customBackdropUrl = customWide;
      doc.body.innerHTML = await (await app.request('/@lin?tab=library&work=frieren')).text();
      const customHero = doc.getElementById('pn-stage-hero')!;
      expect(customHero.getAttribute('data-backdrop-mode')).toBe('backdrop');
      expect(customHero.querySelector('.pn-hero-bg')?.getAttribute('style')).toContain(customWide);
      expect(doc.querySelector('[data-pn-work-select="frieren"]')?.getAttribute('data-pn-has-backdrop')).toBe('true');
    } finally { await window.happyDOM.close(); }
  });

  it('retries external images through the proxy before showing an editorial fallback', async () => {
    const window = new Window();
    try {
      const doc = window.document;
      doc.body.innerHTML = '<img src="https://example.com/cover.jpg" alt="Missing cover" />';
      new Function('window', 'document', renderLibraryWorkbenchSetup(config))(window, doc);
      const img = doc.querySelector('img')!;
      img.dispatchEvent(new window.Event('error'));
      expect(img.getAttribute('src')).toBe('/api/proxy/image?url=' + encodeURIComponent('https://example.com/cover.jpg'));
      expect(img.hasAttribute('data-tp-fallback')).toBe(false);
      img.dispatchEvent(new window.Event('error'));
      expect(img.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
      expect(img.getAttribute('data-tp-fallback')).toBe('1');
      const fallback = img.getAttribute('src');
      img.dispatchEvent(new window.Event('error'));
      expect(img.getAttribute('src')).toBe(fallback);
    } finally { await window.happyDOM.close(); }
  });

  it('resets the boxart retry lifecycle when selecting another work', async () => {
    const window = new Window();
    try {
      const doc = window.document;
      doc.body.innerHTML = `<img id="pn-stage-boxart" src="https://example.com/old.jpg" alt="Old" />
        <button data-pn-work-select="next" data-pn-cover="https://example.com/next.jpg" data-pn-title="Next"></button>`;
      const selectWork = new Function('window', 'document', renderLibraryWorkbenchSetup(config) + '\nreturn selectWorkOnStage;')(window, doc);
      const img = doc.querySelector('img')!;
      img.dispatchEvent(new window.Event('error'));
      img.dispatchEvent(new window.Event('error'));
      expect(img.getAttribute('data-tp-fallback')).toBe('1');
      expect(img.getAttribute('data-tp-proxied')).toBe('1');
      selectWork(doc.querySelector('[data-pn-work-select]'), true);
      expect(img.hasAttribute('data-tp-fallback')).toBe(false);
      expect(img.hasAttribute('data-tp-proxied')).toBe(false);
      expect(img.getAttribute('src')).toBe('https://example.com/next.jpg');
      img.dispatchEvent(new window.Event('error'));
      expect(img.getAttribute('src')).toBe('/api/proxy/image?url=' + encodeURIComponent('https://example.com/next.jpg'));
      img.dispatchEvent(new window.Event('error'));
      expect(img.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
    } finally { await window.happyDOM.close(); }
  });
});
