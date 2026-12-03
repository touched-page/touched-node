import { describe, expect, it, vi } from 'vitest';
import {
  Window,
  type HTMLButtonElement as HappyButton,
  type HTMLElement as HappyElement,
  type HTMLImageElement as HappyImg,
  type HTMLInputElement as HappyInput,
  type HTMLSelectElement as HappySelect,
} from 'happy-dom';
import { createWebApp, getAppJs } from '../src/index.js';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';
import { withDisplayContext } from '../src/i18n.js';
import type { RenderDisplayContext } from '../src/layout.js';
import { renderWorkEditCoverPicker } from '../src/views/work-edit-sections.js';
import { collectWorkSourceCovers, type SourceRefWithCover } from '../src/views/work-edit-sources.js';
import type { DemoWork } from '../src/data.js';

const EMOJI_PRES_RE = /\p{Emoji_Presentation}/u;
const EXTENDED_PICT_RE = /\p{Extended_Pictographic}/u;

const mkRef = (id: string, ns: SourceRefWithCover['namespace'], url: string, cover?: string, extra: Partial<SourceRefWithCover> = {}): SourceRefWithCover => ({
  id, workId: 'test-work', namespace: ns, label: ns, externalId: id, canonicalUrl: url,
  extractedTitle: 'Test Work', ...(cover !== undefined ? { extractedCoverUrl: cover } : {}), ...extra,
});

const mkWork = (sourceRefs: SourceRefWithCover[], overrides: Partial<DemoWork> = {}): DemoWork => ({
  id: 'test-work', primaryTitle: 'Test Work', titlesI18n: {}, category: 'game', subtype: 'RPG',
  releaseYear: 2024, creatorText: 'Studio', coverUrl: sourceRefs[0]?.extractedCoverUrl ?? undefined,
  isNsfw: false, ratingAverage: '', ratingCount: 0, sourceRefs, topicTags: [], impressions: [], articles: [],
  ...overrides,
});

const mkDisplay = (overrides: Partial<RenderDisplayContext> = {}): RenderDisplayContext => ({
  locale: 'zh-CN', viewer: null, avatars: {}, nsfwMode: 'blur', ...overrides,
});

function mountEditPage(html: string, url: string) {
  const win = new Window({ url });
  win.document.documentElement.innerHTML = html;
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

function runInlineClientScript(win: Window, fetchImpl?: typeof fetch) {
  const doc = win.document;
  const scripts = doc.querySelectorAll('script');
  const lastScript = scripts[scripts.length - 1];
  const script = lastScript?.getAttribute('src')?.startsWith('/assets/app.')
    ? getAppJs()
    : (lastScript?.textContent ?? '');
  new Function(
    'window', 'document', 'location', 'history', 'localStorage', 'sessionStorage', 'fetch',
    'requestAnimationFrame', 'getComputedStyle', 'Event', 'CustomEvent', 'URL', 'URLSearchParams', 'queueMicrotask',
    script,
  )(
    win, doc, win.location, win.history, win.localStorage, win.sessionStorage, fetchImpl ?? vi.fn(),
    (cb: FrameRequestCallback) => { cb(0); return 0; }, win.getComputedStyle.bind(win),
    win.Event, win.CustomEvent, URL, URLSearchParams, queueMicrotask,
  );
}

describe('Work Editor Tab 3 — Multi-Source Cover Quick-Picker', () => {
  it('omits picker for < 2 distinct valid https covers, deduplicates URLs, and enforces owner visibility', () => {
    const refs: SourceRefWithCover[] = [
      mkRef('sr-1', 'steam', 'https://store.steampowered.com/app/632470/', 'https://shared.fastly.steamstatic.com/steam-cover.jpg'),
      mkRef('sr-2', 'bangumi', 'https://bgm.tv/subject/292970', '  https://shared.fastly.steamstatic.com/steam-cover.jpg  '),
      mkRef('sr-3', 'web', 'https://example.test/work', 'http://insecure.example/cover.jpg'),
      mkRef('sr-4', 'web', 'https://example.test/data', 'data:image/png;base64,AAAA'),
    ];
    const emptyHtml = withDisplayContext(mkDisplay(), () =>
      renderWorkEditCoverPicker({ work: mkWork(refs), defaultCoverUrl: refs[0].extractedCoverUrl }),
    );
    expect(emptyHtml).toBe('');

    const ownerRefs: SourceRefWithCover[] = [
      refs[0],
      mkRef('sr-other', 'web', 'https://private-blog.example/post', 'https://private-blog.example/cover.jpg', { createdByUserId: 'user-other' }),
    ];
    expect(collectWorkSourceCovers(ownerRefs, { ownerUserId: 'user-owner' })).toHaveLength(1);
    expect(collectWorkSourceCovers(ownerRefs, { ownerUserId: 'user-other' })).toHaveLength(2);
  });

  it('renders 48x72px 2:3 cards with official circular source badges, plain 5-locale copy, zero emojis, and Dark/Light CSS', () => {
    const refs: SourceRefWithCover[] = [
      mkRef('sr-steam', 'steam', 'https://store.steampowered.com/app/632470/', 'https://shared.fastly.steamstatic.com/disco.jpg', { label: 'Steam' }),
      mkRef('sr-douban', 'douban', 'https://www.douban.com/game/34861910/', 'https://img9.doubanio.com/view/subject/l/public/s34861910.jpg', { label: '豆瓣' }),
    ];
    const work = mkWork(refs, { coverUrl: refs[0].extractedCoverUrl });
    const expectedLabels = {
      'zh-CN': '来源封面', 'zh-TW': '來源封面', ja: 'ソースのカバー', ko: '출처 커버', en: 'Source covers',
    };

    for (const [locale, label] of Object.entries(expectedLabels)) {
      const html = withDisplayContext(mkDisplay({ locale }), () =>
        renderWorkEditCoverPicker({ work, customCoverUrl: '', defaultCoverUrl: work.coverUrl }),
      );
      expect(html).toContain(label);
      expect(EMOJI_PRES_RE.test(html)).toBe(false);
      expect(EXTENDED_PICT_RE.test(html)).toBe(false);
      const win = new Window();
      try {
        win.document.body.innerHTML = html;
        const cards = Array.from(win.document.querySelectorAll('[data-cover-picker-option]'));
        expect(cards).toHaveLength(2);
        expect(cards[0].classList.contains('is-selected')).toBe(true);
        expect(cards[0].getAttribute('aria-pressed')).toBe('true');
        expect(cards[1].getAttribute('aria-pressed')).toBe('false');
        expect(cards[0].querySelector('.pn-cover-pick-badge svg')?.getAttribute('width')).toBe('16');
        expect(cards[1].querySelector('.pn-cover-pick-badge svg')?.getAttribute('width')).toBe('16');
        expect(cards[0].querySelector('img')?.getAttribute('src')).toBe(refs[0].extractedCoverUrl);
        expect(cards[1].querySelector('img')?.getAttribute('src')).toContain('/api/proxy/image?url=');
        expect(cards[0].querySelector('img')?.hasAttribute('data-no-proxy')).toBe(false);
        expect(cards[1].querySelector('img')?.hasAttribute('data-no-proxy')).toBe(false);
      } finally {
        win.happyDOM.close();
      }
    }

    expect(GLOBAL_STUDY_CSS).toContain('.pn-cover-pick-card');
    expect(GLOBAL_STUDY_CSS).toContain('width: 48px; height: 72px;');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .pn-cover-pick-card');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-cover-pick-thumb.is-nsfw-blurred > img');
  });

  it('enforces NSFW no-proxy + blur/show rules and hides source-only NSFW covers on safe targets', () => {
    const safeSteam = mkRef('sr-steam', 'steam', 'https://store.steampowered.com/app/100/', 'https://shared.fastly.steamstatic.com/safe.jpg');
    const safeBgm = mkRef('sr-bgm', 'bangumi', 'https://bgm.tv/subject/200', 'https://lain.bgm.tv/pic/cover/c/safe.jpg');
    const nsfwDouban = mkRef('sr-db-nsfw', 'douban', 'https://www.douban.com/game/300/', 'https://img9.doubanio.com/view/subject/l/public/nsfw-art.jpg', { isNsfw: true });

    expect(withDisplayContext(mkDisplay({ nsfwMode: 'blur' }), () =>
      renderWorkEditCoverPicker({ work: mkWork([safeSteam, nsfwDouban], { isNsfw: false }), effectiveNsfw: false, coverNoProxy: false }),
    )).toBe('');

    const safeOnly = withDisplayContext(mkDisplay({ nsfwMode: 'blur' }), () =>
      renderWorkEditCoverPicker({ work: mkWork([safeSteam, safeBgm, nsfwDouban], { isNsfw: false }), effectiveNsfw: false, coverNoProxy: false }),
    );
    expect(safeOnly).toContain(safeSteam.extractedCoverUrl!);
    expect(safeOnly).toContain(safeBgm.extractedCoverUrl!);
    expect(safeOnly).not.toContain(nsfwDouban.extractedCoverUrl!);

    // Duplicate URL shared by a safe ref and a source-NSFW ref merges as NSFW and hides on safe target.
    expect(withDisplayContext(mkDisplay({ nsfwMode: 'blur' }), () =>
      renderWorkEditCoverPicker({
        work: mkWork([safeSteam, { ...safeBgm, extractedCoverUrl: nsfwDouban.extractedCoverUrl }, nsfwDouban], { isNsfw: false }),
        effectiveNsfw: false, coverNoProxy: false,
      }),
    )).toBe('');

    const nsfwWork = mkWork([safeSteam, nsfwDouban], { isNsfw: true });
    for (const mode of ['blur', 'show'] as const) {
      const html = withDisplayContext(mkDisplay({ nsfwMode: mode }), () =>
        renderWorkEditCoverPicker({ work: nsfwWork, effectiveNsfw: true, coverNoProxy: true }),
      );
      const win = new Window();
      try {
        win.document.body.innerHTML = html;
        const imgs = Array.from(win.document.querySelectorAll('img'));
        expect(imgs).toHaveLength(2);
        for (const img of imgs) {
          expect(img.getAttribute('data-no-proxy')).toBe('1');
          expect(img.getAttribute('data-nsfw-img')).toBe('1');
          expect(img.getAttribute('src')).not.toContain('/api/proxy/image');
        }
        expect(imgs[1].getAttribute('src')).toBe(nsfwDouban.extractedCoverUrl);
        expect(win.document.querySelectorAll('.pn-cover-pick-thumb.is-nsfw-blurred')).toHaveLength(mode === 'blur' ? 2 : 0);
      } finally {
        win.happyDOM.close();
      }
    }
  });

  it('populates customCoverUrl, highlights ring, live-previews left poster, marks dirty, and resets via ↺', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const work = app.store.state.works['disco-elysium'];
    work.isNsfw = false;
    work.coverUrl = 'https://shared.fastly.steamstatic.com/disco-steam.jpg';
    work.sourceRefs = [
      { ...work.sourceRefs[0], extractedCoverUrl: 'https://shared.fastly.steamstatic.com/disco-steam.jpg' },
      { ...work.sourceRefs[1], extractedCoverUrl: 'https://img9.doubanio.com/view/subject/l/public/disco-db.jpg' },
      { ...work.sourceRefs[2], extractedCoverUrl: 'https://lain.bgm.tv/pic/cover/c/disco-bgm.jpg' },
    ];
    app.store.studyFor('lin').states.find((s) => s.workId === 'disco-elysium')!.customCoverUrl = undefined;

    const html = await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text();
    const { win, doc, close } = mountEditPage(html, 'http://localhost/@lin/works/disco-elysium/edit?tab=media');
    try {
      const coverInEl = doc.querySelector('[data-edit-cover-input]');
      expect(coverInEl?.closest('.pn-edit-input-with-reset')?.nextElementSibling?.hasAttribute('data-work-cover-picker')).toBe(true);
      runInlineClientScript(win);

      const panel = doc.querySelector('[data-work-edit-panel="media"]') as unknown as HappyElement;
      const coverIn = doc.querySelector('[data-edit-cover-input]') as unknown as HappyInput;
      const previewImg = doc.getElementById('pn-edit-cover-preview') as unknown as HappyImg;
      const dirtyHint = doc.querySelector('[data-work-edit-dirty-hint]') as unknown as HappyElement;
      const cards = Array.from(doc.querySelectorAll('[data-cover-picker-option]')) as unknown as HappyButton[];
      expect(cards).toHaveLength(3);
      expect(cards[0].classList.contains('is-selected')).toBe(true);
      expect(panel.getAttribute('data-panel-dirty')).toBeNull();

      cards[1].click();
      expect(coverIn.value).toBe('https://img9.doubanio.com/view/subject/l/public/disco-db.jpg');
      expect(cards[1].classList.contains('is-selected')).toBe(true);
      expect(cards[1].getAttribute('aria-pressed')).toBe('true');
      expect(cards[0].classList.contains('is-selected')).toBe(false);
      expect(previewImg.getAttribute('src')).toBe('/api/proxy/image?url=' + encodeURIComponent(coverIn.value));
      expect(panel.getAttribute('data-panel-dirty')).toBe('true');
      expect(dirtyHint.hidden).toBe(false);

      cards[2].click();
      expect(coverIn.value).toBe('https://lain.bgm.tv/pic/cover/c/disco-bgm.jpg');
      expect(cards[2].classList.contains('is-selected')).toBe(true);
      expect(previewImg.getAttribute('src')).toBe('https://lain.bgm.tv/pic/cover/c/disco-bgm.jpg');

      const resetBtn = coverIn.closest('.pn-edit-input-with-reset')?.querySelector('[data-reset-field-btn]') as unknown as HappyButton;
      resetBtn.click();
      expect(coverIn.value).toBe('');
      expect(cards[0].classList.contains('is-selected')).toBe(true);
      expect(cards[2].classList.contains('is-selected')).toBe(false);
      expect(previewImg.getAttribute('src')).toBe('https://shared.fastly.steamstatic.com/disco-steam.jpg');
      expect(panel.getAttribute('data-panel-dirty')).toBeNull();
      expect(dirtyHint.hidden).toBe(true);
    } finally {
      await close();
    }
  });

  it('blocks source-NSFW selection on safe targets and never schedules a transient /api/proxy/image request on customNsfw toggle', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const work = app.store.state.works['disco-elysium'];
    const safeSteamUrl = 'https://shared.fastly.steamstatic.com/safe-default.jpg';
    const nsfwDoubanUrl = 'https://img9.doubanio.com/view/subject/l/public/nsfw-secret.jpg';
    work.isNsfw = false;
    work.coverUrl = safeSteamUrl;
    work.sourceRefs = [
      { ...work.sourceRefs[0], extractedCoverUrl: safeSteamUrl, isNsfw: false },
      { ...work.sourceRefs[1], extractedCoverUrl: nsfwDoubanUrl, isNsfw: true },
    ];
    const st = app.store.studyFor('lin').states.find((s) => s.workId === 'disco-elysium')!;
    st.customCoverUrl = undefined;
    st.customNsfw = null;

    const html = await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text();
    const { win, doc, close } = mountEditPage(html, 'http://localhost/@lin/works/disco-elysium/edit?tab=media');
    try {
      const previewImg = doc.getElementById('pn-edit-cover-preview') as unknown as HappyImg;
      const recordedPreviewSrcs: string[] = [];
      const origSetAttr = previewImg.setAttribute.bind(previewImg);
      previewImg.setAttribute = ((name: string, value: string) => {
        if (name.toLowerCase() === 'src') recordedPreviewSrcs.push(String(value));
        return origSetAttr(name, value);
      }) as typeof previewImg.setAttribute;

      runInlineClientScript(win);

      // Safe target hides source-only NSFW option -> picker omitted.
      expect(doc.querySelector('[data-work-cover-picker]')).toBeNull();

      // Even if a flagged button were injected on a safe target, clicking it is strictly refused.
      const coverIn = doc.querySelector('[data-edit-cover-input]') as unknown as HappyInput;
      const fakeBtn = doc.createElement('button');
      fakeBtn.setAttribute('data-cover-picker-option', '');
      fakeBtn.setAttribute('data-cover-url', nsfwDoubanUrl);
      fakeBtn.setAttribute('data-cover-source-nsfw', 'true');
      doc.body.appendChild(fakeBtn);
      (fakeBtn as unknown as HappyButton).click();
      expect(coverIn.value).toBe('');
      fakeBtn.remove();

      // Enable personal NSFW -> picker reveals both cards direct/no-proxy + blurred.
      const customNsfwSel = doc.querySelector('[data-edit-custom-nsfw]') as unknown as HappySelect;
      customNsfwSel.value = 'true';
      customNsfwSel.dispatchEvent(new win.Event('change', { bubbles: true }));

      const cards = Array.from(doc.querySelectorAll('[data-cover-picker-option]')) as unknown as HappyButton[];
      expect(cards).toHaveLength(2);
      for (const card of cards) {
        const img = card.querySelector('img') as unknown as HappyImg;
        expect(img.getAttribute('data-no-proxy')).toBe('1');
        expect(img.getAttribute('src')).not.toContain('/api/proxy/image');
        expect(card.querySelector('[data-cover-pick-thumb]')?.classList.contains('is-nsfw-blurred')).toBe(true);
      }

      // Click source-NSFW Douban card -> direct preview, zero proxy.
      cards[1].click();
      expect(coverIn.value).toBe(nsfwDoubanUrl);
      expect(previewImg.getAttribute('src')).toBe(nsfwDoubanUrl);
      expect(previewImg.getAttribute('data-no-proxy')).toBe('1');

      // Disable personal NSFW -> capture guard clears picked NSFW URL BEFORE bubble preview runs.
      customNsfwSel.value = '';
      customNsfwSel.dispatchEvent(new win.Event('change', { bubbles: true }));
      expect(coverIn.value).toBe('');
      expect(doc.querySelector('[data-work-cover-picker]')).toBeNull();
      expect(previewImg.getAttribute('src')).toBe(safeSteamUrl);
      expect(doc.querySelector('[data-work-edit-panel="media"]')?.getAttribute('data-panel-dirty')).toBeNull();

      expect(recordedPreviewSrcs.some((src) => src.includes('/api/proxy/image') && src.includes('nsfw-secret'))).toBe(false);
    } finally {
      await close();
    }
  });

  it('dynamically mounts and unmounts cover picker when sources are linked and unlinked via AJAX', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const work = app.store.state.works.frieren;
    work.isNsfw = false;
    work.coverUrl = 'https://lain.bgm.tv/pic/cover/c/frieren-bgm.jpg';
    work.sourceRefs = [{ ...work.sourceRefs[0], extractedCoverUrl: 'https://lain.bgm.tv/pic/cover/c/frieren-bgm.jpg' }];

    const html = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
    const { win, doc, close } = mountEditPage(html, 'http://localhost/@lin/works/frieren/edit?tab=media');
    try {
      const fetchMock = vi.fn(async (input: string) => new Response(
        JSON.stringify(
          input.endsWith('/sources')
            ? {
                ok: true, status: 'linked', workId: 'frieren', canonicalKey: 'frieren', verified: true,
                badge: { label: 'DB', bg: '#00B51D', fg: '#FFFFFF', icon: 'douban' },
                sourceRef: {
                  id: 'sr-db-frieren', workId: 'frieren', namespace: 'douban', label: '豆瓣', externalId: '36100472',
                  canonicalUrl: 'https://movie.douban.com/subject/36100472/', extractedTitle: '葬送的芙莉莲',
                  extractedCoverUrl: 'https://img9.doubanio.com/view/photo/s_ratio_poster/frieren.jpg',
                },
                message: '已关联新来源',
              }
            : { ok: true, status: 'unlinked', workId: 'frieren', canonicalKey: 'frieren', message: '已移除该来源' },
        ),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ));

      runInlineClientScript(win, fetchMock as unknown as typeof fetch);
      expect(doc.querySelector('[data-work-cover-picker]')).toBeNull();

      (doc.querySelector('[data-source-link-input]') as unknown as HappyInput).value = 'douban:36100472';
      (doc.querySelector('[data-source-link-submit]') as unknown as HappyButton).click();
      await new Promise((r) => setTimeout(r, 10));

      const cards = Array.from(doc.querySelectorAll('[data-cover-picker-option]')) as unknown as HappyButton[];
      expect(cards).toHaveLength(2);
      expect(cards[1].getAttribute('data-cover-url')).toBe('https://img9.doubanio.com/view/photo/s_ratio_poster/frieren.jpg');

      (doc.querySelector('[data-source-unlink-btn="sr-db-frieren"]') as unknown as HappyButton).click();
      await new Promise((r) => setTimeout(r, 10));
      expect(doc.querySelector('[data-work-cover-picker]')).toBeNull();
    } finally {
      await close();
    }
  });
});
