import { describe, expect, it } from 'vitest';
import { STARTER_RULE_PACK } from '../src/site-rules/index.js';
import {
  createWebApp,
  filterPublicSourceRefs,
  hasVerifiedWorkSource,
  isVerifiedSourceRef,
  isVerifiedSourceUrl,
  isVerifiedWorkSourceRef,
  passesPublicCatalogSourceGate,
  renderSourceBadgeSvg,
  resolveSourceBadge,
  VERIFIED_SOURCE_HOSTS,
  VERIFIED_SOURCE_REGISTRY,
} from '../src/index.js';

describe('Single-Source-of-Truth Verified Public Domains Registry & Declarative Badges', () => {
  it('includes all 12 starter pack sites plus curated authoritative catalog/store domains', () => {
    expect(VERIFIED_SOURCE_REGISTRY.length).toBeGreaterThanOrEqual(84);
    expect(VERIFIED_SOURCE_HOSTS.length).toBeGreaterThanOrEqual(216);

    const byNamespace = new Map(VERIFIED_SOURCE_REGISTRY.map(d => [d.namespace.toLowerCase(), d]));
    for (const rule of STARTER_RULE_PACK.rules) {
      const def = byNamespace.get(rule.namespace.toLowerCase());
      expect(def, `missing starter namespace in @touched/shared: ${rule.namespace}`).toBeDefined();
      for (const host of rule.hosts) {
        expect(def!.hosts, `missing starter host ${host} for ${rule.namespace}`).toContain(host.toLowerCase());
      }
      if (rule.badge) {
        expect(def!.badge.label).toBe(rule.badge.label);
        expect(def!.badge.bg).toBe(rule.badge.bg);
        expect(def!.badge.fg).toBe(rule.badge.fg);
      }
    }

    const verifiedUrls = [
      'https://store.steampowered.com/app/632470/',
      'https://movie.douban.com/subject/1292052/',
      'https://bgm.tv/subject/400602',
      'https://vndb.org/v2002',
      'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119',
      'https://www.dlsite.com/maniax/work/=/product_id/RJ01234567.html',
      'https://www.dmm.co.jp/dc/pcgame/-/detail/=/cid=12345/',
      'https://www.imdb.com/title/tt6751668/',
      'https://letterboxd.com/film/parasite-2019/',
      'https://www.goodreads.com/book/show/44767458-dune',
      'https://rateyourmusic.com/release/album/radiohead/ok-computer/',
      'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
      'https://music.apple.com/us/album/ok-computer/1097861387',
      'https://music.163.com/#/album?id=12345',
      'https://www.discogs.com/master/21491',
      'https://musicbrainz.org/release-group/b1392450-e666-3926-a536-22c65f834433',
      'https://anilist.co/anime/154587',
      'https://myanimelist.net/anime/52991',
      'https://www.igdb.com/games/disco-elysium',
      'https://howlongtobeat.com/game/68151',
      'https://www.taptap.cn/app/231540',
      'https://www.gog.com/en/game/disco_elysium',
      'https://creator.itch.io/celeste-classic',
      'https://store.epicgames.com/en-US/p/alan-wake-2',
      'https://www.metacritic.com/game/disco-elysium/',
      'https://opencritic.com/game/8436/disco-elysium',
      'https://book.qidian.com/info/1010868264/',
      'https://weread.qq.com/web/bookDetail/a57325c05c8ed3a57224187',
      'https://www.themoviedb.org/movie/496243',
      'https://www.bilibili.com/bangumi/media/md28229899',
      'https://bookwalker.jp/de12345/',
      'https://www.books.com.tw/products/0010888888',
      'https://www.amazon.co.jp/dp/B08XYZ1234',
      'https://zh.wikipedia.org/wiki/极乐迪斯科',
      'https://zh.moegirl.org.cn/葬送的芙莉莲',
    ];
    for (const url of verifiedUrls) {
      expect(isVerifiedSourceUrl(url), `expected verified: ${url}`).toBe(true);
    }

    const unverifiedUrls = [
      'https://random-blog.example/post/1',
      'https://store.steampowered.com.evil.com/app/632470/',
      'https://evil-letterboxd.com/film/test/',
      'https://user:pass@store.steampowered.com/app/632470/',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'https://touched.page/works/disco-elysium',
      'http://127.0.0.1:4200/works/test',
      '',
    ];
    for (const url of unverifiedUrls) {
      expect(isVerifiedSourceUrl(url), `expected unverified: ${url}`).toBe(false);
    }

    // Spoofed namespace with an unverified URL must be rejected
    expect(
      isVerifiedSourceRef({
        namespace: 'steam',
        externalId: '632470',
        canonicalUrl: 'https://phish.example/app/632470/',
      }),
    ).toBe(false);
    expect(
      isVerifiedSourceRef({
        namespace: 'custom',
        externalId: '632470',
        canonicalUrl: 'https://store.steampowered.com/app/632470/',
      }),
    ).toBe(true);

    // Public WorkDB Verified-Source Gate (Scheme A): isVerifiedWorkSourceRef / hasVerifiedWorkSource / passesPublicCatalogSourceGate
    expect(isVerifiedWorkSourceRef({ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/' })).toBe(true);
    expect(isVerifiedWorkSourceRef({ namespace: 'bgm', externalId: '400602', canonicalUrl: 'https://bgm.tv/subject/400602' })).toBe(true);
    expect(isVerifiedWorkSourceRef({ namespace: 'douban_movie', externalId: '1292052', canonicalUrl: 'https://movie.douban.com/subject/1292052/' })).toBe(true);
    expect(isVerifiedWorkSourceRef({ namespace: 'erogamescape', externalId: '13119' })).toBe(true);
    // Synthetic `web` anchor, empty externalId, unverified namespace/URL, or namespace/host mismatch MUST return false
    expect(isVerifiedWorkSourceRef({ namespace: 'web', externalId: 'abc12345', canonicalUrl: 'https://touched.page/works/abc12345' })).toBe(false);
    expect(isVerifiedWorkSourceRef({ namespace: 'web', externalId: 'abc12345', canonicalUrl: '' })).toBe(false);
    expect(isVerifiedWorkSourceRef({ namespace: 'steam', externalId: '', canonicalUrl: 'https://store.steampowered.com/app/632470/' })).toBe(false);
    expect(isVerifiedWorkSourceRef({ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://phish.example/app/632470/' })).toBe(false);
    expect(isVerifiedWorkSourceRef({ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://bgm.tv/subject/400602' })).toBe(false);
    expect(isVerifiedWorkSourceRef({ namespace: 'custom', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/' })).toBe(false);
    expect(isVerifiedWorkSourceRef({ namespace: 'github.com', externalId: 'alice/repo', canonicalUrl: 'https://github.com/alice/repo' })).toBe(false);
    expect(hasVerifiedWorkSource([])).toBe(false);
    expect(passesPublicCatalogSourceGate([])).toBe(false);
    expect(passesPublicCatalogSourceGate([{ namespace: 'web', externalId: 'k7m4p9x2', canonicalUrl: 'https://touched.page/works/k7m4p9x2' }])).toBe(false);
    expect(passesPublicCatalogSourceGate([{ namespace: 'notes.example', externalId: '1', canonicalUrl: 'https://notes.example/1' }])).toBe(false);
    expect(
      passesPublicCatalogSourceGate([
        { namespace: 'web', externalId: 'k7m4p9x2', canonicalUrl: 'https://touched.page/works/k7m4p9x2' },
        { namespace: 'bangumi', externalId: '400602', canonicalUrl: 'https://bgm.tv/subject/400602' },
      ]),
    ).toBe(true);
  });

  it('renders declarative circular badges safely and fails closed on malicious custom badges', () => {
    const lb = resolveSourceBadge({ namespace: 'letterboxd', canonicalUrl: 'https://letterboxd.com/film/parasite-2019/' });
    expect(lb.verified).toBe(true);
    expect(lb.badge).toEqual({ label: 'LB', bg: '#14181C', fg: '#00E054', icon: 'film' });
    const lbSvg = renderSourceBadgeSvg(lb.badge);
    expect(lbSvg).toContain('fill="#14181C"');
    expect(lbSvg).toContain('stroke="#00E054"');
    expect(lbSvg).toContain('data-badge-monogram="LB"');
    expect(lbSvg).toContain('stroke-linecap="round"');
    expect(lbSvg).not.toContain('<text');

    const steam = resolveSourceBadge({ namespace: 'steam', canonicalUrl: 'https://store.steampowered.com/app/632470/' });
    expect(steam.verified).toBe(true);
    const steamSvg = renderSourceBadgeSvg(steam.badge);
    expect(steamSvg).toContain('fill="#132E53"');
    expect(steamSvg).toContain('fill-rule="evenodd"');
    expect(steamSvg).toContain('M12 0a12 12 0 1 0 0 24a12 12 0 1 0 0-24Z');

    const spotify = resolveSourceBadge({ namespace: 'spotify', canonicalUrl: 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE' });
    expect(spotify.verified).toBe(true);
    const spotifySvg = renderSourceBadgeSvg(spotify.badge);
    expect(spotifySvg).toContain('fill-rule="evenodd"');
    expect(spotifySvg).toContain('M12 0a12 12 0 1 0 0 24a12 12 0 1 0 0-24Z');

    const bilibili = resolveSourceBadge({ namespace: 'bilibili', canonicalUrl: 'https://www.bilibili.com/bangumi/media/md28229899' });
    expect(renderSourceBadgeSvg(bilibili.badge)).toContain('translate(6.4,6.4) scale(0.8)');

    const douban = resolveSourceBadge({ namespace: 'douban', canonicalUrl: 'https://movie.douban.com/subject/1292052/' });
    expect(renderSourceBadgeSvg(douban.badge)).toContain('translate(6.6,6.6) scale(0.78)');

    const unverified = resolveSourceBadge({ namespace: 'notes.example', canonicalUrl: 'https://notes.example/a' });
    expect(unverified.verified).toBe(false);
    expect(renderSourceBadgeSvg(unverified.badge)).toContain('fill="#334155"');

    // Malicious badge payload fails closed to safe default globe SVG
    const xssSvg = renderSourceBadgeSvg({
      label: '<script>',
      bg: '#000000" onload="alert(1)',
      fg: 'javascript:alert(1)',
      icon: 'https://evil.example/x.svg',
    });
    expect(xssSvg).not.toContain('<script');
    expect(xssSvg).not.toContain('onload');
    expect(xssSvg).not.toContain('javascript:');
    expect(xssSvg).toContain('fill="#334155"');

    const filtered = filterPublicSourceRefs(
      [
        { namespace: 'steam', canonicalUrl: 'https://store.steampowered.com/app/632470/' },
        { namespace: 'notes.example', canonicalUrl: 'https://notes.example/secret' },
      ],
      { includeUnverified: false },
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0].namespace).toBe('steam');
  });

  it('enforces Two-Layer Domain Gate across /works/:id, owner vs visitor /@handle, Work Editor, /@handle/touched.json, and <touched-work-card>', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const unverifiedUrl = 'https://private-custom-site.example/entry/9988';

    // Link an unverified personal URL onto an existing work owned by lin
    const linkRes = await app.request('/@lin/works/frieren/sources', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        'x-requested-with': 'fetch',
      },
      body: JSON.stringify({ url: unverifiedUrl }),
    });
    expect(linkRes.status).toBe(200);
    const linkJson = (await linkRes.json()) as { ok: boolean; verified: boolean; sourceRef: { canonicalUrl: string } };
    expect(linkJson.ok).toBe(true);
    expect(linkJson.verified).toBe(false);
    expect(linkJson.sourceRef.canonicalUrl).toBe(unverifiedUrl);

    // 1. Owner Work Editor Tab 3 displays BOTH verified & unverified links, marking unverified with "仅自己可见" / "Personal link"
    const editZhHtml = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
    expect(editZhHtml).toContain(unverifiedUrl);
    expect(editZhHtml).toContain('data-source-unverified="true"');
    expect(editZhHtml).toContain('仅自己可见');

    const editEnHtml = await (await app.request('/@lin/works/frieren/edit?tab=media&hl=en', {
      headers: { cookie: 'tp_hl=en' },
    })).text();
    expect(editEnHtml).toContain(unverifiedUrl);
    expect(editEnHtml).toContain('Personal link');

    // 2. Owner Library Stage (/@lin?tab=library&work=frieren) preserves unverified link
    const ownerSpaceHtml = await (await app.request('/@lin?tab=library&work=frieren')).text();
    expect(ownerSpaceHtml).toContain(unverifiedUrl);

    // 3. Public /works/frieren suppresses unverified link while keeping verified Bangumi badge
    const workPageHtml = await (await app.request('/works/frieren')).text();
    expect(workPageHtml).toContain('bgm.tv/subject/400602');
    expect(workPageHtml).not.toContain(unverifiedUrl);
    expect(workPageHtml).not.toContain('private-custom-site.example');

    // 4. Visitor /@lin?tab=library&work=frieren suppresses unverified link (both stage & data-pn-sources) while keeping reviews visible
    const visitorSpaceHtml = await (
      await app.request('/@lin?tab=library&work=frieren', {
        headers: { cookie: 'tp_session_user=guest' },
      })
    ).text();
    expect(visitorSpaceHtml).toContain('bgm.tv/subject/400602');
    expect(visitorSpaceHtml).not.toContain(unverifiedUrl);
    expect(visitorSpaceHtml).not.toContain('private-custom-site.example');

    // 5. Public /@lin/touched.json suppresses unverified source links while keeping reviews & verified sources
    const touchedJsonRes = await app.request('/@lin/touched.json');
    expect(touchedJsonRes.status).toBe(200);
    const touchedJsonText = await touchedJsonRes.text();
    expect(touchedJsonText).toContain('bgm.tv/subject/400602');
    expect(touchedJsonText).not.toContain('private-custom-site.example');

    // 6. /studio <touched-work-card> snippet suppresses unverified external links
    const studioHtml = await (await app.request('/studio?workId=frieren')).text();
    expect(studioHtml).toContain('bgm.tv/subject/400602');
    expect(studioHtml).not.toContain('private-custom-site.example');
  });
});
