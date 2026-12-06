import { Window, type HTMLElement } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import type { DemoUserState, DemoWork } from '../src/data.js';
import { renderCatalogLinkExistingScript } from '../src/client/catalog-link-existing.js';
import { renderCatalogLocalExtractScript } from '../src/client/catalog-local-extract.js';
import { renderCatalogRenderHelpersScript } from '../src/client/catalog-render-helpers.js';
import { findWorkDuplicates, renderWorkEditMergeRegion } from '../src/views/work-edit-merge.js';

function makeWork(partial: Partial<DemoWork> & { id: string; primaryTitle: string; category: DemoWork['category'] }): DemoWork {
  return {
    releaseYear: 2021,
    creatorText: '',
    ratingAverage: '',
    ratingCount: 0,
    sourceRefs: [],
    topicTags: [],
    impressions: [],
    articles: [],
    ...partial,
  };
}

function makeState(work: DemoWork): DemoUserState {
  return {
    id: `st-${work.id}`,
    workId: work.id,
    workTitle: work.primaryTitle,
    category: work.category,
    subtype: work.subtype,
    systemList: '5',
    rating: 5,
    status: '',
    summaryNote: '',
    reconsumeCount: 0,
    updatedAt: '2026-12-06T00:00:00Z',
    visibility: 'public',
    workUrl: work.sourceRefs[0]?.canonicalUrl ?? `https://touched.page/works/${work.id}`,
    discussUrl: `/works/${work.id}`,
  };
}

describe('Wave 62: Tab 3 Duplicate Suggestions, Manual Lookup & /works/search 关联已有 Equivalence Filtering', () => {
  it('excludes incompatible media & intra-media forms from Tab 3 auto suggestions and manual lookup', () => {
    const album = makeWork({
      id: 'album1',
      primaryTitle: 'One Last Kiss',
      category: 'audio',
      subtype: 'album',
      sourceRefs: [{ id: 'sr-alb', workId: 'album1', namespace: 'spotify', label: 'spotify', externalId: 'album/7zZ3KwEGtfIyMf0C2IJqdm', canonicalUrl: 'https://open.spotify.com/album/7zZ3KwEGtfIyMf0C2IJqdm', extractedTitle: 'One Last Kiss' }],
    });
    const single = makeWork({
      id: 'track1',
      primaryTitle: 'One Last Kiss',
      category: 'audio',
      subtype: 'single',
      sourceRefs: [{ id: 'sr-trk', workId: 'track1', namespace: 'spotify', label: 'spotify', externalId: 'track/5RhWszHMSKzb7KiXk4Ae0M', canonicalUrl: 'https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M', extractedTitle: 'One Last Kiss' }],
    });
    const albumMb = makeWork({
      id: 'album2',
      primaryTitle: 'One Last Kiss',
      category: 'audio',
      subtype: 'album',
      sourceRefs: [{ id: 'sr-mb', workId: 'album2', namespace: 'musicbrainz', label: 'musicbrainz', externalId: '54e6d2fe-6f46-3a9d-8c94-1ceec8e77130', canonicalUrl: 'https://musicbrainz.org/release-group/54e6d2fe-6f46-3a9d-8c94-1ceec8e77130', extractedTitle: 'One Last Kiss' }],
    });
    const movie = makeWork({
      id: 'movie1',
      primaryTitle: 'One Last Kiss',
      category: 'screen',
      subtype: 'movie',
      sourceRefs: [{ id: 'sr-mv', workId: 'movie1', namespace: 'tmdb', label: 'tmdb', externalId: 'movie/999', canonicalUrl: 'https://www.themoviedb.org/movie/999', extractedTitle: 'One Last Kiss' }],
    });

    const library = [album, single, albumMb, movie];
    expect(findWorkDuplicates(album, library).map(w => w.id)).toEqual(['album2']);

    const html = renderWorkEditMergeRegion({
      handle: 'alice',
      work: album,
      state: makeState(album),
      libraryWorks: library,
      libraryStates: library.map(makeState),
      active: true,
    });
    expect(html).toContain('data-merge-suggestion="album2"');
    expect(html).not.toContain('data-merge-suggestion="track1"');
    expect(html).not.toContain('data-merge-suggestion="movie1"');
    // Manual library lookup JSON payload MUST also exclude incompatible entries
    const win = new Window();
    win.document.body.innerHTML = html;
    const rawLib = win.document.querySelector('[data-merge-library]')!.getAttribute('data-merge-library')!;
    const parsed = JSON.parse(rawLib) as { entries: Array<{ id: string }> };
    expect(parsed.entries.map(e => e.id)).toEqual(['album2']);
  });

  it('filters incompatible works out of /works/search 关联已有 popover (Single vs Album, Comic vs Web Novel)', async () => {
    const win = new Window({ url: 'https://touched.page/works/search' });
    const { document } = win;
    const { setup, catalogClick, after } = renderCatalogLinkExistingScript('/login?returnTo=');
    document.body.innerHTML = `<main data-works-search-page>
      <div data-ws-local-results>
        <article data-ws-work-id="alb001" data-ws-work-title="One Last Kiss" data-ws-work-category="audio" data-ws-work-subtype="album" data-ws-work-sources="spotify:album/7zZ3KwEGtfIyMf0C2IJqdm" data-ws-work-cat="专辑"></article>
        <article data-ws-work-id="trk001" data-ws-work-title="One Last Kiss" data-ws-work-category="audio" data-ws-work-subtype="single" data-ws-work-sources="musicbrainz:recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3" data-ws-work-cat="单曲"></article>
        <article data-ws-work-id="nov001" data-ws-work-title="我真没想重生啊" data-ws-work-category="book" data-ws-work-subtype="web_novel" data-ws-work-sources="qidian:1015648531" data-ws-work-cat="网文"></article>
      </div>
      <div data-ws-external-results></div>
    </main>`;

    const trackCandidate = {
      namespace: 'spotify',
      externalId: 'track/5RhWszHMSKzb7KiXk4Ae0M',
      canonicalUrl: 'https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M',
      title: 'One Last Kiss',
      mediaType: 'audio',
      subtype: 'single',
    };
    const comicCandidate = {
      namespace: 'mangaupdates',
      externalId: '998877',
      canonicalUrl: 'https://www.mangaupdates.com/series/998877',
      title: '我真没想重生啊',
      mediaType: 'book',
      subtype: 'comic',
    };

    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('One+Last+Kiss')) {
        return Response.json({
          works: [
            { id: 'alb001', title: 'One Last Kiss', category: 'audio', subtype: 'album', sources: [{ namespace: 'spotify', externalId: 'album/7zZ3KwEGtfIyMf0C2IJqdm' }] },
            { id: 'trk001', title: 'One Last Kiss', category: 'audio', subtype: 'single', sources: [{ namespace: 'musicbrainz', externalId: 'recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3' }] },
          ],
        });
      }
      return Response.json({
        works: [
          { id: 'nov001', title: '我真没想重生啊', category: 'book', subtype: 'web_novel', sources: [{ namespace: 'qidian', externalId: '1015648531' }] },
        ],
      });
    });

    new Function('window', 'document', 'fetch', 'candidates', `
      const TP_CATALOG_STR = { linkInLibraryTag: '已入库', addedBadge: '已入库', linkExistingBtn: '关联已有', localEmpty: '无结果', linkSearchPrompt: '输入标题搜索' };
      const TP_CATALOG_SOURCE_META = { spotify: { name: 'Spotify' }, mangaupdates: { name: 'MangaUpdates' } };
      const TP_CATALOG_MEDIA_LABELS = { audio: '音乐', single: '单曲', album: '专辑', book: '书籍', comic: '漫画', web_novel: '网文' };
      const tpCatalogCandidates = new Map();
      let tpCatalogCandidateSeq = 0;
      const abortQuietly = (ctrl) => ctrl?.abort();
      const renderSourceBadgeSvgClient = () => '';
      const isCatalogCandidateNsfw = () => false;
      const escapeClientHtml = (s) => String(s ?? '');
      ${setup}
      ${renderCatalogRenderHelpersScript()}
      ${after}
      document.addEventListener('click', (e) => { ${catalogClick} });
      document.querySelector('[data-ws-external-results]').innerHTML = renderCatalogCandidateRowsHtml(candidates, 'page');
    `)(win, document, fetchMock, [trackCandidate, comicCandidate]);

    const linkBtns = [...document.querySelectorAll<HTMLElement>('[data-catalog-link-existing]')];
    expect(linkBtns).toHaveLength(2);

    // 1. Track candidate MUST suggest trk001 and EXCLUDE alb001
    linkBtns[0].click();
    await new Promise(resolve => setTimeout(resolve, 10));
    const trackOpts = [...document.querySelectorAll<HTMLElement>('[data-ws-link-target]')].map(el => el.getAttribute('data-ws-link-target'));
    expect(trackOpts).toEqual(['trk001']);

    // 2. Comic candidate MUST EXCLUDE web novel nov001
    linkBtns[1].click();
    await new Promise(resolve => setTimeout(resolve, 10));
    const comicOpts = [...document.querySelectorAll<HTMLElement>('[data-ws-link-target]')].map(el => el.getAttribute('data-ws-link-target'));
    expect(comicOpts).toEqual([]);
  });

  it('extracts real Spotify artist in catalog-local-extract and never emits URL-like creators', () => {
    const extractClientYear = (raw: unknown) => {
      const m = /\b(18\d{2}|19\d{2}|20\d{2}|21\d{2})\b/.exec(String(raw || ''));
      return m ? Number(m[1]) : undefined;
    };
    const runner = new Function('extractClientYear', `
      ${renderCatalogLocalExtractScript()}
      return { classifyLocalBridgeUrl, parseLocalHtmlCandidate, cleanLocalCreator };
    `) as (fn: typeof extractClientYear) => {
      classifyLocalBridgeUrl: (url: string) => Record<string, unknown>;
      parseLocalHtmlCandidate: (src: Record<string, unknown>, html: string, baseUrl: string) => Record<string, unknown> | null;
      cleanLocalCreator: (raw: unknown) => string;
    };
    const { classifyLocalBridgeUrl, parseLocalHtmlCandidate, cleanLocalCreator } = runner(extractClientYear);

    const trackUrl = 'https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M';
    const trackHtml = `<html><head>
      <title>One Last Kiss - Song, Lyrics, and Music Video by Hikaru Utada | Spotify</title>
      <meta property="og:title" content="One Last Kiss"/>
      <meta property="og:description" content="Hikaru Utada · One Last Kiss · Song · 2021"/>
      <meta name="music:release_date" content="2021-03-09"/>
      <meta name="music:musician" content="https://open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2"/>
      <meta name="music:musician_description" content="Hikaru Utada"/>
    </head></html>`;
    const parsedTrack = parseLocalHtmlCandidate(classifyLocalBridgeUrl(trackUrl), trackHtml, trackUrl);
    expect(parsedTrack).toMatchObject({
      namespace: 'spotify',
      externalId: 'track/5RhWszHMSKzb7KiXk4Ae0M',
      title: 'One Last Kiss',
      creator: 'Hikaru Utada',
      releaseYear: 2021,
      mediaType: 'audio',
      subtype: 'single',
    });

    const albumUrl = 'https://open.spotify.com/album/7zZ3KwEGtfIyMf0C2IJqdm';
    const albumHtml = `<html><head>
      <title>Listen to One Last Kiss - Album by Hikaru Utada | Spotify</title>
      <meta property="og:title" content="Listen to One Last Kiss - Album by Hikaru Utada | Spotify"/>
      <meta property="og:description" content="Hikaru Utada · Album · 2007 · 8 songs"/>
      <meta name="music:release_date" content="2007-01-01"/>
      <meta name="music:musician" content="https://open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2"/>
    </head></html>`;
    const parsedAlbum = parseLocalHtmlCandidate(classifyLocalBridgeUrl(albumUrl), albumHtml, albumUrl);
    expect(parsedAlbum).toMatchObject({
      namespace: 'spotify',
      externalId: 'album/7zZ3KwEGtfIyMf0C2IJqdm',
      title: 'One Last Kiss',
      creator: 'Hikaru Utada',
      releaseYear: 2007,
      mediaType: 'audio',
      subtype: 'album',
    });

    expect(cleanLocalCreator('https://open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2')).toBe('');
    expect(cleanLocalCreator('//open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2')).toBe('');
    expect(cleanLocalCreator('open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2')).toBe('');
    expect(cleanLocalCreator('Hikaru Utada')).toBe('Hikaru Utada');
  });
});
