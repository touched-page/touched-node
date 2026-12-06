import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { SHELF_PICKER_MESSAGES } from '../src/locales/shelf-picker.js';
import { PROTOCOL_MESSAGES } from '../src/locales/protocol.js';
import {
  buildShelfMaterializePayload,
  filterShelfItems,
  normalizeShelfUsername,
  parseAnilistCollectionPage,
  parseBangumiCollectionsPage,
} from '../src/client/catalog-shelf-picker.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

describe('Wave 54 — Unified Curated External Shelf Picker & Honest Import Quota UI', () => {
  it('ships plain factual 5-locale copy with zero color emojis or banned terms', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    const shelfKeys = Object.keys(SHELF_PICKER_MESSAGES['zh-CN']) as Array<keyof (typeof SHELF_PICKER_MESSAGES)['zh-CN']>;
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const dict = SHELF_PICKER_MESSAGES[locale];
      for (const key of shelfKeys) {
        const val = dict[key];
        expect(val.trim().length, `${locale}.${key} non-empty`).toBeGreaterThan(0);
        expect(emojiRe.test(val), `${locale}.${key} no emoji`).toBe(false);
        expect(val, `${locale}.${key} no 书房`).not.toContain('书房');
      }
      expect(dict['shelfPicker.scoreHigh']).toContain('{count}');
      expect(dict['shelfPicker.scoreAll']).toContain('{count}');
      expect(dict['shelfPicker.tabUnimported']).toContain('{count}');
      expect(dict['shelfPicker.tabInLibrary']).toContain('{count}');

      const proto = PROTOCOL_MESSAGES[locale];
      expect(proto['protocol.importQuotaPartial']).toContain('{works}');
      expect(proto['protocol.importQuotaPartial']).toContain('{limit}');
      expect(proto['protocol.importQuotaPartial']).toContain('{skipped}');
      expect(proto['protocol.importQuotaZero']).toContain('{limit}');
      expect(proto['protocol.importQuotaZero']).toContain('{skipped}');
      expect(emojiRe.test(proto['protocol.importQuotaPartial'])).toBe(false);
      expect(emojiRe.test(proto['protocol.importQuotaZero'])).toBe(false);
    }
  });

  it('normalizes usernames, parses Bangumi & AniList pages, filters high-score & NSFW cleanly, and builds unrated materialize payloads', () => {
    expect(normalizeShelfUsername('bangumi', 'https://bgm.tv/user/sai/')).toBe('sai');
    expect(normalizeShelfUsername('bangumi', '@sai')).toBe('sai');
    expect(normalizeShelfUsername('anilist', 'https://anilist.co/user/matchai/animelist')).toBe('matchai');
    expect(normalizeShelfUsername('anilist', 'bad user name')).toBe('');

    const bgmParsed = parseBangumiCollectionsPage({
      total: 60,
      offset: 0,
      data: [
        {
          subject_id: 5118,
          subject_type: 2,
          rate: 9,
          subject: {
            id: 5118,
            type: 2,
            name: 'AKIRA',
            name_cn: '阿基拉',
            date: '1988-07-16',
            images: { large: 'https://lain.bgm.tv/pic/cover/l/4f/fb/5118_bhfEM.jpg' },
          },
        },
        {
          subject_id: 9999,
          subject_type: 4,
          rate: 8,
          subject: {
            id: 9999,
            type: 4,
            name: 'Adult VN',
            name_cn: '',
            date: '2020-01-01',
            nsfw: true,
            images: { large: 'https://evil.example/nsfw.jpg' },
          },
        },
        {
          subject_id: 557818,
          subject_type: 2,
          rate: 6,
          subject: {
            id: 557818,
            type: 2,
            name: 'Shaun 3',
            name_cn: '小羊肖恩3',
            date: '2026-09-18',
            images: { large: 'https://lain.bgm.tv/r/400/pic/cover/l/00/40/557818_R3xCC.jpg' },
          },
        },
      ],
    }, 'zh-CN');
    expect(bgmParsed.hasMore).toBe(true);
    expect(bgmParsed.items).toHaveLength(3);
    expect(bgmParsed.items[0]).toMatchObject({
      sourceKey: 'bangumi:5118',
      title: '阿基拉',
      mediaType: 'film',
      subtype: 'anime',
      releaseYear: 1988,
      userScore: 9,
      isHighScore: true,
      isNsfw: false,
    });
    expect(bgmParsed.items[1]).toMatchObject({
      sourceKey: 'bangumi:9999',
      isNsfw: true,
      coverUrl: '', // evil host stripped!
      isHighScore: true,
    });
    expect(bgmParsed.items[2]!.isHighScore).toBe(false);

    // High-score filter with hideNsfw excludes both rate<8 and NSFW
    const filtered = filterShelfItems(bgmParsed.items, { scoreMode: 'high', tab: 'unimported', hideNsfw: true });
    expect(filtered.map((x) => x.sourceKey)).toEqual(['bangumi:5118']);

    // Materialize payload NEVER carries rating or systemList (always enters unrated ready!)
    const matPayload = buildShelfMaterializePayload(bgmParsed.items[0]!);
    expect(matPayload).toEqual({
      namespace: 'bangumi',
      externalId: '5118',
      title: '阿基拉',
      altTitles: { 'zh-CN': ['阿基拉'], ja: ['AKIRA'] },
      mediaType: 'film',
      subtype: 'anime',
      releaseYear: 1988,
      coverUrl: 'https://lain.bgm.tv/pic/cover/l/4f/fb/5118_bhfEM.jpg',
      canonicalUrl: 'https://bgm.tv/subject/5118',
      isNsfw: false,
    });
    expect(matPayload).not.toHaveProperty('rating');
    expect(matPayload).not.toHaveProperty('systemList');

    // AniList deduplication across custom lists & ANIME + MANGA parsing
    const alParsed = parseAnilistCollectionPage({
      data: {
        anime: {
          hasNextChunk: true,
          lists: [
            {
              entries: [
                {
                  score: 90,
                  media: {
                    id: 1,
                    type: 'ANIME',
                    format: 'TV',
                    isAdult: false,
                    startDate: { year: 1998 },
                    title: { native: 'カウボーイビバップ', romaji: 'Cowboy Bebop', english: 'Cowboy Bebop' },
                    coverImage: { extraLarge: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1.jpg' },
                  },
                },
              ],
            },
            {
              entries: [
                {
                  score: 95,
                  media: {
                    id: 1,
                    type: 'ANIME',
                    format: 'TV',
                    isAdult: false,
                    startDate: { year: 1998 },
                    title: { native: 'カウボーイビバップ', romaji: 'Cowboy Bebop', english: 'Cowboy Bebop' },
                    coverImage: { extraLarge: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1.jpg' },
                  },
                },
              ],
            },
          ],
        },
        manga: {
          hasNextChunk: false,
          lists: [
            {
              entries: [
                {
                  score: 70,
                  media: {
                    id: 30002,
                    type: 'MANGA',
                    format: 'MANGA',
                    isAdult: true,
                    startDate: { year: 1989 },
                    title: { native: 'ベルセルク', romaji: 'Berserk', english: 'Berserk' },
                    coverImage: { large: 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/b30002.jpg' },
                  },
                },
              ],
            },
          ],
        },
      },
    }, 'en');
    expect(alParsed.hasNextAnime).toBe(true);
    expect(alParsed.hasNextManga).toBe(false);
    expect(alParsed.items).toHaveLength(2);
    expect(alParsed.items[0]).toMatchObject({
      sourceKey: 'anilist:anime/1',
      title: 'Cowboy Bebop',
      userScore: 95,
      isHighScore: true,
      canonicalUrl: 'https://anilist.co/anime/1',
    });
    expect(alParsed.items[1]).toMatchObject({
      sourceKey: 'anilist:manga/30002',
      mediaType: 'book',
      subtype: 'comic',
      isNsfw: true,
      userScore: 70,
      isHighScore: false,
    });
  });

  it('hides external shelf picker for guests and supports full Bangumi + AniList interactive 1-by-1 picking with overlay, NSFW Option A, and pagination', async () => {
    const guestApp = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const guestHtml = await (await guestApp.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();
    expect(guestHtml).not.toContain('data-ws-shelf-trigger');
    expect(guestHtml).not.toContain('data-ws-shelf-section');

    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    const win = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      win.localStorage.setItem('tp-catalog-byok-v1', JSON.stringify({ bangumiToken: 'bgm_secret_tok' }));
      const seenBgmAuth: string[] = [];
      const overlayRequests: string[][] = [];
      const materialized: Array<Record<string, unknown>> = [];

      (win as unknown as { fetch: typeof fetch }).fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.startsWith('https://api.bgm.tv/v0/users/sai/collections')) {
          const hdrs = (init?.headers || {}) as Record<string, string>;
          seenBgmAuth.push(hdrs.Authorization || '');
          const isPage2 = url.includes('offset=3');
          if (!isPage2) {
            return new Response(
              JSON.stringify({
                total: 4,
                offset: 0,
                data: [
                  {
                    subject_id: 5118,
                    subject_type: 2,
                    rate: 9,
                    subject: {
                      id: 5118,
                      type: 2,
                      name: 'AKIRA',
                      name_cn: '阿基拉',
                      date: '1988-07-16',
                      images: { large: 'https://lain.bgm.tv/pic/cover/l/4f/fb/5118_bhfEM.jpg' },
                    },
                  },
                  {
                    subject_id: 253,
                    subject_type: 2,
                    rate: 10,
                    subject: {
                      id: 253,
                      type: 2,
                      name: 'Cowboy Bebop',
                      name_cn: '星际牛仔',
                      date: '1998-04-03',
                      images: { large: 'https://lain.bgm.tv/pic/cover/l/c2/4c/253.jpg' },
                    },
                  },
                  {
                    subject_id: 557818,
                    subject_type: 2,
                    rate: 6,
                    subject: {
                      id: 557818,
                      type: 2,
                      name: 'Shaun 3',
                      name_cn: '小羊肖恩3',
                      date: '2026-09-18',
                      nsfw: true,
                      images: { large: 'https://lain.bgm.tv/pic/cover/l/00/40/557818.jpg' },
                    },
                  },
                ],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          return new Response(
            JSON.stringify({
              total: 4,
              offset: 3,
              data: [
                {
                  subject_id: 329254,
                  subject_type: 6,
                  rate: 8,
                  subject: {
                    id: 329254,
                    type: 6,
                    name: 'Spirited Away Stage',
                    name_cn: '舞台剧 千与千寻',
                    date: '2022-03-02',
                    images: { large: 'https://lain.bgm.tv/pic/cover/l/da/a4/329254.jpg' },
                  },
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url === 'https://graphql.anilist.co') {
          return new Response(
            JSON.stringify({
              data: {
                anime: {
                  hasNextChunk: false,
                  lists: [
                    {
                      entries: [
                        {
                          score: 92,
                          media: {
                            id: 79,
                            type: 'ANIME',
                            format: 'TV',
                            isAdult: false,
                            startDate: { year: 2005 },
                            title: { native: 'SHUFFLE!', romaji: 'SHUFFLE!', english: 'SHUFFLE!' },
                            coverImage: { extraLarge: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/nx79.jpg' },
                          },
                        },
                      ],
                    },
                  ],
                },
                manga: { hasNextChunk: false, lists: [] },
              },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url === '/works/catalog-overlay') {
          const parsed = JSON.parse(String(init?.body || '{}')) as { keys: string[] };
          overlayRequests.push(parsed.keys);
          const overlay: Record<string, unknown> = {};
          if (parsed.keys.includes('bangumi:253')) {
            overlay['bangumi:253'] = { existingWorkId: 'w_bebop', existingPublicId: 'pub253', inLibrary: true };
          }
          return new Response(JSON.stringify({ overlay }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (url === '/works/catalog-materialize') {
          const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
          materialized.push(parsed);
          return new Response(
            JSON.stringify({ ok: true, publicId: 'pub5118', canonicalPath: '/works/pub5118', inLibrary: true }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
      }) as unknown as typeof fetch;

      bootWebScript(win, html);

      // Open panel via trigger button
      const trigger = win.document.querySelector('[data-ws-shelf-trigger]') as HTMLButtonElement;
      const section = win.document.querySelector('[data-ws-shelf-section]') as HTMLElement;
      expect(trigger).toBeTruthy();
      expect(section.hidden).toBe(true);
      trigger.click();
      expect(section.hidden).toBe(false);
      expect(section.querySelector('[data-ws-steam-import-all]')).toBeNull();
      expect(section.querySelector('[data-ws-shelf-import-all]')).toBeNull();

      // Load Bangumi shelf for "sai"
      const input = section.querySelector('[data-ws-shelf-username]') as HTMLInputElement;
      const form = section.querySelector('[data-ws-shelf-form]') as HTMLFormElement;
      input.value = 'sai';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => {
        expect(section.querySelectorAll('[data-ws-shelf-row]').length).toBe(1);
      });
      // BYOK token attached automatically, overlay checked, defaults to 高分优先 + 未入库 (shows 阿基拉 only; 星际牛仔 is in library; 小羊肖恩3 is rate 6)
      expect(seenBgmAuth[0]).toBe('Bearer bgm_secret_tok');
      expect(overlayRequests[0]).toEqual(['bangumi:5118', 'bangumi:253', 'bangumi:557818']);
      expect(section.querySelector('[data-ws-shelf-score="high"]')?.textContent).toBe('高分优先 (2)');
      expect(section.querySelector('[data-ws-shelf-score="all"]')?.textContent).toBe('全部 (3)');
      expect(section.querySelector('[data-ws-shelf-tab="unimported"]')?.textContent).toBe('未入库 (1)');
      expect(section.querySelector('[data-ws-shelf-tab="in_library"]')?.textContent).toBe('已在库中 (1)');
      expect(section.querySelector('[data-ws-shelf-score-ref]')?.textContent).toBe('Bangumi 9 分');

      // Click per-row "+ 入库" -> materializes unrated ready (no rating/systemList)
      const addBtn = section.querySelector('[data-ws-shelf-add="bangumi:5118"]') as HTMLButtonElement;
      addBtn.click();
      await vi.waitFor(() => {
        expect(section.querySelector('[data-ws-shelf-tab="unimported"]')?.textContent).toBe('未入库 (0)');
      });
      expect(materialized[0]).toMatchObject({
        namespace: 'bangumi',
        externalId: '5118',
        title: '阿基拉',
        mediaType: 'film',
        canonicalUrl: 'https://bgm.tv/subject/5118',
        isNsfw: false,
      });
      expect(materialized[0]).not.toHaveProperty('rating');
      expect(materialized[0]).not.toHaveProperty('systemList');
      expect(section.querySelector('[data-ws-shelf-row="bangumi:5118"] a[data-added="true"]')?.getAttribute('href')).toBe('/works/pub5118');

      // Load more fetches page 2 and appends high-score item (舞台剧 千与千寻)
      const moreBtn = section.querySelector('[data-ws-shelf-more]') as HTMLButtonElement;
      expect(moreBtn).toBeTruthy();
      moreBtn.click();
      await vi.waitFor(() => {
        expect(section.querySelector('[data-ws-shelf-row="bangumi:329254"]')).toBeTruthy();
      });

      // Switch to 全部 -> NSFW item renders with data-no-proxy="1" and blur veil
      (section.querySelector('[data-ws-shelf-score="all"]') as HTMLButtonElement).click();
      const nsfwRow = section.querySelector('[data-ws-shelf-row="bangumi:557818"]');
      expect(nsfwRow).toBeTruthy();
      const nsfwImg = nsfwRow?.querySelector('img[data-catalog-cover]');
      expect(nsfwImg?.getAttribute('data-no-proxy')).toBe('1');
      expect(nsfwImg?.getAttribute('referrerpolicy')).toBe('no-referrer');
      expect(nsfwRow?.querySelector('.is-nsfw-blurred')).toBeTruthy();

      // Switch source to AniList -> updates placeholder & loads AniList shelf
      (section.querySelector('[data-ws-shelf-source="anilist"]') as HTMLButtonElement).click();
      expect(input.placeholder).toContain('AniList');
      input.value = 'matchai';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => {
        expect(section.querySelector('[data-ws-shelf-row="anilist:anime/79"]')).toBeTruthy();
      });
      expect(section.querySelector('[data-ws-shelf-row="anilist:anime/79"] [data-ws-shelf-score-ref]')?.textContent).toBe('AniList 92 分');
    } finally {
      await win.happyDOM.close();
    }
  });

  it('surfaces honest partial & zero quota messages on /settings#settings-protocol backup restore', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/settings?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    const win = new Window({ url: 'https://touched.page/settings?hl=zh-CN#settings-protocol' });
    try {
      let callIdx = 0;
      (win as unknown as { fetch: typeof fetch }).fetch = vi.fn(async () => {
        callIdx += 1;
        const body = callIdx === 1
          ? { ok: true, imported: { works: 50, states: 50, topics: 0, tags: 0, articles: 0, following: 0, skippedByQuota: 5, quotaReached: true, quotaLimit: 50 } }
          : { ok: true, imported: { works: 0, states: 0, topics: 0, tags: 0, articles: 0, following: 0, skippedByQuota: 5, quotaReached: true, quotaLimit: 50 } };
        return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
      }) as unknown as typeof fetch;

      bootWebScript(win, html);
      const input = win.document.querySelector('[data-import-backup-input]') as HTMLInputElement;
      const status = win.document.querySelector('[data-import-backup-status]') as HTMLElement;
      expect(input).toBeTruthy();

      const fakeFile = new win.File([JSON.stringify({ format: 'touched.page/backup/v1', works: [] })], 'backup.json', {
        type: 'application/json',
      });
      Object.defineProperty(input, 'files', { configurable: true, value: [fakeFile] });
      input.dispatchEvent(new win.Event('change', { bubbles: true }));

      await vi.waitFor(() => {
        expect(status.hidden).toBe(false);
        expect(status.classList.contains('is-warn')).toBe(true);
      });
      expect(status.textContent).toContain('已恢复 50 部作品');
      expect(status.textContent).toContain('50 条额度已用完');
      expect(status.textContent).toContain('另有 5 部暂未导入');

      // Second upload with 0 remaining quota -> honest zero-imported quota message
      Object.defineProperty(input, 'files', { configurable: true, value: [fakeFile] });
      input.dispatchEvent(new win.Event('change', { bubbles: true }));
      await vi.waitFor(() => {
        expect(status.textContent?.startsWith('今日云端新建作品 50 条额度已用完')).toBe(true);
      });
      expect(status.textContent).toContain('另有 5 部暂未导入');
    } finally {
      await win.happyDOM.close();
    }
  });
});
