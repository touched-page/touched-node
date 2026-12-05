import { expect, it } from 'vitest';
import { matchesCatalogSourceIdentity } from '../src/utils/catalog-source-identity.js';

it.each([
  ['steam', '632470', 'https://store.steampowered.com/app/632470/Disco_Elysium/'],
  ['bangumi', '326', 'https://bgm.tv/subject/326'],
  ['vndb', 'v2002', 'https://vndb.org/v2002'],
  ['applemusic', '1555511092', 'https://music.apple.com/jp/album/one-last-kiss-ep/1555511092'],
  ['applemusic', 'song/1845819875', 'https://music.apple.com/us/album/%E7%A7%81%E5%A5%94/1845819682?i=1845819875'],
  ['applemusic', 'song/1845819875', 'https://music.apple.com/song/1845819875'],
  ['applemusic', 'song/1845819875', 'https://music.apple.com/us/song/%E7%A7%81%E5%A5%94/1845819875'],
  ['musicbrainz', 'b1392450-e666-3926-a536-22c65f834433', 'https://musicbrainz.org/release-group/b1392450-e666-3926-a536-22c65f834433'],
  ['musicbrainz', 'recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3', 'https://musicbrainz.org/recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3'],
  ['ypshuo', '12345', 'https://www.ypshuo.com/novel/12345.html'],
  ['ypshuo', '12345', 'https://www.ypshuo.com/book/12345'],
  ['googlebooks', 'zyTCAlFPjgYC', 'https://books.google.com/books?id=zyTCAlFPjgYC'],
  ['tmdb', 'movie/550', 'https://www.themoviedb.org/movie/550'],
  ['imdb', 'tt0133093', 'https://www.imdb.com/title/tt0133093/'],
  ['igdb', 'the-witcher-3-wild-hunt', 'https://www.igdb.com/games/the-witcher-3-wild-hunt'],
  ['neodb', 'book/7OGqnJkxiQZImAxD9aAgMr', 'https://neodb.social/book/7OGqnJkxiQZImAxD9aAgMr'],
  ['neodb', 'tv/season/1mXAyR60koQYq5kCM31SjN', 'https://neodb.social/tv/season/1mXAyR60koQYq5kCM31SjN'],
  ['neodb', 'game/5pvs201VxbkldH4LOEtDVt', 'https://neodb.social/game/5pvs201VxbkldH4LOEtDVt'],
  ['neodb', 'album/1kuiN0moh7A5noue6TJjoM', 'https://neodb.social/album/1kuiN0moh7A5noue6TJjoM'],
  ['neodb', 'podcast/6b4pji77bWy6GXSNlRySag', 'https://neodb.social/podcast/6b4pji77bWy6GXSNlRySag'],
  ['xbox', '9PP5G1F0C2B6', 'https://www.xbox.com/games/store/_/9PP5G1F0C2B6'],
  ['xbox', '9PP5G1F0C2B6', 'https://www.xbox.com/en-US/games/store/halo-infinite/9PP5G1F0C2B6'],
  ['xbox', '9MW9469V91LM', 'https://www.xbox.com/zh-CN/games/store/hollow-knight/9mw9469v91lm'],
])('accepts the exact %s catalog identity', (namespace, id, url) => {
  expect(matchesCatalogSourceIdentity(namespace, id, url)).toBe(true);
  expect(matchesCatalogSourceIdentity(namespace, `${id}-other`, url)).toBe(false);
});

it('rejects ambiguous or non-HTTPS source URLs', () => {
  expect(matchesCatalogSourceIdentity('googlebooks', 'good', 'https://books.google.com/books?id=good&id=other')).toBe(false);
  expect(matchesCatalogSourceIdentity('vndb', 'v2002', 'http://vndb.org/v2002')).toBe(false);
  expect(matchesCatalogSourceIdentity('vndb', 'v2002', 'https://user@vndb.org/v2002')).toBe(false);
  expect(matchesCatalogSourceIdentity('vndb', 'v2002', 'https://vndb.org.example/v2002')).toBe(false);
  // Apple Music song vs album non-collision and anti-spoofing
  expect(matchesCatalogSourceIdentity('applemusic', '1845819875', 'https://music.apple.com/song/1845819875')).toBe(false);
  expect(matchesCatalogSourceIdentity('applemusic', '1845819682', 'https://music.apple.com/us/album/%E7%A7%81%E5%A5%94/1845819682?i=1845819875')).toBe(false);
  expect(matchesCatalogSourceIdentity('applemusic', '1845819875', 'https://music.apple.com/us/album/%E7%A7%81%E5%A5%94/1845819682?i=1845819875')).toBe(false);
  expect(matchesCatalogSourceIdentity('applemusic', 'song/1845819875', 'https://music.apple.com/us/album/%E7%A7%81%E5%A5%94/1845819682')).toBe(false);
  expect(matchesCatalogSourceIdentity('applemusic', 'song/1845819875', 'https://music.apple.com/us/album/%E7%A7%81%E5%A5%94/1845819682?i=1845819875&i=999')).toBe(false);
  // MusicBrainz recording vs release-group non-collision and anti-spoofing
  expect(matchesCatalogSourceIdentity('musicbrainz', '3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3', 'https://musicbrainz.org/recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3')).toBe(false);
  expect(matchesCatalogSourceIdentity('musicbrainz', 'recording/b1392450-e666-3926-a536-22c65f834433', 'https://musicbrainz.org/release-group/b1392450-e666-3926-a536-22c65f834433')).toBe(false);
});
