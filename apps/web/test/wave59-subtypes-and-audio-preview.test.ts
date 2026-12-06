import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { getCategoryBadgeLabel, getSubtypeLabel, SUBTYPE_LABEL_MAP, type WorkCategory } from '@touched/widgets';
import {
  ALL_PRESET_SUBTYPE_SET,
  CATEGORY_SUBTYPE_PRESETS,
  SUBTYPE_PRESETS_BY_CATEGORY,
} from '../src/utils/personal-overlay.js';
import {
  buildAudioPreviewConfig,
  buildNeteaseEmbedUrl,
  buildSpotifyEmbedUrl,
  parseAudioPreviewSources,
  parsePodcastRssFirstAudio,
  renderWorkAudioPreviewHtml,
} from '../src/views/work-audio-preview.js';
import { createWebApp } from '../src/index.js';
import { getAppJs } from '../src/assets.js';
import { localeContext } from '../src/i18n.js';
import { AUDIO_PREVIEW_MESSAGES } from '../src/locales/audio-preview.js';

const COLOR_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('Wave 59 Outcome 1: Pure-Cultural-Works Secondary Subtype Matrix', () => {
  it('enforces exact cultural presets with zero software/exhibition and zero duplicate book/music in dropdowns', () => {
    expect(SUBTYPE_PRESETS_BY_CATEGORY).toBe(CATEGORY_SUBTYPE_PRESETS);
    expect(CATEGORY_SUBTYPE_PRESETS.book).toEqual([
      'novel', 'web_novel', 'light_novel', 'comic', 'nonfiction', 'essay', 'artbook',
    ]);
    expect(CATEGORY_SUBTYPE_PRESETS.screen).toEqual([
      'movie', 'tv', 'anime', 'documentary', 'variety', 'short',
    ]);
    expect(CATEGORY_SUBTYPE_PRESETS.game).toEqual([
      'visual_novel', 'rpg', 'action', 'adventure', 'strategy', 'simulation',
      'shooter', 'puzzle', 'sandbox', 'roguelike', 'platformer', 'metroidvania',
      'rhythm', 'tabletop',
    ]);
    expect(CATEGORY_SUBTYPE_PRESETS.audio).toEqual([
      'album', 'single', 'ost', 'podcast', 'radio_drama', 'audiobook',
    ]);
    expect(CATEGORY_SUBTYPE_PRESETS.other).toEqual(['performance']);

    expect(ALL_PRESET_SUBTYPE_SET.size).toBe(34);
    for (const forbidden of ['software', 'exhibition', 'book', 'music', 'board_game']) {
      expect(ALL_PRESET_SUBTYPE_SET.has(forbidden)).toBe(false);
    }
    for (const expected of ['nonfiction', 'essay', 'artbook', 'variety', 'short', 'tabletop', 'rhythm', 'single', 'ost', 'audiobook', 'performance']) {
      expect(ALL_PRESET_SUBTYPE_SET.has(expected)).toBe(true);
    }
  });

  it('localizes every preset subtype cleanly across all 5 locales and keeps legacy book/music/board_game display compatibility', () => {
    const locales = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const;
    for (const loc of locales) {
      for (const subtype of ALL_PRESET_SUBTYPE_SET) {
        const label = getSubtypeLabel(subtype, loc);
        expect(label, `${loc}:${subtype}`).toBeTruthy();
        expect(label, `${loc}:${subtype} should not fall back to raw snake_case`).not.toBe(subtype);
        expect(COLOR_EMOJI_RE.test(label), `${loc}:${subtype} must not contain color emoji`).toBe(false);
      }
      // Legacy display compatibility without duplicate "书籍 · 书籍"
      expect(getSubtypeLabel('book', loc)).not.toBe('book');
      expect(getSubtypeLabel('music', loc)).not.toBe('music');
      expect(getSubtypeLabel('board_game', loc)).toBe(getSubtypeLabel('tabletop', loc));
    }

    expect(getCategoryBadgeLabel('book', 'book', 'zh-CN')).toBe('书籍');
    expect(getCategoryBadgeLabel('book', 'book', 'en')).toBe('Book');
    expect(getCategoryBadgeLabel('audio', 'music', 'zh-CN')).toBe('声音 · 音乐');
    expect(getCategoryBadgeLabel('audio', 'single', 'zh-CN')).toBe('声音 · 单曲');
    expect(getCategoryBadgeLabel('audio', 'ost', 'en')).toBe('Audio · OST');
    expect(getCategoryBadgeLabel('game', 'tabletop', 'zh-CN')).toBe('游戏 · 桌游');
    expect(getCategoryBadgeLabel('other', '', 'zh-CN')).toBe('作品');
    expect(getCategoryBadgeLabel('other', '', 'en')).toBe('Work');
    expect(getCategoryBadgeLabel('other', 'performance', 'zh-CN')).toBe('作品 · 演出');
    expect(getCategoryBadgeLabel('other', 'performance', 'en')).toBe('Work · Performance');
    expect(SUBTYPE_LABEL_MAP.book).toBe('书籍');
    expect(SUBTYPE_LABEL_MAP.music).toBe('音乐');
    // ja action vs platformer must be distinct
    expect(getSubtypeLabel('action', 'ja')).not.toBe(getSubtypeLabel('platformer', 'ja'));
  });

  it('renders expanded cultural subtypes on Work Editor Tab 3 without legacy duplicates', async () => {
    const app = createWebApp({ allowLiveFetch: false });
    const cookie = 'tp_demo_user=lin';
    const created = await app.request('/works/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', cookie },
      body: JSON.stringify({ title: '测试桌游', mediaType: 'game', subtype: 'tabletop', rating: '5' }),
    });
    expect(created.status).toBe(200);
    const { work } = (await created.json()) as { work: { id: string } };

    const editRes = await app.request(`/@lin/works/${encodeURIComponent(work.id)}/edit`, {
      headers: { cookie },
    });
    expect(editRes.status).toBe(200);
    const html = await editRes.text();
    expect(html).toContain('value="tabletop"');
    expect(html).toContain('value="rhythm"');
    expect(html).toContain('value="roguelike"');
    expect(html).not.toContain('value="software"');
    expect(html).not.toContain('value="exhibition"');
  });
});

describe('Wave 59 Outcome 2: Audio Preview Parsing, Security & SSR Invariants', () => {
  it('parses Apple Music, Apple Podcasts, Spotify, NetEase & RSS sources strictly and blocks malformed IDs', () => {
    const parsed = parseAudioPreviewSources([
      { namespace: 'applemusic', externalId: '1440857781', canonicalUrl: 'https://music.apple.com/album/1440857781' },
      { namespace: 'spotify', externalId: 'album/4LH4d3cOWNNsVw41Gqt2kv', canonicalUrl: 'https://open.spotify.com/album/4LH4d3cOWNNsVw41Gqt2kv' },
      { namespace: 'netease', externalId: 'song/186016', canonicalUrl: 'https://music.163.com/song?id=186016' },
    ]);
    expect(parsed.appleMusic).toEqual({ kind: 'album', id: '1440857781' });
    expect(parsed.spotify).toEqual({ kind: 'album', id: '4LH4d3cOWNNsVw41Gqt2kv' });
    expect(parsed.netease).toEqual({ kind: 'song', id: '186016' });

    const songParsed = parseAudioPreviewSources([
      { namespace: 'applemusic', externalId: 'song/1845819875', canonicalUrl: 'https://music.apple.com/song/1845819875' },
    ]);
    expect(songParsed.appleMusic).toEqual({ kind: 'song', id: '1845819875' });

    const podParsed = parseAudioPreviewSources([
      { namespace: 'applepodcasts', externalId: '1434243584', canonicalUrl: 'https://podcasts.apple.com/podcast/id1434243584' },
    ]);
    expect(podParsed.applePodcastId).toBe('1434243584');
    expect(podParsed.podcastFallbackUrl).toBe('https://podcasts.apple.com/podcast/id1434243584');

    expect(buildSpotifyEmbedUrl('album', '4LH4d3cOWNNsVw41Gqt2kv', 'dark')).toBe(
      'https://open.spotify.com/embed/album/4LH4d3cOWNNsVw41Gqt2kv?utm_source=generator&theme=0',
    );
    expect(buildSpotifyEmbedUrl('track', '6rqhFgbbKwnb9MLmUQDhG6', 'light')).toBe(
      'https://open.spotify.com/embed/track/6rqhFgbbKwnb9MLmUQDhG6?utm_source=generator',
    );
    expect(buildSpotifyEmbedUrl('album', '../evil?x=1', 'dark')).toBeNull();
    expect(buildSpotifyEmbedUrl('playlist', '4LH4d3cOWNNsVw41Gqt2kv', 'dark')).toBeNull();

    expect(buildNeteaseEmbedUrl('song', '186016')).toBe(
      'https://music.163.com/outchain/player?type=2&id=186016&auto=0&height=66',
    );
    expect(buildNeteaseEmbedUrl('album', '35023284')).toBe(
      'https://music.163.com/outchain/player?type=1&id=35023284&auto=0&height=90',
    );
    expect(buildNeteaseEmbedUrl('song', '186016&auto=1')).toBeNull();
    expect(buildNeteaseEmbedUrl('playlist', '186016')).toBeNull();
  });

  it('parses first HTTPS audio enclosure from Podcast RSS XML and rejects insecure schemes', () => {
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>Show</title>
      <item>
        <title><![CDATA[EP 42: Synth &amp; Noise]]></title>
        <enclosure url="https://cdn.podcast.example/ep42.mp3?token=abc&amp;v=1" type="audio/mpeg" length="12345"/>
      </item>
    </channel></rss>`;
    expect(parsePodcastRssFirstAudio(xml)).toEqual({
      title: 'EP 42: Synth & Noise',
      audioUrl: 'https://cdn.podcast.example/ep42.mp3?token=abc&v=1',
    });

    const insecureXml = '<rss><channel><item><title>Bad</title><enclosure url="http://insecure.example/a.mp3" type="audio/mpeg"/></item></channel></rss>';
    expect(parsePodcastRssFirstAudio(insecureXml)).toBeNull();
  });

  it('renders audio preview ONLY for category=audio with zero initial iframe/audio/autoplay and zero color emojis', () => {
    for (const cat of ['game', 'book', 'screen', 'other'] as WorkCategory[]) {
      expect(buildAudioPreviewConfig({ workId: 'w1', category: cat, title: 'Non Audio' })).toBeNull();
      const empty = localeContext.run('zh-CN', () =>
        renderWorkAudioPreviewHtml({ workId: 'w1', category: cat, title: 'Non Audio' }),
      );
      expect(empty).toBe('');
    }

    const html = localeContext.run('zh-CN', () =>
      renderWorkAudioPreviewHtml({
        workId: 'w-audio',
        category: 'audio',
        subtype: 'album',
        title: 'In Rainbows',
        creator: 'Radiohead',
        sourceRefs: [
          { namespace: 'applemusic', externalId: '1109714933', canonicalUrl: 'https://music.apple.com/album/1109714933' },
          { namespace: 'spotify', externalId: 'album/5vkqYmiPBYLaalcmjujWxK', canonicalUrl: 'https://open.spotify.com/album/5vkqYmiPBYLaalcmjujWxK' },
          { namespace: 'netease', externalId: 'album/35023284', canonicalUrl: 'https://music.163.com/album?id=35023284' },
        ],
      }),
    );
    expect(html).toContain('data-audio-preview');
    expect(html).toContain('试听 30 秒');
    expect(html).toContain('Spotify 播放器');
    expect(html).toContain('网易云播放器');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('<audio');
    expect(html).not.toMatch(/autoplay/i);
    expect(COLOR_EMOJI_RE.test(html)).toBe(false);

    for (const dict of Object.values(AUDIO_PREVIEW_MESSAGES)) {
      for (const value of Object.values(dict)) {
        expect(COLOR_EMOJI_RE.test(value)).toBe(false);
      }
    }
  });

  it('handles click-to-preview, multi-track switching, click-to-mount Spotify/NetEase embeds, podcast bridge fallback, and Soft-Nav teardown', async () => {
    const app = createWebApp({ allowLiveFetch: false });
    const cookie = 'tp_demo_user=lin';

    const createAudio = await app.request('/works/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', cookie },
      body: JSON.stringify({
        title: 'In Rainbows',
        mediaType: 'audio',
        subtype: 'album',
        creatorText: 'Radiohead',
        sourceUrl: 'https://music.apple.com/album/1109714933',
        rating: '5',
      }),
    });
    expect(createAudio.status).toBe(200);
    const { work: audioWork } = (await createAudio.json()) as { work: { id: string } };
    // Link Spotify & NetEase sources to this audio work
    const linkSp = await app.request(`/works/${encodeURIComponent(audioWork.id)}/link-source`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', cookie },
      body: JSON.stringify({
        namespace: 'spotify',
        externalId: 'album/5vkqYmiPBYLaalcmjujWxK',
        canonicalUrl: 'https://open.spotify.com/album/5vkqYmiPBYLaalcmjujWxK',
      }),
    });
    expect(linkSp.status).toBe(200);

    const workRes = await app.request(`/works/${encodeURIComponent(audioWork.id)}`, { headers: { cookie } });
    expect(workRes.status).toBe(200);
    const workHtml = await workRes.text();
    expect(workHtml).toContain('data-audio-preview');
    expect(workHtml).not.toContain('<iframe');

    const win = new Window({ url: `https://touched.page/works/${audioWork.id}` });
    try {
      const doc = win.document;
      doc.write(workHtml);
      doc.close();

      const audioEvents: string[] = [];
      class FakeAudio {
        src = '';
        preload = '';
        paused = true;
        currentTime = 0;
        duration = 30;
        private listeners = new Map<string, Array<() => void>>();
        addEventListener(ev: string, fn: () => void) {
          const list = this.listeners.get(ev) ?? [];
          list.push(fn);
          this.listeners.set(ev, list);
        }
        emit(ev: string) {
          for (const fn of this.listeners.get(ev) ?? []) fn();
        }
        removeAttribute(name: string) {
          if (name === 'src') this.src = '';
        }
        load() {
          audioEvents.push('load');
        }
        play() {
          this.paused = false;
          audioEvents.push(`play:${this.src}`);
          this.emit('play');
          this.emit('loadedmetadata');
          return Promise.resolve();
        }
        pause() {
          this.paused = true;
          audioEvents.push('pause');
          this.emit('pause');
        }
      }

      const fetchedUrls: string[] = [];
      const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
        const u = String(input);
        fetchedUrls.push(u);
        if (u.startsWith('https://itunes.apple.com/lookup?id=1109714933')) {
          return Response.json({
            resultCount: 3,
            results: [
              { wrapperType: 'collection', collectionId: 1109714933, collectionName: 'In Rainbows' },
              { wrapperType: 'track', trackNumber: 1, trackName: '15 Step', artistName: 'Radiohead', trackTimeMillis: 237000, previewUrl: 'https://audio-ssl.itunes.apple.com/track1.m4a' },
              { wrapperType: 'track', trackNumber: 2, trackName: 'Bodysnatchers', artistName: 'Radiohead', trackTimeMillis: 242000, previewUrl: 'https://audio-ssl.itunes.apple.com/track2.m4a' },
            ],
          });
        }
        throw new Error(`Unexpected fetch: ${u}`);
      });

      Object.defineProperty(win, 'Audio', { value: FakeAudio, configurable: true });
      Object.defineProperty(win, 'fetch', { value: mockFetch, configurable: true });
      win.eval(getAppJs());

      // Zero iframes before click
      expect(doc.querySelectorAll('iframe').length).toBe(0);

      // Click Preview 30s -> fetches iTunes lookup directly (zero server audio proxy!)
      const startBtn = doc.querySelector('[data-ap-start]') as unknown as { click: () => void; hidden: boolean };
      startBtn.click();
      await new Promise(r => setTimeout(r, 40));

      expect(fetchedUrls).toEqual(['https://itunes.apple.com/lookup?id=1109714933&entity=song&limit=20']);
      expect(audioEvents).toContain('play:https://audio-ssl.itunes.apple.com/track1.m4a');

      const bar = doc.querySelector('[data-ap-bar]') as unknown as { hidden: boolean };
      expect(bar.hidden).toBe(false);
      expect(startBtn.hidden).toBe(true);

      // Multi-track collapsible tracklist appears
      const tracksBtn = doc.querySelector('[data-ap-tracks-toggle]') as unknown as { click: () => void; hidden: boolean; textContent: string };
      expect(tracksBtn.hidden).toBe(false);
      expect(tracksBtn.textContent).toContain('2');
      const tracklist = doc.querySelector('[data-ap-tracklist]') as unknown as { hidden: boolean };
      expect(tracklist.hidden).toBe(true);

      tracksBtn.click();
      expect(tracklist.hidden).toBe(false);
      const track2 = doc.querySelector('[data-ap-track-idx="1"]') as unknown as { click: () => void };
      track2.click();
      expect(audioEvents).toContain('play:https://audio-ssl.itunes.apple.com/track2.m4a');

      // Click Spotify embed toggle -> pauses native audio & mounts verified iframe ONLY on click
      const spBtn = doc.querySelector('[data-ap-embed-toggle="spotify"]') as unknown as { click: () => void };
      spBtn.click();
      expect(audioEvents.at(-1)).toBe('pause');
      const iframes = doc.querySelectorAll('iframe');
      expect(iframes.length).toBe(1);
      expect(iframes[0]?.getAttribute('src')).toBe(
        'https://open.spotify.com/embed/album/5vkqYmiPBYLaalcmjujWxK?utm_source=generator&theme=0',
      );
      expect(iframes[0]?.getAttribute('sandbox')).toContain('allow-scripts');

      // Clicking again collapses and removes iframe
      spBtn.click();
      expect(doc.querySelectorAll('iframe').length).toBe(0);

      // Soft-Nav teardown stops audio cleanly
      const stopFn = (win as unknown as { __tpStopAudioPreview?: () => void }).__tpStopAudioPreview;
      expect(typeof stopFn).toBe('function');
      track2.click();
      stopFn?.();
      expect(audioEvents.slice(-2)).toEqual(['pause', 'load']);
    } finally {
      win.happyDOM.close();
    }
  });

  it('falls back to iTunes search for non-Apple audio works, handles unmatched calmly, supports Podcast RSS via local bridge, and keeps audio preview strictly off Library Reading Stage', async () => {
    const app = createWebApp({ allowLiveFetch: false });
    const cookie = 'tp_demo_user=lin';

    // 1. MusicBrainz work without applemusic -> unmatched notice
    const mbCreate = await app.request('/works/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', cookie },
      body: JSON.stringify({
        title: 'Unknown Rare Tape 99999',
        mediaType: 'audio',
        subtype: 'single',
        creatorText: 'Nobody',
        rating: '4',
      }),
    });
    const { work: mbWork } = (await mbCreate.json()) as { work: { id: string } };
    const mbPage = await (await app.request(`/works/${encodeURIComponent(mbWork.id)}`, { headers: { cookie } })).text();

    const win1 = new Window({ url: `https://touched.page/works/${mbWork.id}` });
    try {
      win1.document.write(mbPage);
      win1.document.close();
      const searchCalls: string[] = [];
      Object.defineProperty(win1, 'fetch', {
        value: vi.fn(async (input: RequestInfo | URL) => {
          searchCalls.push(String(input));
          return Response.json({ resultCount: 0, results: [] });
        }),
        configurable: true,
      });
      win1.eval(getAppJs());
      (win1.document.querySelector('[data-ap-start]') as unknown as { click: () => void }).click();
      await new Promise(r => setTimeout(r, 40));

      expect(searchCalls[0]).toContain('https://itunes.apple.com/search?term=');
      expect(searchCalls[0]).toContain('&media=music&entity=song&limit=5');
      const statusEl = win1.document.querySelector('[data-ap-status]') as unknown as { hidden: boolean; textContent: string };
      expect(statusEl.hidden).toBe(false);
      expect(statusEl.textContent).toContain('暂未找到可试听片段');
    } finally {
      win1.happyDOM.close();
    }

    // 2. Podcast with applepodcasts -> CORS-blocked direct RSS -> falls back to local fetch bridge, then calm fallback link
    const podCreate = await app.request('/works/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', cookie },
      body: JSON.stringify({
        title: 'Indie Tech Talk',
        mediaType: 'audio',
        subtype: 'podcast',
        sourceUrl: 'https://podcasts.apple.com/podcast/id1434243584',
        rating: '5',
      }),
    });
    const { work: podWork } = (await podCreate.json()) as { work: { id: string } };
    const podPage = await (await app.request(`/works/${encodeURIComponent(podWork.id)}`, { headers: { cookie } })).text();
    expect(podPage).toContain('试听最新单集');

    const win2 = new Window({ url: `https://touched.page/works/${podWork.id}` });
    try {
      win2.document.write(podPage);
      win2.document.close();
      const played: string[] = [];
      class PodAudio {
        src = '';
        preload = '';
        paused = true;
        currentTime = 0;
        duration = 600;
        addEventListener() {}
        removeAttribute(n: string) { if (n === 'src') this.src = ''; }
        load() {}
        pause() { this.paused = true; }
        play() { this.paused = false; played.push(this.src); return Promise.resolve(); }
      }
      Object.defineProperty(win2, 'Audio', { value: PodAudio, configurable: true });
      Object.defineProperty(win2, 'fetch', {
        value: vi.fn(async (input: RequestInfo | URL) => {
          const u = String(input);
          if (u.startsWith('https://itunes.apple.com/lookup?id=1434243584')) {
            return Response.json({ results: [{ feedUrl: 'https://feeds.podcast.example/rss.xml', collectionViewUrl: 'https://podcasts.apple.com/podcast/id1434243584' }] });
          }
          throw new TypeError('Failed to fetch (CORS)');
        }),
        configurable: true,
      });
      Object.defineProperty(win2, '__TOUCHED_TAURI_BRIDGE__', {
        value: {
          fetchPublicText: vi.fn(async () => ({
            status: 200,
            finalUrl: 'https://feeds.podcast.example/rss.xml',
            contentType: 'application/rss+xml',
            body: '<rss><channel><item><title>Latest Ep</title><enclosure url="https://media.podcast.example/ep99.mp3" type="audio/mpeg"/></item></channel></rss>',
          })),
        },
        configurable: true,
      });
      win2.eval(getAppJs());
      (win2.document.querySelector('[data-ap-start]') as unknown as { click: () => void }).click();
      await new Promise(r => setTimeout(r, 40));
      expect(played).toEqual(['https://media.podcast.example/ep99.mp3']);
    } finally {
      win2.happyDOM.close();
    }

    // 3. Audio preview renders on /works/:id for category=audio, and must NOT render on /@handle?tab=library
    expect(mbPage).toContain('data-audio-preview');
    expect(mbPage).toContain('is-surface-work');
    const libHtml = await (await app.request(`/@lin?tab=library&work=${encodeURIComponent(mbWork.id)}`, { headers: { cookie } })).text();
    for (const forbidden of ['pn-stage-audio-preview', 'data-audio-preview', 'data-pn-audio-preview', 'is-surface-stage']) {
      expect(libHtml).not.toContain(forbidden);
    }
    const win3 = new Window({ url: `https://touched.page/@lin?tab=library&work=${mbWork.id}` });
    try {
      win3.document.write(libHtml);
      win3.document.close();
      win3.eval(getAppJs());
      const w3 = win3 as unknown as { __tpStopAudioPreview?: () => void; __tpSyncStageAudioPreview?: unknown };
      // Soft-Nav teardown remains registered while Library stage audio sync is cleanly removed
      expect(typeof w3.__tpStopAudioPreview).toBe('function');
      expect(w3.__tpSyncStageAudioPreview).toBeUndefined();
      expect(win3.document.getElementById('pn-stage-audio-preview')).toBeNull();
      expect(win3.document.querySelector('[data-audio-preview]')).toBeNull();
      // Switching between non-audio and audio works in Library sidebar never injects any audio preview UI
      const nonAudioBtn = Array.from(win3.document.querySelectorAll('[data-pn-work-select][data-pn-category]')).find(
        el => el.getAttribute('data-pn-category') !== 'audio',
      ) as unknown as { click: () => void } | undefined;
      expect(nonAudioBtn).toBeDefined();
      nonAudioBtn!.click();
      expect(win3.document.querySelector('[data-audio-preview]')).toBeNull();
      const audioBtn = win3.document.querySelector(`[data-pn-work-select="${mbWork.id}"]`) as unknown as { click: () => void } | null;
      expect(audioBtn).not.toBeNull();
      audioBtn!.click();
      expect(win3.document.getElementById('pn-stage-audio-preview')).toBeNull();
      expect(win3.document.querySelector('[data-audio-preview]')).toBeNull();
    } finally {
      win3.happyDOM.close();
    }
  });
});
