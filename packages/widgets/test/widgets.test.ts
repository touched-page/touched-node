// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { generateWorkCardHtml, getStatusLabel, normalizeStatus, parseWorkCardSnippets, parseWorkCardSourcesAttr, registerTouchedWidgets, renderWorkCardMarkup, resolveSourcePlatformLabel, type SystemList, type TouchedWorkCardElement, type WorkCardProps, type WorkCardSource } from '../src/index.js';
import { WIDGET_SCRIPT_TAG } from '../src/snippet.js';
import { CARD_TEXT } from '../src/work-card-i18n.js';
import { WORK_CARD_STYLES } from '../src/work-card-styles.js';

describe('@touched/widgets', () => {
  it('isolates card typography and sizing from external blog styles', () => {
    const hostStyles = WORK_CARD_STYLES.match(/:host\s*\{([^}]+)\}/)?.[1] ?? '';
    const cardStyles = WORK_CARD_STYLES.match(/\.work-card\s*\{([^}]+)\}/)?.[1] ?? '';
    expect(hostStyles).toContain('all: initial;');
    for (const [property, value] of Object.entries({
      display: 'block', padding: '0', border: '0', background: 'transparent',
      'box-shadow': 'none', 'box-sizing': 'border-box', 'font-family': 'var(--tp-font-sans)',
      'font-size': '16px', 'font-style': 'normal', 'font-weight': '400',
      'line-height': '1.6', 'text-align': 'left', 'text-indent': '0',
      'letter-spacing': 'normal', 'word-spacing': 'normal', 'text-transform': 'none',
      'text-shadow': 'none', 'white-space': 'normal',
    })) {
      expect(hostStyles).toContain(`${property}: ${value} !important;`);
    }
    expect(cardStyles).toContain('text-indent: 0;');
    expect(cardStyles).toContain('text-align: left;');
    expect(cardStyles).toContain('font-size: 16px;');
    expect(WORK_CARD_STYLES).not.toMatch(/\b\d*\.?\d+rem\b/i);
    expect(cardStyles).toContain('gap: 18px;');
    expect(cardStyles).toContain('padding: 18px 20px;');
    expect(WORK_CARD_STYLES).toContain('linear-gradient(135deg, #E11D48, #BE123C)');
    expect(WORK_CARD_STYLES).toContain('linear-gradient(135deg, #D97706, #B45309)');
    expect(WORK_CARD_STYLES).toContain('linear-gradient(135deg, #059669, #047857)');
    expect(WORK_CARD_STYLES).toContain('linear-gradient(135deg, #475569, #334155)');
    expect(WORK_CARD_STYLES).toContain('linear-gradient(135deg, #9F1239, #881337)');
    expect(WORK_CARD_STYLES).toContain('content: "“";');
    expect(hostStyles).toContain('Georgia, serif;');
    expect(WORK_CARD_STYLES).toContain('width: 88px;');
  });

  beforeEach(() => { registerTouchedWidgets(); document.body.innerHTML = ''; });
  afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.remove('dark', 'light');
    document.body.removeAttribute('data-theme');
  });

  it('optionally appends an escaped loader and parses all cards independently of scripts', () => {
    const props = { workTitle: '第一部', rating: 4 };
    expect(generateWorkCardHtml(props)).not.toContain('<script');
    expect(generateWorkCardHtml(props, { includeScript: false })).not.toContain('<script');
    const snippet = generateWorkCardHtml(props, { includeScript: true });
    expect(snippet).toContain(`</touched-work-card>\n${WIDGET_SCRIPT_TAG}`);
    expect(generateWorkCardHtml(props, { includeScript: true, scriptSrc: '' })).toContain(WIDGET_SCRIPT_TAG);
    expect(generateWorkCardHtml(props, { includeScript: true, scriptSrc: 'https://example.com/widgets.js?x="<&' }))
      .toContain('src="https://example.com/widgets.js?x=&quot;&lt;&amp;"');
    const cards = parseWorkCardSnippets(`${snippet}\n${generateWorkCardHtml({ workTitle: '第二部' }, { includeScript: true })}`);
    expect(cards).toHaveLength(2);
    expect(cards[0]).toMatchObject(props);
    expect(cards[1]?.workTitle).toBe('第二部');
  });

  it('provides safe readable Light DOM before enhancement and for RSS readers', () => {
    document.body.innerHTML = generateWorkCardHtml({
      workTitle: '作品 <标题>', workUrl: 'https://example.com/?a=1&b=2',
      rating: 5, statusText: '第 11 章', note: '<script>alert(1)</script> & 感触',
    });
    const fallback = document.querySelector('.touched-work-card-fallback');
    expect(fallback?.textContent).toBe('《作品 <标题>》 · 夯 · 第 11 章 · <script>alert(1)</script> & 感触');
    expect(fallback?.querySelector('script')).toBeNull();
    expect(fallback?.querySelector('a')?.getAttribute('href')).toBe('https://example.com/?a=1&b=2');
    expect(fallback?.querySelector('a')?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(fallback?.querySelector('a')?.getAttribute('target')).toBe('_blank');
    expect(generateWorkCardHtml({ workTitle: '作品', workUrl: 'javascript:alert(1)' }))
      .toContain('<span class="touched-work-card-fallback"><span>《作品》</span></span>');
  });

  it.each([['ready', '收藏'], ['archive', '归档'], ['4', '顶级']] as [SystemList, string][])(
    'includes the system list %s in the fallback', (systemList, label) => {
      document.body.innerHTML = generateWorkCardHtml({ workTitle: '作品', systemList, rating: 5 });
      expect(document.querySelector('.touched-work-card-fallback')?.textContent).toBe(`《作品》 · ${label}`);
    },
  );

  it('parses non-empty cards using only opening-tag attributes', () => {
    const content = '<touched-work-card work-title="第一部" rating="4"><span note="not an attribute">fallback</span></touched-work-card >' +
      '<touched-work-card work-title="第二部" system-list="ready"></touched-work-card>';
    const cards = parseWorkCardSnippets(content);
    expect(cards).toHaveLength(2);
    expect(cards[0]).toMatchObject({ workTitle: '第一部', rating: 4 });
    expect(cards[0]?.note).toBeUndefined();
    expect(cards[1]).toMatchObject({ workTitle: '第二部', systemList: 'ready' });
  });

  it('synchronizes host themes, honors explicit themes and disconnects its observer', async () => {
    document.documentElement.setAttribute('data-theme', 'light');
    const card = document.createElement('touched-work-card') as TouchedWorkCardElement;
    document.body.append(card);
    expect(card.getAttribute('data-resolved-theme')).toBe('light');
    document.documentElement.setAttribute('data-theme', 'dark');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(card.getAttribute('data-resolved-theme')).toBe('dark');
    card.theme = 'light';
    expect(card.hasAttribute('data-resolved-theme')).toBe(false);
    card.theme = 'auto';
    expect(card.getAttribute('data-resolved-theme')).toBe('dark');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.add('light');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(card.getAttribute('data-resolved-theme')).toBe('light');
    document.documentElement.classList.remove('light');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(card.hasAttribute('data-resolved-theme')).toBe(false);
    document.body.setAttribute('data-theme', 'dark');
    card.remove();
    document.body.append(card);
    expect(card.getAttribute('data-resolved-theme')).toBe('dark');
    card.remove();
    document.documentElement.setAttribute('data-theme', 'light');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(card.getAttribute('data-resolved-theme')).toBe('dark');
    document.body.append(card);
    expect(card.getAttribute('data-resolved-theme')).toBe('light');
    card.theme = 'dark';
    expect(card.hasAttribute('data-resolved-theme')).toBe(false);
  });

  it('registers only the inline work card, idempotently', () => {
    registerTouchedWidgets();
    expect(customElements.get('touched-work-card')).toBeDefined();
    expect(customElements.get('touched-shelf')).toBeUndefined();
  });

  it('prefers free-form progress, then legacy partContext, over legacy verbs', () => {
    document.body.innerHTML = generateWorkCardHtml({ workTitle: '极乐迪斯科', category: 'game', status: 'done', statusText: '二周目通关', partContext: '第三章', systemList: '5' });
    const card = document.querySelector('touched-work-card') as TouchedWorkCardElement;
    expect(card.shadowRoot?.querySelector('.status-badge')?.textContent).toBe('二周目通关');
    expect(card.shadowRoot?.textContent).toContain('夯');
    expect(card.shadowRoot?.textContent).not.toContain('★');
    expect(card.shadowRoot?.textContent).not.toContain('玩过');
    card.removeAttribute('status-text');
    expect(card.shadowRoot?.querySelector('.status-badge')?.textContent).toBe('第三章');
    card.removeAttribute('part-context');
    expect(card.shadowRoot?.querySelector('.status-badge')).toBeNull();
    card.statusText = '先搁置';
    card.systemList = '4';
    expect(card.shadowRoot?.textContent).toContain('先搁置');
    expect(card.shadowRoot?.textContent).toContain('顶级');
  });

  it.each(['wish', 'doing', 'done', 'on_hold', 'dropped'])('never renders a badge for legacy status %s alone', (status) => {
    document.body.innerHTML = generateWorkCardHtml({ workTitle: '作品', status });
    const card = document.querySelector('touched-work-card') as TouchedWorkCardElement;
    expect(card.shadowRoot?.querySelector('.status-badge')).toBeNull();
  });

  it('preserves arbitrary status text, case and escaping across snippets and rendering', () => {
    const status = 'Chapter Eleven <重读> & Pause';
    expect(normalizeStatus(`  ${status}  `)).toBe(status);
    expect(normalizeStatus('  ')).toBeUndefined();
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en']) {
      expect(getStatusLabel('book', status, locale)).toBe(status);
    }
    expect(getStatusLabel('book', 'done')).toBe('读过');
    const snippet = generateWorkCardHtml({ workTitle: '作品', status: `  ${status}  ` });
    expect(parseWorkCardSnippets(snippet)[0]?.status).toBe(status);
    document.body.innerHTML = snippet;
    const card = document.querySelector('touched-work-card') as TouchedWorkCardElement;
    expect(card.shadowRoot?.querySelector('.status-badge')?.textContent).toBe(status);
    expect(card.shadowRoot?.querySelector('.status-badge > *')).toBeNull();
  });

  it.each([['ready', '收藏'], ['5', '夯'], ['4', '顶级'], ['3', '人上人'], ['2', 'NPC'], ['1', '拉完了'], ['archive', '归档']] as [SystemList, string][])('renders system list %s with its semantic label', (systemList, label) => {
    const html = renderWorkCardMarkup({ workTitle: '作品', systemList, rating: 5 });
    expect(html).toContain(label);
    expect(html).not.toContain('★');
  });

  it('renders zh-CN/zh-TW 夯到拉 and en/ja/ko S-D default 5-tier labels across locales', () => {
    const cases: Array<[string, Record<number, string>]> = [
      ['zh-CN', { 5: '夯', 4: '顶级', 3: '人上人', 2: 'NPC', 1: '拉完了' }],
      ['zh-TW', { 5: '夯', 4: '頂級', 3: '人上人', 2: 'NPC', 1: '拉完了' }],
      ['en', { 5: 'S', 4: 'A', 3: 'B', 2: 'C', 1: 'D' }],
      ['ja', { 5: 'S', 4: 'A', 3: 'B', 2: 'C', 1: 'D' }],
      ['ko', { 5: 'S', 4: 'A', 3: 'B', 2: 'C', 1: 'D' }],
    ];
    for (const [locale, expected] of cases) {
      for (const tier of [5, 4, 3, 2, 1] as const) {
        const html = renderWorkCardMarkup({ workTitle: 'Work', rating: tier, locale });
        expect(html).toContain(`<span class="rating-score" data-tier="${tier}">${expected[tier]}</span>`);
      }
    }
  });

  it('renders 收藏 when unrated and keeps semantic legacy ratings', () => {
    expect(renderWorkCardMarkup({ workTitle: '作品' })).toContain('收藏');
    expect(renderWorkCardMarkup({ workTitle: '作品', rating: 4 })).toContain('顶级');
  });

  it('escapes attributes and round-trips statusText, systemList, notes and legacy fields', () => {
    const props: WorkCardProps = {
      workTitle: '《红楼梦》 & "石头记" <脂砚斋重评>', workUrl: 'https://example.com/?a=1&b=2',
      category: 'book', subtype: 'novel', rating: 5, systemList: '5', status: 'doing',
      statusText: '第 "八十" 回 <重读>', partContext: '前八十回', note: '满纸荒唐言 & <辛酸泪>',
    };
    const snippet = generateWorkCardHtml(props);
    expect(snippet).toContain('status-text="第 &quot;八十&quot; 回 &lt;重读&gt;"');
    const [parsed] = parseWorkCardSnippets(snippet);
    expect(parsed).toMatchObject(props);
    document.body.innerHTML = snippet;
    const card = document.querySelector('touched-work-card') as TouchedWorkCardElement;
    expect(card.workTitle).toBe(props.workTitle);
    expect(card.statusText).toBe(props.statusText);
    expect(card.systemList).toBe('5');
    expect(card.shadowRoot?.textContent).toContain(props.note);
    expect(card.shadowRoot?.querySelector('script')).toBeNull();
  });

  it('maps legacy part-context to statusText in generated and parsed snippets', () => {
    expect(generateWorkCardHtml({ workTitle: '作品', partContext: '看到第 11 集' })).toContain('status-text="看到第 11 集"');
    expect(parseWorkCardSnippets('<touched-work-card work-title="作品" part-context="看到第 11 集"></touched-work-card>')[0]?.statusText).toBe('看到第 11 集');
  });

  it('keeps cover privacy attributes and rejects unsafe URLs', () => {
    expect(renderWorkCardMarkup({ workTitle: '作品', coverUrl: 'https://example.com/cover.jpg' })).toContain('referrerpolicy="no-referrer"');
    expect(renderWorkCardMarkup({ workTitle: '作品', workUrl: 'javascript:alert(1)' })).not.toContain('javascript:');
  });

  it('uses unified review terminology across all 5 locales in CARD_TEXT.discuss', () => {
    expect(CARD_TEXT['zh-CN'].discuss).toContain('评价');
    expect(CARD_TEXT['zh-TW'].discuss).toContain('評價');
    expect(CARD_TEXT.ja.discuss).toContain('レビュー');
    expect(CARD_TEXT.ko.discuss).toContain('평가');
    expect(CARD_TEXT.en.discuss).toContain('reviews');
    for (const entry of Object.values(CARD_TEXT)) {
      expect(entry.discuss).not.toContain('感想');
      expect(entry.discuss).not.toContain('impressions');
    }
  });

  it('resolves localized platform labels across known namespaces, hosts, and fallbacks', () => {
    expect(resolveSourcePlatformLabel({ namespace: 'erogamescape', url: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119' }, 'zh-CN')).toBe('批评空间');
    expect(resolveSourcePlatformLabel({ namespace: 'erogamescape' }, 'zh-TW')).toBe('批評空間');
    expect(resolveSourcePlatformLabel({ url: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119' }, 'en')).toBe('ErogameScape');
    expect(resolveSourcePlatformLabel({ url: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119' }, 'ja')).toBe('ErogameScape');
    expect(resolveSourcePlatformLabel({ url: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119' }, 'ko')).toBe('ErogameScape');
    expect(resolveSourcePlatformLabel({ url: 'https://bgm.tv/subject/400602' }, 'zh-CN')).toBe('Bangumi');
    expect(resolveSourcePlatformLabel({ url: 'https://chii.in/subject/400602' }, 'en')).toBe('Bangumi');
    expect(resolveSourcePlatformLabel({ url: 'https://vndb.org/v2002' }, 'zh-CN')).toBe('VNDB');
    expect(resolveSourcePlatformLabel({ url: 'https://book.douban.com/subject/30156979/' }, 'zh-CN')).toBe('豆瓣');
    expect(resolveSourcePlatformLabel({ url: 'https://book.douban.com/subject/30156979/' }, 'en')).toBe('Douban');
    expect(resolveSourcePlatformLabel({ url: 'https://www.dlsite.com/maniax/work/=/product_id/RJ123456.html' }, 'ja')).toBe('DLsite');
    expect(resolveSourcePlatformLabel({ url: 'https://anilist.co/anime/154587' }, 'en')).toBe('AniList');
    expect(resolveSourcePlatformLabel({ url: 'https://www.themoviedb.org/movie/278' }, 'en')).toBe('TMDB');
    expect(resolveSourcePlatformLabel({ url: 'https://book.qidian.com/info/1010868264/' }, 'zh-CN')).toBe('起点中文网');
    expect(resolveSourcePlatformLabel({ url: 'https://book.qidian.com/info/1010868264/' }, 'zh-TW')).toBe('起點中文網');
    expect(resolveSourcePlatformLabel({ url: 'https://book.qidian.com/info/1010868264/' }, 'en')).toBe('Qidian');
    expect(resolveSourcePlatformLabel({ url: 'https://www.bilibili.com/bangumi/media/md28229899' }, 'zh-CN')).toBe('哔哩哔哩');
    expect(resolveSourcePlatformLabel({ url: 'https://www.bilibili.com/bangumi/media/md28229899' }, 'zh-TW')).toBe('嗶哩嗶哩');
    expect(resolveSourcePlatformLabel({ url: 'https://www.bilibili.com/bangumi/media/md28229899' }, 'en')).toBe('Bilibili');
    expect(resolveSourcePlatformLabel({ url: 'https://weread.qq.com/web/bookDetail/abc123' }, 'zh-CN')).toBe('微信读书');
    expect(resolveSourcePlatformLabel({ url: 'https://weread.qq.com/web/bookDetail/abc123' }, 'zh-TW')).toBe('微信讀書');
    expect(resolveSourcePlatformLabel({ url: 'https://weread.qq.com/web/bookDetail/abc123' }, 'en')).toBe('WeRead');
    expect(resolveSourcePlatformLabel({ url: 'https://rateyourmusic.com/release/album/radiohead/ok-computer/' }, 'zh-CN')).toBe('RateYourMusic');
    expect(resolveSourcePlatformLabel({ url: 'https://musicbrainz.org/release-group/b1392450-e666-3926-a536-22c65f834433' }, 'en')).toBe('MusicBrainz');
    expect(resolveSourcePlatformLabel({ url: 'https://open.spotify.com/album/123' }, 'en')).toBe('Spotify');
    expect(resolveSourcePlatformLabel({ url: 'https://www.indie.example/item/1', label: 'Indie DB' }, 'en')).toBe('Indie DB');
    expect(resolveSourcePlatformLabel({ url: 'https://m.indie.example/item/1' }, 'en')).toBe('indie.example');
  });

  it('round-trips multi-source work-sources across snippets, markup, and <touched-work-card> with +N overflow', () => {
    const sources: WorkCardSource[] = [
      { namespace: 'erogamescape', url: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119' },
      { namespace: 'vndb', url: 'https://vndb.org/v2002/' },
      { namespace: 'vndb', url: 'https://vndb.org/v2002' },
      { namespace: 'bangumi', url: 'https://bgm.tv/subject/1428' },
      { namespace: 'steam', url: 'https://store.steampowered.com/app/632470/' },
      { url: 'https://www.dlsite.com/home/work/=/product_id/RJ0001.html' },
      { url: 'javascript:alert(1)', label: 'XSS' },
    ];
    const snippet = generateWorkCardHtml({ workTitle: 'WHITE ALBUM2', sources, locale: 'zh-CN' });
    expect(snippet).toContain('work-sources=');
    expect(snippet).not.toContain('javascript:');
    expect(snippet).toContain('href="https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119"');
    const [parsed] = parseWorkCardSnippets(snippet);
    expect(parsed?.sources).toHaveLength(5);
    expect(parsed?.sources?.[0]).toEqual(sources[0]);

    document.body.innerHTML = snippet;
    const card = document.querySelector('touched-work-card') as TouchedWorkCardElement;
    expect(card.sources).toHaveLength(5);
    const links = [...card.shadowRoot!.querySelectorAll<HTMLAnchorElement>('.source-list .source-link')];
    expect(links.map((a) => a.textContent)).toEqual(['批评空间', 'VNDB', 'Bangumi', 'Steam']);
    const more = card.shadowRoot?.querySelector<HTMLElement>('.source-more');
    expect(more?.textContent).toBe('+1');
    expect(more?.getAttribute('title')).toBe('DLsite');
    expect(card.shadowRoot?.querySelector('.source-prefix')?.textContent).toBe('来源');

    card.sources = [{ namespace: 'douban', url: 'https://movie.douban.com/subject/1292052/' }];
    card.setAttribute('locale', 'en');
    expect(card.shadowRoot?.querySelector('.source-prefix')?.textContent).toBe('Source');
    expect(card.shadowRoot?.querySelector('.source-link')?.textContent).toBe('Douban');
    expect(card.shadowRoot?.querySelector('.source-more')).toBeNull();

    // Backwards compatibility with single work-url & safe empty handling
    const legacyHtml = renderWorkCardMarkup({ workTitle: '旧卡', workUrl: 'https://bgm.tv/subject/400602', locale: 'zh-CN' });
    expect(legacyHtml).toContain('data-work-sources');
    expect(legacyHtml).toContain('>Bangumi</a>');
    expect(renderWorkCardMarkup({ workTitle: '无链接', locale: 'zh-CN' })).toContain('touched.page 作品卡片');
    expect(parseWorkCardSourcesAttr('not-json')).toEqual([]);
  });
});
