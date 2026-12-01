import { lookup } from 'node:dns/promises';
import { isIP, setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { parseWorkCards } from './site-rules/index.js';
import { DEMO_WORKS, type DemoWork } from './data.js';
try { setDefaultAutoSelectFamilyAttemptTimeout(5000); } catch (err) { console.warn('[touched.page] net timeout:', err); }
export function resolveArticleLinkedWorks(
  works: Record<string, DemoWork>,
  markdown: string,
  workId = '',
  extraWorkIds: string[] = [],
): DemoWork[] {
  const normalizeUrl = (url: string) => url.split(/[?#]/)[0].replace(/\/+$/, '');
  const allWorks = Object.values(works);
  const embeddedWorks: DemoWork[] = [];
  for (const card of parseWorkCards(markdown)) {
    const url = normalizeUrl(card['work-url'] || '');
    const title = card['work-title'];
    const work = works[card['work-id'] || '']
      || (url ? allWorks.find(w => w.sourceRefs.some(s => normalizeUrl(s.canonicalUrl) === url)) : undefined)
      || (title ? allWorks.find(w => w.primaryTitle === title || Object.values(w.titlesI18n).flat().includes(title)) : undefined);
    if (work && !embeddedWorks.includes(work)) embeddedWorks.push(work);
  }
  const explicitWorks = [workId, ...extraWorkIds]
    .map(id => (id && works[id] ? works[id] : undefined))
    .filter((w): w is DemoWork => Boolean(w));
  return [...new Set([...explicitWorks, ...embeddedWorks])];
}
const escape = (text: string) => text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const SYNTHETIC_HTML_BY_HOST = [
  { test: /^https?:\/\/store\.steampowered\.com\/app\/632470(?:\/|$)/i, html: '<div class="apphub_AppName">极乐迪斯科 (Disco Elysium)</div><img class="game_header_image_full" src="https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900.jpg"><div class="release_date"><span class="date">2019</span></div><div id="developers_list">ZA/UM</div>' },
  { test: /^https?:\/\/(?:book\.|www\.)?douban\.com\/subject\/1046265(?:\/|$)/i, html: `<h1><span property="v:itemreviewed">看不见的城市 (Le città invisibili)</span></h1><div id="mainpic"><img src="${DEMO_WORKS['invisible-cities'].coverUrl}"></div><span class="year">(2006)</span><div id="info"><span class="attrs">伊塔洛·卡尔维诺</span></div>` },
  { test: /^https?:\/\/(?:bgm|bangumi)\.tv\/subject\/400602(?:[/?#]|$)/i, html: '<div id="headerSubject"><h1><a>葬送的芙莉莲 (葬送のフリーレン)</a></h1></div><div id="bangumiInfo"><img src="https://lain.bgm.tv/pic/cover/l/13/c5/400602_ZI8Y9.jpg"></div>' },
  { test: /^https?:\/\/vndb\.org\/v26931(?:[/?#]|$)/i, html: '<h1>Disco Elysium</h1><div class="vnimg"><img src="https://t.vndb.org/cv/31/46931.jpg"></div>' },
];
export function synthesizeHtmlForUrl(url: string): string {
  const demo = SYNTHETIC_HTML_BY_HOST.find(entry => entry.test.test(url));
  return `<!DOCTYPE html><html><head><title>${demo ? '' : escape(url)}</title></head><body>${demo?.html ?? `<h1>${escape(url)}</h1>`}</body></html>`;
}
function privateAddress(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local')) return true;
  if (isIP(h) === 6) return h === '::' || h === '::1' || /^(?:fc|fd|fe[89ab]|::ffff:)/i.test(h);
  return /^(?:0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(h) || (isIP(h) === 4 && Number(h.split('.')[0]) >= 224);
}
export async function fetchPublic(url: string): Promise<Response> {
  const signal = AbortSignal.timeout(10000);
  for (let redirects = 0; redirects < 5; redirects++) {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || privateAddress(parsed.hostname)) throw new Error('地址不可访问');
    const addresses = await lookup(parsed.hostname.replace(/^\[|\]$/g, ''), { all: true });
    if (!addresses.length || addresses.some(a => privateAddress(a.address))) throw new Error('地址不可访问');
    const response = await fetch(parsed, { redirect: 'manual', signal, headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8,ja;q=0.7',
      Referer: /\.doubanio\.com$/i.test(parsed.hostname) ? 'https://www.douban.com/'
        : /\.(?:hdslb\.com|bilibili\.com)$/i.test(parsed.hostname) ? 'https://www.bilibili.com/'
        : /\.pximg\.net$/i.test(parsed.hostname) ? 'https://www.pixiv.net/' : parsed.origin + '/',
    } });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (!location) throw new Error('无效跳转');
    url = new URL(location, parsed).href;
  }
  throw new Error('跳转过多');
}
export async function fetchWorkHtml(url: string, allowLiveFetch = true): Promise<{ html: string; liveFetched: boolean }> {
  if (allowLiveFetch && process.env.VITEST !== 'true') {
    try {
      const response = await fetchPublic(url);
      if (response.ok && /html/i.test(response.headers.get('content-type') ?? 'text/html')) return { html: await response.text(), liveFetched: true };
    } catch (error) { /* Offline and blocked sources remain usable through manual metadata. */ console.warn('[touched.page] Fallback:', error); }
  }
  return { html: synthesizeHtmlForUrl(url), liveFetched: false };
}
/** Undo repeated JSON-string encoding from the former TEXT/JSONB column codec. */
export function unquoteCorruptedText(val: string): string {
  let value = val;
  while (/^".*"$/s.test(value)) {
    try {
      const decoded: unknown = JSON.parse(value);
      if (typeof decoded !== 'string' || decoded === value) break;
      value = decoded;
    } catch { break; }
  }
  return value;
}
