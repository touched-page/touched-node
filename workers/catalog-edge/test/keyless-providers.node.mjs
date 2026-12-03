import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import worker from '../src/index.ts';

const BASE = 'https://edge.example';
const SITE = 'https://touched.page';
const TEST_API_KEY = 'test-keyless-static-key';

function setup(t, upstream) {
  const calls = [], pending = [], cache = new Map();
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const u = new URL(url);
    calls.push({ url: u, init });
    return upstream(u, init);
  });
  const previousCaches = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  Object.defineProperty(globalThis, 'caches', {
    configurable: true,
    value: {
      default: {
        match: async key => cache.get(key)?.clone(),
        put: async (key, response) => { cache.set(key, response.clone()); },
      },
    },
  });
  t.after(() => {
    if (previousCaches) Object.defineProperty(globalThis, 'caches', previousCaches);
    else delete globalThis.caches;
  });
  const call = async (path, { origin = SITE, method = 'GET', env = {}, headers = {}, auth = TEST_API_KEY } = {}) => {
    const mergedEnv = { CATALOG_EDGE_API_KEYS: TEST_API_KEY, ...env };
    const authHeaders = auth ? { authorization: `Bearer ${auth}` } : {};
    const res = await worker.fetch(new Request(BASE + path, {
      method, headers: { ...(origin !== null ? { origin } : {}), ...authHeaders, ...headers },
    }), mergedEnv, { waitUntil: promise => { pending.push(promise); } });
    await Promise.all(pending.splice(0));
    return res;
  };
  return { call, calls, cache };
}

test('individual keyless provider routes normalize fields, locale, and NSFW flags', async t => {
  const { call, calls } = setup(t, (url, init) => {
    switch (url.hostname) {
      case 'ranobedb.org':
        return Response.json({
          series: [{
            id: 42, title: 'Spice and Wolf', title_orig: '狼と香辛料', romaji_orig: 'Ookami to Koushinryou',
            c_start_date: '2006-02-10', book: { image: { filename: 'cov/42.jpg', nsfw: true } },
          }],
        });
      case 'api.syosetsu.com':
        return Response.json([
          { allcount: 1 },
          { title: '転生したらスライムだった件', ncode: 'N6316BN', writer: '伏瀬', general_firstup: '2013-02-20 00:00:00' },
        ]);
      case 'openlibrary.org':
        return Response.json({
          docs: [{ key: '/works/OL82563W', title: 'Dune', author_name: ['Frank Herbert'], first_publish_year: 1965, cover_i: 991 }],
        });
      case 'api.mangaupdates.com':
        return Response.json({
          results: [{
            record: {
              series_id: 66296374554, url: 'https://www.mangaupdates.com/series/ugf5dzu/test-novel',
              title: 'Ascendance &amp; Bookworm', type: 'Novel', year: '2015',
              image: { url: { original: 'https://cdn.mangaupdates.com/img/123.jpg' } },
            },
          }],
        });
      case 'graphql.anilist.co': {
        const body = JSON.parse(init.body);
        assert.equal(body.variables.type, undefined);
        return Response.json({
          data: {
            Page: {
              media: [
                {
                  id: 154587, type: 'ANIME', format: 'TV', isAdult: false,
                  title: { native: '葬送のフリーレン', romaji: 'Sousou no Frieren', english: 'Frieren' },
                  startDate: { year: 2023 }, coverImage: { large: 'https://s4.anilist.co/file/large.jpg', medium: 'https://s4.anilist.co/file/med.jpg' },
                  studios: { nodes: [{ name: 'Madhouse' }] },
                },
                {
                  id: 999999, type: 'MANGA', format: 'NOVEL', isAdult: true,
                  title: { native: 'アダルト文庫', romaji: 'Adult Bunko', english: 'Adult Bunko' },
                  startDate: { year: 2021 }, coverImage: { large: 'https://s4.anilist.co/file/a.jpg' },
                  studios: { nodes: [] },
                },
              ],
            },
          },
        });
      }
      case 'v3.sg.media-imdb.com':
        return Response.json({
          d: [
            { id: 'tt0816692', qid: 'movie', l: 'Interstellar', s: 'Matthew McConaughey', y: 2014, i: { imageUrl: 'https://m.media-amazon.com/images/I/1.jpg' } },
            { id: 'tt9999999', qid: 'videoGame', l: 'Game Entry Should Filter', y: 2020 },
          ],
        });
      case 'api.jikan.moe':
        return Response.json({
          data: [
            {
              mal_id: 5114, title: 'Fullmetal Alchemist', title_english: 'Fullmetal Alchemist: Brotherhood',
              title_japanese: '鋼の錬金術師', rating: 'R - 17+ (violence & profanity)',
              year: 2009, images: { jpg: { large_image_url: 'https://cdn.myanimelist.net/images/1.jpg' } },
              studios: [{ name: 'Bones' }],
            },
            {
              mal_id: 7777, title: 'Adult OVA', rating: 'Rx - Hentai',
              images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/2.jpg' } },
            },
            {
              mal_id: 8888, title: 'Ecchi Show', rating: 'R+ - Mild Nudity',
              images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/3.jpg' } },
            },
          ],
        });
      case 'catalog.gog.com':
        return Response.json({
          products: [{
            slug: 'disco_elysium_the_final_cut', title: 'Disco Elysium',
            developers: ['ZA/UM'], releaseDate: '2019-10-15',
            coverVertical: 'https://images.gog-statics.com/disco.jpg',
          }],
        });
      case 'itunes.apple.com':
        return Response.json({
          results: [{
            collectionId: 1200361736, collectionName: 'The Daily', artistName: 'The New York Times',
            releaseDate: '2024-01-01', artworkUrl600: 'https://is1-ssl.mzstatic.com/pod600.jpg',
            collectionExplicitness: 'explicit',
          }],
        });
      case 'musicbrainz.org':
        assert.match(init.headers.get('user-agent'), /^touched\.page\/1\.0/);
        return Response.json({
          'release-groups': [{
            id: 'f5093c06-23e3-404f-aeaa-40f72885ee3a', title: 'OK Computer',
            'first-release-date': '1997-05-21', 'artist-credit': [{ name: 'Radiohead' }],
          }],
        });
      default:
        throw new Error('unexpected host: ' + url.hostname);
    }
  });

  const ranobe = await (await call('/v1/ranobedb/search?q=wolf&locale=ja')).json();
  assert.equal(ranobe.candidates[0].title, '狼と香辛料');
  assert.equal(ranobe.candidates[0].subtype, 'light_novel');
  assert.equal(ranobe.candidates[0].releaseYear, 2006);
  assert.equal(ranobe.candidates[0].coverUrl, 'https://images.ranobedb.org/cov/42.jpg');
  assert.equal(ranobe.candidates[0].isNsfw, true);

  const syo = await (await call('/v1/syosetsu/search?q=slime')).json();
  assert.equal(syo.candidates[0].externalId, 'n6316bn');
  assert.equal(syo.candidates[0].canonicalUrl, 'https://ncode.syosetsu.com/n6316bn/');
  assert.equal(syo.candidates[0].creator, '伏瀬');

  const ol = await (await call('/v1/openlibrary/search?q=dune')).json();
  assert.equal(ol.candidates[0].externalId, 'OL82563W');
  assert.equal(ol.candidates[0].coverUrl, 'https://covers.openlibrary.org/b/id/991-L.jpg');

  const mu = await (await call('/v1/mangaupdates/search?q=bookworm')).json();
  assert.equal(mu.candidates[0].externalId, 'ugf5dzu');
  assert.equal(mu.candidates[0].title, 'Ascendance & Bookworm');
  assert.equal(mu.candidates[0].subtype, 'light_novel');

  const al = await (await call('/v1/anilist/search?q=frieren&media=all&locale=en')).json();
  assert.equal(al.candidates.length, 2);
  assert.equal(al.candidates[0].externalId, 'anime/154587');
  assert.equal(al.candidates[0].mediaType, 'film');
  assert.equal(al.candidates[0].isNsfw, false);
  assert.equal(al.candidates[1].subtype, 'light_novel');
  assert.equal(al.candidates[1].isNsfw, true);

  const im = await (await call('/v1/imdb/search?q=interstellar')).json();
  assert.equal(im.candidates.length, 1);
  assert.equal(im.candidates[0].externalId, 'tt0816692');
  assert.equal(im.candidates[0].subtype, 'movie');

  const malRes = await (await call('/v1/mal/search?q=fma&locale=en')).json();
  assert.equal(malRes.candidates.map(c => c.isNsfw).join(','), 'false,true,true');
  assert.equal(malRes.candidates[0].title, 'Fullmetal Alchemist: Brotherhood');

  const gogRes = await (await call('/v1/gog/search?q=disco')).json();
  assert.equal(gogRes.candidates[0].canonicalUrl, 'https://www.gog.com/en/game/disco_elysium_the_final_cut');
  assert.equal(gogRes.candidates[0].creator, 'ZA/UM');

  const podRes = await (await call('/v1/applepodcasts/search?q=daily')).json();
  assert.equal(podRes.candidates[0].namespace, 'applepodcasts');
  assert.equal(podRes.candidates[0].subtype, 'podcast');
  assert.equal(podRes.candidates[0].isNsfw, true);

  const mbRes = await (await call('/v1/musicbrainz/search?q=ok+computer')).json();
  assert.equal(mbRes.candidates[0].coverUrl, 'https://coverartarchive.org/release-group/f5093c06-23e3-404f-aeaa-40f72885ee3a/front-500');
  assert.equal(mbRes.candidates[0].releaseYear, 1997);
  assert.equal(calls.length, 10);
});

test('/v1/keyless/search filters by media, signs cached hits freshly, and validates query params', async t => {
  const secret = 'keyless-hmac-secret';
  const env = { CATALOG_EDGE_HMAC_SECRET: secret };
  let now = 1_850_000_000_000;
  t.mock.method(Date, 'now', () => now);

  const { call, calls, cache } = setup(t, (url) => {
    if (url.hostname === 'catalog.gog.com') {
      return Response.json({ products: [{ slug: 'hades', title: 'Hades', developers: ['Supergiant'], releaseDate: '2020-09-17' }] });
    }
    if (url.hostname === 'itunes.apple.com') {
      return Response.json({ results: [{ collectionId: 55, collectionName: 'Podcast X', artistName: 'Host', releaseDate: '2024-01-01' }] });
    }
    if (url.hostname === 'musicbrainz.org') {
      return Response.json({ 'release-groups': [{ id: '11111111-1111-4111-8111-111111111111', title: 'Album Y', 'first-release-date': '2022' }] });
    }
    throw new Error('unexpected host: ' + url.hostname);
  });

  assert.equal((await call('/v1/keyless/search?q=x&providers=steam')).status, 400);
  assert.equal((await call('/v1/keyless/search?q=x&provider=gog&providers=imdb')).status, 400);
  assert.equal((await call('/v1/gog/search?q=x', { method: 'POST' })).status, 405);

  const gameRes = await (await call('/v1/keyless/search?q=hades&media=game', { env })).json();
  assert.deepEqual(gameRes.providersUsed, ['gog']);
  assert.equal(gameRes.candidates[0].namespace, 'gog');
  const firstSig = gameRes.candidates[0].catalogSig;
  assert.ok(firstSig);

  const cachedGame = cache.get(BASE + '/__catalog-cache/v1/gog?q=hades&locale=zh-CN&media=game');
  assert.equal((await cachedGame.clone().json())[0].catalogSig, undefined);

  now += 610_000;
  const hitRes = await (await call('/v1/keyless/search?q=hades&media=game', { env })).json();
  assert.equal(hitRes.cached, true);
  assert.notEqual(hitRes.candidates[0].catalogSig, firstSig);
  const expiry = Math.floor(now / 1000) + 600;
  assert.equal(hitRes.candidates[0].catalogSig, expiry + '.' + createHmac('sha256', secret).update(JSON.stringify([
    expiry, 'gog', 'hades', 'https://www.gog.com/en/game/hades', 'Hades', [['en', ['Hades']]],
    'game', '', 'Supergiant', 2020, false,
  ])).digest('base64url'));

  const audioRes = await (await call('/v1/keyless/search?q=pod&media=audio&providers=applepodcasts,musicbrainz,gog')).json();
  assert.deepEqual(audioRes.providersUsed, ['applepodcasts', 'musicbrainz']);
  assert.deepEqual(audioRes.candidates.map(c => c.namespace), ['applepodcasts', 'musicbrainz']);
  assert.equal(calls.length, 3);
});
