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
  ['googlebooks', 'zyTCAlFPjgYC', 'https://books.google.com/books?id=zyTCAlFPjgYC'],
  ['tmdb', 'movie/550', 'https://www.themoviedb.org/movie/550'],
  ['imdb', 'tt0133093', 'https://www.imdb.com/title/tt0133093/'],
  ['igdb', 'the-witcher-3-wild-hunt', 'https://www.igdb.com/games/the-witcher-3-wild-hunt'],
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
});
