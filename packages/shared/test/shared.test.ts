import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  ADULT_SOURCE_HOSTS,
  ADULT_SOURCE_NAMESPACES,
  BADGE_HEX_REGEX,
  BADGE_ICON_KEYS,
  BADGE_LABEL_REGEX,
  BIO_MAX_LEN,
  buildCatalogAuthSigningInput,
  canonicalizeCatalogAltTitles,
  canonicalizeCatalogCandidatePayload,
  CATALOG_AUTH_CLOCK_SKEW_SECONDS,
  CATALOG_AUTH_DEFAULT_TTL_SECONDS,
  CATALOG_AUTH_HMAC_DOMAIN,
  CATALOG_AUTH_MAX_TTL_SECONDS,
  CATALOG_AUTH_TOKEN_PREFIX,
  CATALOG_SIG_TTL_MS,
  CATALOG_SIG_TTL_SECONDS,
  codePointLength,
  decodeBase64UrlStrict,
  DEFAULT_UNVERIFIED_BADGE,
  DISPLAY_NAME_MAX_LEN,
  DISPLAY_NAME_MAX_WEIGHT,
  HANDLE_MAX_LEN,
  HANDLE_MIN_LEN,
  HANDLE_RE,
  encodeBase64Url,
  filterPublicSourceRefs,
  getFirstReviewLine,
  getVerifiedSourceDisplayName,
  hasVerifiedWorkSource,
  isAdultSourceHost,
  isAdultSourceNamespace,
  isAdultSourceUrl,
  isInternalManualSourceRef,
  isTouchedPublicNodeV1,
  isValidRuleBadge,
  isVerifiedSourceHost,
  isVerifiedSourceRef,
  isVerifiedSourceUrl,
  isVerifiedWorkSourceRef,
  matchesHostPattern,
  normalizeKnownHdCoverUrl,
  parseCatalogAuthPayload,
  parseCatalogAuthTokenParts,
  parseCatalogSignatureParts,
  parseValidatedTierLabelsInput,
  passesPublicCatalogSourceGate,
  resolveSourceBadge,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
  STATUS_TEXT_MAX_LEN,
  TAG_MAX_LEN,
  TAGS_MAX_COUNT,
  TIER_LABEL_MAX_WEIGHT,
  TOPIC_DESC_MAX_LEN,
  TOPIC_NOTE_MAX_LEN,
  TOPIC_TITLE_MAX_LEN,
  TOPICS_MAX_COUNT,
  TOUCHED_BACKUP_V1,
  TOUCHED_BACKUP_VERSION,
  TOUCHED_FOLLOWING_V1,
  TOUCHED_FOLLOWING_VERSION,
  TOUCHED_PROTOCOL_V1,
  TOUCHED_PROTOCOL_VERSION,
  TOUCHED_RATINGS,
  TOUCHED_SYSTEM_LISTS,
  TOUCHED_WORK_CATEGORIES,
  truncateByWeight,
  truncateCodePoints,
  truncateToVisualWeight,
  upgradeNaverSeriesCoverUrl,
  upgradeWeReadCoverUrl,
  URL_MAX_LEN,
  validateCatalogAuthClaims,
  validateRuleBadge,
  validateTierLabelsRecord,
  VERIFIED_SOURCE_ALL_NAMESPACES,
  VERIFIED_SOURCE_HOSTS,
  VERIFIED_SOURCE_NAMESPACES,
  VERIFIED_SOURCE_REGISTRY,
  weightedTextLength,
} from '../src/index.ts';

describe('@touched/shared — Pipeline 1: limits', () => {
  it('exports unified limit constants and accurate visual-width weighting across ASCII, CJK, Kana, Hangul & Emoji', () => {
    expect(REVIEW_NOTE_MAX_WEIGHT).toBe(2000);
    expect(REVIEW_QUOTE_MAX_WEIGHT).toBe(198);
    expect(TIER_LABEL_MAX_WEIGHT).toBe(24);
    expect(STATUS_TEXT_MAX_LEN).toBe(120);
    expect(TAGS_MAX_COUNT).toBe(50);
    expect(TAG_MAX_LEN).toBe(40);
    expect(TOPICS_MAX_COUNT).toBe(50);
    expect(TOPIC_TITLE_MAX_LEN).toBe(60);
    expect(TOPIC_DESC_MAX_LEN).toBe(300);
    expect(TOPIC_NOTE_MAX_LEN).toBe(200);
    expect(HANDLE_MIN_LEN).toBe(2);
    expect(HANDLE_MAX_LEN).toBe(16);
    expect(HANDLE_RE.test('ab')).toBe(true);
    expect(HANDLE_RE.test('a'.repeat(16))).toBe(true);
    expect(HANDLE_RE.test('a'.repeat(17))).toBe(false);
    expect(HANDLE_RE.test('-abc')).toBe(false);
    expect(DISPLAY_NAME_MAX_WEIGHT).toBe(16);
    expect(DISPLAY_NAME_MAX_LEN).toBe(16);
    expect(BIO_MAX_LEN).toBe(240);
    expect(URL_MAX_LEN).toBe(2048);

    expect(weightedTextLength('hello')).toBe(5);
    expect(weightedTextLength('你好世界')).toBe(8);
    expect(weightedTextLength('ｶﾀｶﾅ')).toBe(4);
    expect(weightedTextLength('한글a')).toBe(5);
    expect(weightedTextLength('  line1\r\nline2  ')).toBe(11);
    expect(codePointLength('😀a')).toBe(2);
    expect(truncateCodePoints('你好世界', 2)).toBe('你好');
    expect(getFirstReviewLine('\n\n  首行短评 \n第二行')).toBe('首行短评');
    expect(truncateByWeight('你好世界ab', 5)).toBe('你好');
    expect(truncateToVisualWeight('你好世界', 10)).toEqual({ text: '你好世界', truncated: false });
    expect(truncateToVisualWeight('你好世界', 5)).toEqual({ text: '你好', truncated: true });
  });

  it('validates and parses custom tier labels strictly for keys 1..5', () => {
    expect(validateTierLabelsRecord({ '5': '夯', '1': '拉完了' })).toEqual({
      ok: true,
      value: { '5': '夯', '1': '拉完了' },
    });
    expect(validateTierLabelsRecord({ '6': 'invalid' }).ok).toBe(false);
    expect(validateTierLabelsRecord({ '5': '超长自定义标签超出视觉宽度上限啦' }).ok).toBe(false);
    expect(
      parseValidatedTierLabelsInput({ '5': '夯' }, { tierLabel_5: '顶级神作', tierLabel_4: '' }),
    ).toEqual({
      ok: true,
      hasInput: true,
      next: { '5': '顶级神作' },
    });
  });
});

describe('@touched/shared — Pipeline 2: verified sources & declarative badge schema', () => {
  it('exposes all 84 authoritative sources and >= 216 verified host patterns', () => {
    expect(VERIFIED_SOURCE_REGISTRY.length).toBeGreaterThanOrEqual(84);
    expect(VERIFIED_SOURCE_NAMESPACES.length).toBeGreaterThanOrEqual(84);
    expect(VERIFIED_SOURCE_ALL_NAMESPACES.length).toBeGreaterThan(VERIFIED_SOURCE_NAMESPACES.length);
    expect(VERIFIED_SOURCE_HOSTS.length).toBeGreaterThanOrEqual(216);

    expect(matchesHostPattern('zh.wikipedia.org', '*.wikipedia.org')).toBe(true);
    expect(matchesHostPattern('wikipedia.org', '*.wikipedia.org')).toBe(false);
    expect(matchesHostPattern('Store.Steampowered.com.', 'store.steampowered.com')).toBe(true);

    expect(isVerifiedSourceHost('store.steampowered.com')).toBe(true);
    expect(isVerifiedSourceHost('artist.bandcamp.com')).toBe(true);
    expect(isVerifiedSourceHost('evil-steampowered.com')).toBe(false);

    expect(isVerifiedSourceUrl('https://bgm.tv/subject/400602')).toBe(true);
    expect(isVerifiedSourceUrl('https://novel18.syosetsu.com/n8888cd/')).toBe(true);
    expect(isVerifiedSourceUrl('https://user:pass@bgm.tv/subject/400602')).toBe(false);
    expect(isVerifiedSourceUrl('javascript:alert(1)')).toBe(false);

    expect(isInternalManualSourceRef({ namespace: 'web', canonicalUrl: 'https://touched.page/works/abc12345' })).toBe(true);
    expect(isVerifiedWorkSourceRef({ namespace: 'bgm', externalId: '400602', canonicalUrl: 'https://bgm.tv/subject/400602' })).toBe(true);
    expect(isVerifiedWorkSourceRef({ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://bgm.tv/subject/400602' })).toBe(false);
    expect(hasVerifiedWorkSource([{ namespace: 'web', externalId: 'x' }])).toBe(false);
    expect(passesPublicCatalogSourceGate([{ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/' }])).toBe(true);
    expect(filterPublicSourceRefs([
      { namespace: 'steam', canonicalUrl: 'https://store.steampowered.com/app/632470/' },
      { namespace: 'notes', canonicalUrl: 'https://notes.example/1' },
    ])).toHaveLength(1);
    expect(getVerifiedSourceDisplayName('bgm')).toBe('Bangumi');
  });

  it('validates declarative badges strictly and rejects SVG, HTML, URLs, and unknown keys', () => {
    expect(BADGE_ICON_KEYS).toContain('steam');
    expect(BADGE_LABEL_REGEX.test('2DF')).toBe(true);
    expect(BADGE_HEX_REGEX.test('#132E53')).toBe(true);

    expect(validateRuleBadge({ label: 'LB', bg: '#14181C', fg: '#00E054', icon: 'film' })).toEqual({
      ok: true,
      badge: { label: 'LB', bg: '#14181C', fg: '#00E054', icon: 'film' },
    });
    expect(isValidRuleBadge({ label: 'TOO4', bg: '#14181C', fg: '#FFFFFF' })).toBe(false);
    expect(isValidRuleBadge({ label: 'OK', bg: '#14181C', fg: '#FFFFFF', icon: 'https://evil.example/a.svg' })).toBe(false);
    expect(isValidRuleBadge({ label: 'OK', bg: '#14181C', fg: '#FFFFFF', svg: '<svg/>' })).toBe(false);
    expect(resolveSourceBadge({ namespace: 'notes.example', canonicalUrl: 'https://notes.example/x' }).badge).toEqual(DEFAULT_UNVERIFIED_BADGE);
  });
});

describe('@touched/shared — Pipeline 3: media policy (adult NSFW & lossless HD covers)', () => {
  it('detects adult namespaces, hosts, and URLs without false positives on lookalikes', () => {
    expect([...ADULT_SOURCE_NAMESPACES]).toEqual(['erogamescape', 'fanza', 'getchu', 'dlsite', 'novel18']);
    expect(ADULT_SOURCE_HOSTS).toContain('novel18.syosetsu.com');

    expect(isAdultSourceNamespace('ErogameScape')).toBe(true);
    expect(isAdultSourceNamespace('dlsite')).toBe(true);
    expect(isAdultSourceNamespace('steam')).toBe(false);

    expect(isAdultSourceHost('www.dlsite.com')).toBe(true);
    expect(isAdultSourceHost('novel18.syosetsu.com')).toBe(true);
    expect(isAdultSourceHost('dlsite.com.evil.example')).toBe(false);
    expect(isAdultSourceUrl('https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=1')).toBe(true);
    expect(isAdultSourceUrl('https://ncode.syosetsu.com/n1234ab/')).toBe(false);
  });

  it('upgrades Novelpia, Qidian, WeRead, and Naver Series covers strictly on verified hosts', () => {
    expect(
      normalizeKnownHdCoverUrl('https://images.novelpia.com/imagebox/cover/347085_ori.wimg'),
    ).toBe('https://images.novelpia.com/imagebox/cover/347085_ori.file');
    expect(
      normalizeKnownHdCoverUrl('https://images.novelpia.com/thumb/333.wimg'),
    ).toBe('https://images.novelpia.com/thumb/333.wimg');
    expect(
      normalizeKnownHdCoverUrl('https://evil.example/imagebox/cover/347085_ori.wimg'),
    ).toBe('https://evil.example/imagebox/cover/347085_ori.wimg');
    expect(
      normalizeKnownHdCoverUrl('https://bookcover.yuewen.com/qdbimg/349573/1010868264/180/'),
    ).toBe('https://bookcover.yuewen.com/qdbimg/349573/1010868264/600');

    expect(
      upgradeWeReadCoverUrl('https://cdn.weread.qq.com/wre/s_12345.jpg?x=1'),
    ).toBe('https://cdn.weread.qq.com/wre/t6_12345.jpg?x=1');
    expect(
      upgradeWeReadCoverUrl('https://evil.example/wre/s_12345.jpg'),
    ).toBe('https://evil.example/wre/s_12345.jpg');

    expect(
      upgradeNaverSeriesCoverUrl('https://comic-phinf.pstatic.net/2020/a.jpg?type=m79'),
    ).toBe('https://comic-phinf.pstatic.net/2020/a.jpg?type=m260');
    expect(
      upgradeNaverSeriesCoverUrl('https://evil.example/2020/a.jpg?type=m79'),
    ).toBe('https://evil.example/2020/a.jpg?type=m79');
  });
});

describe('@touched/shared — Pipeline 4: catalog wire protocol & cross-runtime HMAC parity', () => {
  it('produces byte-identical canonical inputs and WebCrypto <-> node:crypto HMAC-SHA256 vectors for tpc1.* and catalogSig', async () => {
    expect(CATALOG_AUTH_TOKEN_PREFIX).toBe('tpc1');
    expect(CATALOG_AUTH_HMAC_DOMAIN).toBe('touched-catalog-auth-v1|');
    expect(CATALOG_AUTH_DEFAULT_TTL_SECONDS).toBe(900);
    expect(CATALOG_AUTH_MAX_TTL_SECONDS).toBe(3600);
    expect(CATALOG_AUTH_CLOCK_SKEW_SECONDS).toBe(60);
    expect(CATALOG_SIG_TTL_SECONDS).toBe(600);
    expect(CATALOG_SIG_TTL_MS).toBe(600_000);

    const secret = 'shared-cross-runtime-vector-secret';
    const encoder = new TextEncoder();
    const webKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify'],
    );

    // Vector 1: tpc1.* auth token signed with node:crypto and verified via WebCrypto + shared parser/claims validator
    const nowSec = 1_800_000_000;
    const payloadObj = { v: 1, sub: 'user:42', iat: nowSec, exp: nowSec + 900 };
    const payloadB64Url = encodeBase64Url(encoder.encode(JSON.stringify(payloadObj)));
    expect(payloadB64Url).toBe(Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url'));

    const signingInput = buildCatalogAuthSigningInput(payloadB64Url);
    expect(signingInput).toBe(`touched-catalog-auth-v1|${payloadB64Url}`);

    const nodeMac = createHmac('sha256', secret).update(signingInput).digest('base64url');
    const webMac = encodeBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', webKey, encoder.encode(signingInput))));
    expect(webMac).toBe(nodeMac);

    const token = `${CATALOG_AUTH_TOKEN_PREFIX}.${payloadB64Url}.${nodeMac}`;
    const parsedParts = parseCatalogAuthTokenParts(token);
    expect(parsedParts).toEqual({ prefix: 'tpc1', payloadB64Url, sigB64Url: nodeMac });

    const sigBytes = decodeBase64UrlStrict(parsedParts!.sigB64Url);
    expect(sigBytes?.byteLength).toBe(32);
    expect(await crypto.subtle.verify('HMAC', webKey, sigBytes!, encoder.encode(signingInput))).toBe(true);

    const parsedPayload = parseCatalogAuthPayload(parsedParts!.payloadB64Url);
    expect(parsedPayload).toEqual({ ok: true, record: payloadObj });
    expect(validateCatalogAuthClaims(parsedPayload.ok ? parsedPayload.record : {}, nowSec)).toEqual({
      ok: true,
      claims: payloadObj,
    });
    expect(validateCatalogAuthClaims(payloadObj, nowSec + 900)).toEqual({
      ok: false,
      reason: 'token_expired',
    });
    expect(validateCatalogAuthClaims({ v: 1, sub: 'u', iat: nowSec + 61, exp: nowSec + 300 }, nowSec)).toEqual({
      ok: false,
      reason: 'token_not_yet_valid',
    });
    expect(validateCatalogAuthClaims({ v: 1, sub: 'u', iat: nowSec, exp: nowSec + 3601 }, nowSec)).toEqual({
      ok: false,
      reason: 'ttl_exceeded',
    });

    // Vector 2: catalogSig candidate canonicalization & WebCrypto <-> node:crypto parity
    const candidate = {
      namespace: ' Bangumi ',
      externalId: ' 400602 ',
      canonicalUrl: ' https://bgm.tv/subject/400602 ',
      title: ' 葬送的芙莉莲 ',
      altTitles: { ja: ['葬送のフリーレン'], 'zh-CN': ['葬送的芙莉莲'], empty: [] },
      mediaType: 'film',
      subtype: ' anime ',
      creator: ' 山田鐘人 ',
      releaseYear: 2023,
      isNsfw: false,
    };
    const expSec = nowSec + CATALOG_SIG_TTL_SECONDS;
    const canonical = canonicalizeCatalogCandidatePayload(candidate, expSec);
    expect(canonicalizeCatalogAltTitles(candidate.altTitles)).toEqual([
      ['ja', ['葬送のフリーレン']],
      ['zh-CN', ['葬送的芙莉莲']],
    ]);
    expect(canonical).toBe(
      JSON.stringify([
        expSec,
        'bangumi',
        '400602',
        'https://bgm.tv/subject/400602',
        '葬送的芙莉莲',
        [['ja', ['葬送のフリーレン']], ['zh-CN', ['葬送的芙莉莲']]],
        'film',
        'anime',
        '山田鐘人',
        2023,
        false,
      ]),
    );

    const nodeSigMac = createHmac('sha256', secret).update(canonical).digest('base64url');
    const webSigMac = encodeBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', webKey, encoder.encode(canonical))));
    expect(webSigMac).toBe(nodeSigMac);

    const sig = `${expSec}.${webSigMac}`;
    expect(parseCatalogSignatureParts(sig)).toEqual({ expSec, macB64Url: nodeSigMac });
    expect(parseCatalogSignatureParts('bad.sig.extra')).toBeNull();
  });
});

describe('@touched/shared — Pipeline 5: public open protocol constants & validator', () => {
  it('exports protocol constants and validates touched.page/v1 public node payloads', () => {
    expect(TOUCHED_PROTOCOL_VERSION).toBe('touched.page/v1');
    expect(TOUCHED_PROTOCOL_V1).toBe(TOUCHED_PROTOCOL_VERSION);
    expect(TOUCHED_FOLLOWING_VERSION).toBe('touched.page/following/v1');
    expect(TOUCHED_FOLLOWING_V1).toBe(TOUCHED_FOLLOWING_VERSION);
    expect(TOUCHED_BACKUP_VERSION).toBe('touched.page/backup/v1');
    expect(TOUCHED_BACKUP_V1).toBe(TOUCHED_BACKUP_VERSION);
    expect(TOUCHED_WORK_CATEGORIES).toEqual(['game', 'screen', 'book', 'audio', 'other']);
    expect(TOUCHED_SYSTEM_LISTS).toEqual(['ready', '5', '4', '3', '2', '1', 'archive']);
    expect(TOUCHED_RATINGS).toEqual([1, 2, 3, 4, 5]);

    const baseValid = {
      protocol: TOUCHED_PROTOCOL_VERSION,
      generatedAt: '2026-12-04T00:00:00.000Z',
      profile: {
        handle: 'alice',
        displayName: 'Alice',
        bio: '',
        avatarUrl: null,
        spaceUrl: 'https://touched.page/@alice',
        rssUrl: 'https://touched.page/@alice/rss.xml',
        touchedJsonUrl: 'https://touched.page/@alice/touched.json',
        tierLabels: { '5': 'S', '4': 'A', '3': 'B', '2': 'C', '1': 'D' },
      },
      reviews: [
        {
          id: 'r1',
          rating: 5,
          tierLabel: 'S',
          statusText: '',
          note: 'Loved it',
          updatedAt: '2026-12-04T00:00:00.000Z',
          work: {
            publicId: 'w1',
            title: 'Disco Elysium',
            titlesI18n: {},
            category: 'game',
            subtype: null,
            creator: 'ZA/UM',
            releaseYear: 2019,
            coverUrl: null,
            workUrl: 'https://touched.page/works/w1',
            sources: [],
          },
        },
      ],
      posts: [
        {
          id: 'p1',
          slug: 'on-disco',
          title: 'On Disco',
          summary: '',
          url: 'https://touched.page/articles/on-disco',
          publishedAt: '2026-12-04T00:00:00.000Z',
          updatedAt: '2026-12-04T00:00:00.000Z',
          workPublicIds: ['w1'],
          workSources: [],
        },
      ],
    };

    expect(isTouchedPublicNodeV1(baseValid)).toBe(true);
    expect(
      isTouchedPublicNodeV1({
        ...baseValid,
        topics: [
          {
            id: 't1',
            title: 'Favorites',
            description: '',
            topicUrl: 'https://touched.page/t/t1',
            itemCount: 1,
            updatedAt: '2026-12-04T00:00:00.000Z',
          },
        ],
      }),
    ).toBe(true);

    // Invalid payloads rejected
    expect(isTouchedPublicNodeV1(null)).toBe(false);
    expect(isTouchedPublicNodeV1('str')).toBe(false);
    expect(isTouchedPublicNodeV1([])).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, protocol: 'touched.page/v2' })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, profile: null })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, profile: { ...baseValid.profile, handle: '   ' } })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, profile: { ...baseValid.profile, displayName: 123 } })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, reviews: 'not-array' })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, reviews: [{ work: { title: '' } }] })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, reviews: [{ work: null }] })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, posts: [{ title: 42 }] })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, topics: 'bad' })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, topics: [{ id: 1, title: 'x' }] })).toBe(false);
    expect(isTouchedPublicNodeV1({ ...baseValid, topics: [{ id: 't1', title: null }] })).toBe(false);
  });
});
