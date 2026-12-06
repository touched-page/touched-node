import { describe, expect, it } from 'vitest';
import {
  areWorkSetsEquivalenceCompatible,
  assertWorkEquivalenceCompatible,
  checkWorkEquivalenceCompatibility,
  isUrlLikeCreator,
  sanitizeCreatorText,
  WorkEquivalenceError,
} from '../src/index.ts';

describe('Wave 62: Unified WorkDB Equivalence Hard-Mutex', () => {
  it('enforces Tier 1 primary media category hard-mutex across all concrete categories', () => {
    const concrete = [
      { label: 'book', work: { category: 'book', sourceRefs: [{ namespace: 'goodreads', externalId: '1', canonicalUrl: 'https://www.goodreads.com/book/show/1' }] } },
      { label: 'screen', work: { category: 'screen', sourceRefs: [{ namespace: 'imdb', externalId: 'tt0111161', canonicalUrl: 'https://www.imdb.com/title/tt0111161/' }] } },
      { label: 'game', work: { category: 'game', sourceRefs: [{ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/' }] } },
      { label: 'audio', work: { category: 'audio', sourceRefs: [{ namespace: 'spotify', externalId: 'album/7zZ3KwEGtfIyMf0C2IJqdm', canonicalUrl: 'https://open.spotify.com/album/7zZ3KwEGtfIyMf0C2IJqdm' }] } },
      { label: 'other:performance', work: { category: 'other', subtype: 'performance', sourceRefs: [{ namespace: 'neodb', externalId: 'performance/abc12345', canonicalUrl: 'https://neodb.social/performance/abc12345' }] } },
    ];

    for (let i = 0; i < concrete.length; i += 1) {
      for (let j = i + 1; j < concrete.length; j += 1) {
        const res = checkWorkEquivalenceCompatibility(concrete[i].work, concrete[j].work);
        expect(res.compatible, `${concrete[i].label} vs ${concrete[j].label}`).toBe(false);
        if (!res.compatible) {
          expect(res.code).toBe('work_media_mismatch');
          expect(res.kind).toBe('media');
        }
      }
    }
  });

  it('allows ONLY unclassified fallback (category="other" and empty/null subtype) to absorb into any concrete category', () => {
    const neutral = { category: 'other', subtype: null, sourceRefs: [{ namespace: 'web', externalId: 'manual1', canonicalUrl: 'https://touched.page/works/manual1' }] };
    const targets = [
      { category: 'book', subtype: 'web_novel', sourceRefs: [{ namespace: 'qidian', externalId: '101', canonicalUrl: 'https://book.qidian.com/info/101/' }] },
      { category: 'screen', subtype: 'movie', sourceRefs: [{ namespace: 'tmdb', externalId: 'movie/550', canonicalUrl: 'https://www.themoviedb.org/movie/550' }] },
      { category: 'game', subtype: 'rpg', sourceRefs: [{ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/' }] },
      { category: 'audio', subtype: 'single', sourceRefs: [{ namespace: 'spotify', externalId: 'track/5RhWszHMSKzb7KiXk4Ae0M', canonicalUrl: 'https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M' }] },
      { category: 'other', subtype: 'performance', sourceRefs: [{ namespace: 'neodb', externalId: 'performance/abc12345', canonicalUrl: 'https://neodb.social/performance/abc12345' }] },
    ];
    for (const target of targets) {
      expect(areWorkSetsEquivalenceCompatible(neutral, target)).toBe(true);
      expect(areWorkSetsEquivalenceCompatible(target, neutral)).toBe(true);
    }
  });

  it('enforces Tier 2 audio hard-mutex: single ≠ album ≠ podcast across all music & podcast sources', () => {
    const singles = [
      { sourceRefs: [{ namespace: 'spotify', externalId: 'track/5RhWszHMSKzb7KiXk4Ae0M', canonicalUrl: 'https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M' }] },
      { sourceRefs: [{ namespace: 'musicbrainz', externalId: 'recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3', canonicalUrl: 'https://musicbrainz.org/recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3' }] },
      { sourceRefs: [{ namespace: 'netease', externalId: 'song/186016', canonicalUrl: 'https://music.163.com/song?id=186016' }] },
      { sourceRefs: [{ namespace: 'applemusic', externalId: '1555555', canonicalUrl: 'https://music.apple.com/us/album/one-last-kiss/1555555?i=1555556' }] },
      { sourceRefs: [{ namespace: 'bandcamp', externalId: 'artist/track/song-one', canonicalUrl: 'https://artist.bandcamp.com/track/song-one' }] },
      { sourceRefs: [{ namespace: 'rym', externalId: 'single/hikaru-utada/one-last-kiss', canonicalUrl: 'https://rateyourmusic.com/release/single/hikaru-utada/one-last-kiss/' }] },
    ];
    const albums = [
      { sourceRefs: [{ namespace: 'spotify', externalId: 'album/7zZ3KwEGtfIyMf0C2IJqdm', canonicalUrl: 'https://open.spotify.com/album/7zZ3KwEGtfIyMf0C2IJqdm' }] },
      { sourceRefs: [{ namespace: 'musicbrainz', externalId: '54e6d2fe-6f46-3a9d-8c94-1ceec8e77130', canonicalUrl: 'https://musicbrainz.org/release-group/54e6d2fe-6f46-3a9d-8c94-1ceec8e77130' }] },
      { sourceRefs: [{ namespace: 'netease', externalId: 'album/18918', canonicalUrl: 'https://music.163.com/album?id=18918' }] },
      { sourceRefs: [{ namespace: 'applemusic', externalId: '1555555', canonicalUrl: 'https://music.apple.com/us/album/one-last-kiss/1555555' }] },
      { sourceRefs: [{ namespace: 'bandcamp', externalId: 'artist/album/lp-one', canonicalUrl: 'https://artist.bandcamp.com/album/lp-one' }] },
      { sourceRefs: [{ namespace: 'neodb', externalId: 'album/abc1234567', canonicalUrl: 'https://neodb.social/album/abc1234567' }] },
      { sourceRefs: [{ namespace: 'discogs', externalId: 'master/12345', canonicalUrl: 'https://www.discogs.com/master/12345' }] },
      { sourceRefs: [{ namespace: 'rym', externalId: 'album/hikaru-utada/one-last-kiss', canonicalUrl: 'https://rateyourmusic.com/release/album/hikaru-utada/one-last-kiss/' }] },
      { category: 'audio', subtype: 'ost' },
    ];
    const podcasts = [
      { sourceRefs: [{ namespace: 'applepodcasts', externalId: '123456', canonicalUrl: 'https://podcasts.apple.com/podcast/id123456' }] },
      { sourceRefs: [{ namespace: 'xiaoyuzhou', externalId: 'podcast/abc123', canonicalUrl: 'https://www.xiaoyuzhoufm.com/podcast/abc123' }] },
      { sourceRefs: [{ namespace: 'podcast_rss', externalId: 'feed.example.com/rss', canonicalUrl: 'https://feed.example.com/rss' }] },
      { sourceRefs: [{ namespace: 'neodb', externalId: 'podcast/pod1234567', canonicalUrl: 'https://neodb.social/podcast/pod1234567' }] },
      { sourceRefs: [{ namespace: 'spotify', externalId: 'show/4rOoJ6Egrf8K2IrywzwOMk', canonicalUrl: 'https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk' }] },
      { category: 'audio', subtype: 'radio_drama' },
    ];

    for (const s of singles) {
      for (const a of albums) {
        const res = checkWorkEquivalenceCompatibility(s, a);
        expect(res.compatible).toBe(false);
        if (!res.compatible) expect(res.code).toBe('audio_single_album_mismatch');
      }
      for (const p of podcasts) {
        const res = checkWorkEquivalenceCompatibility(s, p);
        expect(res.compatible).toBe(false);
        if (!res.compatible) expect(res.code).toBe('audio_podcast_mismatch');
      }
    }
    for (const a of albums) {
      for (const p of podcasts) {
        const res = checkWorkEquivalenceCompatibility(a, p);
        expect(res.compatible).toBe(false);
        if (!res.compatible) expect(res.code).toBe('audio_podcast_mismatch');
      }
    }
    // Same-form pairs remain compatible
    expect(areWorkSetsEquivalenceCompatible(singles[0], singles[1])).toBe(true);
    expect(areWorkSetsEquivalenceCompatible(albums[0], albums[3])).toBe(true);
    expect(areWorkSetsEquivalenceCompatible(podcasts[0], podcasts[4])).toBe(true);
  });

  it('prevents neutral intermediaries (e.g. Bangumi audio / anime) from bridging incompatible forms', () => {
    const bgmAudio = {
      namespace: 'bangumi',
      externalId: '330001',
      canonicalUrl: 'https://bgm.tv/subject/330001',
      extractedCategory: 'audio',
      extractedSubtype: null,
    };
    const spAlbum = {
      namespace: 'spotify',
      externalId: 'album/7zZ3KwEGtfIyMf0C2IJqdm',
      canonicalUrl: 'https://open.spotify.com/album/7zZ3KwEGtfIyMf0C2IJqdm',
    };
    const spTrack = {
      namespace: 'spotify',
      externalId: 'track/5RhWszHMSKzb7KiXk4Ae0M',
      canonicalUrl: 'https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M',
    };

    // Neutral Bangumi audio alone is compatible with either album or single
    expect(areWorkSetsEquivalenceCompatible({ category: 'audio', sourceRefs: [bgmAudio] }, { sourceRefs: [spAlbum] })).toBe(true);
    expect(areWorkSetsEquivalenceCompatible({ category: 'audio', sourceRefs: [bgmAudio] }, { sourceRefs: [spTrack] })).toBe(true);

    // Once Album + Bangumi are in the same work set, Single MUST be rejected!
    const albumPlusBgm = { category: 'audio', sourceRefs: [bgmAudio, spAlbum] };
    const bridged = checkWorkEquivalenceCompatibility(albumPlusBgm, { sourceRefs: [spTrack] });
    expect(bridged.compatible).toBe(false);
    if (!bridged.compatible) expect(bridged.code).toBe('audio_single_album_mismatch');

    // Screen neutral anime cannot bridge movie and tv either
    const bgmAnime = { namespace: 'bangumi', externalId: '400602', canonicalUrl: 'https://bgm.tv/subject/400602', extractedCategory: 'screen', extractedSubtype: 'anime' };
    const tmdbMovie = { namespace: 'tmdb', externalId: 'movie/123', canonicalUrl: 'https://www.themoviedb.org/movie/123' };
    const tmdbTv = { namespace: 'tmdb', externalId: 'tv/456', canonicalUrl: 'https://www.themoviedb.org/tv/456' };
    expect(areWorkSetsEquivalenceCompatible({ category: 'screen', subtype: 'anime', sourceRefs: [bgmAnime] }, { sourceRefs: [tmdbMovie] })).toBe(true);
    expect(areWorkSetsEquivalenceCompatible({ category: 'screen', subtype: 'anime', sourceRefs: [bgmAnime] }, { sourceRefs: [tmdbTv] })).toBe(true);
    const screenBridge = checkWorkEquivalenceCompatibility({ category: 'screen', sourceRefs: [bgmAnime, tmdbMovie] }, { sourceRefs: [tmdbTv] });
    expect(screenBridge.compatible).toBe(false);
    if (!screenBridge.compatible) expect(screenBridge.code).toBe('screen_movie_tv_mismatch');
  });

  it('enforces Tier 2 book (comic ≠ text), screen (movie ≠ tv), and game (tabletop ≠ video_game) while allowing same-form video game merges', () => {
    const comic = { category: 'book', subtype: 'comic', sourceRefs: [{ namespace: 'mangaupdates', externalId: '12345', canonicalUrl: 'https://www.mangaupdates.com/series/12345' }] };
    const webNovel = { category: 'book', subtype: 'web_novel', sourceRefs: [{ namespace: 'qidian', externalId: '1015648531', canonicalUrl: 'https://book.qidian.com/info/1015648531/' }] };
    const genericBook = { category: 'book', sourceRefs: [{ namespace: 'douban', externalId: '1001', canonicalUrl: 'https://book.douban.com/subject/1001/' }] };
    expect(checkWorkEquivalenceCompatibility(comic, webNovel)).toMatchObject({ compatible: false, code: 'book_comic_text_mismatch' });
    expect(areWorkSetsEquivalenceCompatible(genericBook, comic)).toBe(true);
    expect(areWorkSetsEquivalenceCompatible(genericBook, webNovel)).toBe(true);

    const movie = { sourceRefs: [{ namespace: 'neodb', externalId: 'movie/mv12345678', canonicalUrl: 'https://neodb.social/movie/mv12345678' }] };
    const tv = { sourceRefs: [{ namespace: 'neodb', externalId: 'tv/tv12345678', canonicalUrl: 'https://neodb.social/tv/tv12345678' }] };
    expect(checkWorkEquivalenceCompatibility(movie, tv)).toMatchObject({ compatible: false, code: 'screen_movie_tv_mismatch' });

    const tabletop = { sourceRefs: [{ namespace: 'bgg', externalId: '174430', canonicalUrl: 'https://boardgamegeek.com/boardgame/174430' }] };
    const steam = { category: 'game', subtype: 'rpg', sourceRefs: [{ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/' }] };
    const xbox = { category: 'game', subtype: 'action', sourceRefs: [{ namespace: 'xbox', externalId: '9NBLGGH12345', canonicalUrl: 'https://www.xbox.com/games/store/_/9NBLGGH12345' }] };
    const vndb = { category: 'game', subtype: 'visual_novel', sourceRefs: [{ namespace: 'vndb', externalId: 'v2002', canonicalUrl: 'https://vndb.org/v2002' }] };
    const gog = { category: 'game', sourceRefs: [{ namespace: 'gog', externalId: 'disco_elysium', canonicalUrl: 'https://www.gog.com/en/game/disco_elysium' }] };

    expect(checkWorkEquivalenceCompatibility(tabletop, steam)).toMatchObject({ compatible: false, code: 'game_tabletop_video_mismatch' });
    expect(areWorkSetsEquivalenceCompatible(steam, xbox)).toBe(true);
    expect(areWorkSetsEquivalenceCompatible(steam, vndb)).toBe(true);
    expect(areWorkSetsEquivalenceCompatible(steam, gog)).toBe(true);
    expect(() => assertWorkEquivalenceCompatible(tabletop, steam)).toThrow(WorkEquivalenceError);
  });
});

describe('Wave 62: Global Anti-URL Creator Sanitizer', () => {
  it('rejects URL-like creators across schemes, protocol-relative, www, and bare domain/path while preserving real artist names', () => {
    for (const bad of [
      'https://open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2',
      'http://example.com/author/123',
      '//open.spotify.com/artist/0gxyHStUsqpMadRV0Di1Qt',
      'www.spotify.com/artist/123',
      'open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2',
      'bgm.tv/person/12345',
      'unknown',
      'N/A',
      '   ',
    ]) {
      expect(sanitizeCreatorText(bad), bad).toBeUndefined();
    }
    expect(isUrlLikeCreator('https://open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2')).toBe(true);
    expect(isUrlLikeCreator('open.spotify.com/artist/abc')).toBe(true);

    for (const good of [
      'Hikaru Utada',
      '宇多田ヒカル',
      '周杰伦',
      'J.K. Rowling',
      'Dr. Dre',
      'M.I.A.',
      'will.i.am',
      'AC/DC',
      'Type-Moon / ufotable',
      '5pb. / MAGES.',
    ]) {
      expect(isUrlLikeCreator(good), good).toBe(false);
      expect(sanitizeCreatorText(good), good).toBe(good);
    }
  });
});
