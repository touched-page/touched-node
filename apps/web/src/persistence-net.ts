import dnsPromises from 'node:dns/promises';
import { request as httpsRequest, type RequestOptions as HttpsRequestOptions } from 'node:https';
import { isIP, setDefaultAutoSelectFamilyAttemptTimeout, type LookupFunction } from 'node:net';
import { parseWorkCards } from './site-rules/index.js';
import { DEMO_WORKS, type DemoWork } from './data.js';
import { resolveWorkForCard } from './utils/work-card-match.js';
try { setDefaultAutoSelectFamilyAttemptTimeout(5000); } catch (err) { console.warn('[touched.page] net timeout:', err); }
export function resolveArticleLinkedWorks(
  works: Record<string, DemoWork>,
  markdown: string,
  workId = '',
  extraWorkIds: string[] = [],
  workKeyAliases?: Record<string, string>,
): DemoWork[] {
  const embeddedWorks: DemoWork[] = [];
  for (const card of parseWorkCards(markdown)) {
    const work = resolveWorkForCard(card, works, workKeyAliases);
    if (work && !embeddedWorks.includes(work)) embeddedWorks.push(work);
  }
  const explicitWorks = [workId, ...extraWorkIds]
    .map(id => {
      const resolved = (id && workKeyAliases?.[id]) || id;
      return resolved && works[resolved] ? works[resolved] : undefined;
    })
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
  const h = host.replace(/^\[|\]$/g, '').toLowerCase().replace(/\.$/, '');
  if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local')) return true;
  if (isIP(h) === 6) {
    return (
      h === '::' ||
      h === '::1' ||
      /^(?:0{0,4}:){5}ffff:/i.test(h) ||
      /^(?:0{0,4}:){7}0{0,3}[01]$/i.test(h) ||
      /^(?:fc|fd|fe[89ab]|fec|64:ff9b:|::ffff:)/i.test(h)
    );
  }
  return (
    /^(?:0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(h) ||
    (isIP(h) === 4 && Number(h.split('.')[0]) >= 224)
  );
}
export interface PinnedFetchAddress {
  address: string;
  family: 4 | 6;
}
export type PinnedHttpsTransport = (
  parsed: URL,
  init: {
    headers: Record<string, string>;
    signal: AbortSignal;
    lookup: LookupFunction;
    pinnedAddress: PinnedFetchAddress;
  },
) => Promise<Response>;
export interface FetchPublicOptions {
  validateUrl?: (url: string) => Promise<boolean> | boolean;
  visitedUrls?: string[];
  pinDns?: boolean;
  pinnedTransport?: PinnedHttpsTransport;
}
const PINNED_MAX_BODY_BYTES = 32 * 1024 * 1024;
function createPinnedLookup(pinned: PinnedFetchAddress): LookupFunction {
  return ((_hostname, opts, callback) => {
    const cb = typeof opts === 'function' ? opts : callback;
    const wantAll = typeof opts === 'object' && opts !== null && Boolean((opts as { all?: boolean }).all);
    if (wantAll) {
      (cb as (err: NodeJS.ErrnoException | null, addresses: Array<{ address: string; family: number }>) => void)(
        null,
        [{ address: pinned.address, family: pinned.family }],
      );
      return;
    }
    (cb as (err: NodeJS.ErrnoException | null, address: string, family: number) => void)(
      null,
      pinned.address,
      pinned.family,
    );
  }) as LookupFunction;
}
export function fetchPinnedHttpsNode(
  parsed: URL,
  headers: Record<string, string>,
  signal: AbortSignal,
  pinnedLookup: LookupFunction,
  requestImpl: typeof httpsRequest = httpsRequest,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };
    if (signal.aborted) {
      finish(() => reject(signal.reason ?? new Error('Aborted')));
      return;
    }
    const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
    const req = requestImpl(
      {
        protocol: 'https:',
        hostname,
        port: parsed.port ? Number(parsed.port) : 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: 'GET',
        headers,
        agent: false,
        servername: hostname,
        rejectUnauthorized: true,
        lookup: pinnedLookup,
        signal,
      } satisfies HttpsRequestOptions,
      res => {
        const status = res.statusCode ?? 502;
        if (status < 200) {
          res.resume();
          finish(() => reject(new Error('Image unavailable')));
          return;
        }
        const resHeaders = new Headers();
        for (const [k, v] of Object.entries(res.headers)) {
          if (v === undefined) continue;
          if (Array.isArray(v)) {
            for (const item of v) resHeaders.append(k, item);
          } else {
            resHeaders.set(k, v);
          }
        }
        if ([204, 301, 302, 303, 304, 307, 308].includes(status)) {
          res.resume();
          finish(() => resolve(new Response(null, { status, headers: resHeaders })));
          return;
        }
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        res.on('data', (chunk: Buffer) => {
          totalBytes += chunk.byteLength;
          if (totalBytes > PINNED_MAX_BODY_BYTES) {
            req.destroy(new Error('Image payload too large'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => {
          finish(() => resolve(new Response(new Uint8Array(Buffer.concat(chunks)), { status, headers: resHeaders })));
        });
        res.on('error', err => finish(() => reject(err)));
        res.on('close', () => finish(() => reject(new Error('Image stream closed prematurely'))));
      },
    );
    req.on('error', err => finish(() => reject(err)));
    req.end();
  });
}
export const publicDnsResolver = {
  lookup: (hostname: string) => dnsPromises.lookup(hostname, { all: true }),
};
export const strictHttpsTransport: { request: PinnedHttpsTransport } = {
  request: (parsed, init) => fetchPinnedHttpsNode(parsed, init.headers, init.signal, init.lookup),
};
export async function fetchPublic(url: string, options?: FetchPublicOptions): Promise<Response> {
  const signal = AbortSignal.timeout(10000);
  const pinDns = Boolean(options?.pinDns || options?.pinnedTransport);
  for (let redirects = 0; redirects < 5; redirects++) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch (error) {
      console.warn('[touched.page] Invalid URL in fetchPublic:', error);
      throw new Error('地址不可访问');
    }
    const allowedProtocols = pinDns ? ['https:'] : ['http:', 'https:'];
    if (!allowedProtocols.includes(parsed.protocol) || parsed.username || parsed.password || privateAddress(parsed.hostname)) {
      throw new Error('地址不可访问');
    }
    if (pinDns) parsed.hash = '';
    if (options?.validateUrl && !(await options.validateUrl(parsed.href))) {
      throw new Error('地址不可访问');
    }
    options?.visitedUrls?.push(parsed.href);
    const addresses = await publicDnsResolver.lookup(parsed.hostname.replace(/^\[|\]$/g, ''));
    if (!addresses.length || addresses.some(a => privateAddress(a.address))) throw new Error('地址不可访问');
    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8,ja;q=0.7',
      Referer: /\.doubanio\.com$/i.test(parsed.hostname) ? 'https://www.douban.com/'
        : /\.(?:hdslb\.com|bilibili\.com)$/i.test(parsed.hostname) ? 'https://www.bilibili.com/'
        : /\.pximg\.net$/i.test(parsed.hostname) ? 'https://www.pixiv.net/' : parsed.origin + '/',
    };
    let response: Response;
    if (pinDns) {
      const chosen = addresses[0]!;
      const family = isIP(chosen.address);
      if (family !== 4 && family !== 6) throw new Error('地址不可访问');
      const pinnedAddress: PinnedFetchAddress = { address: chosen.address, family };
      const pinnedLookup = createPinnedLookup(pinnedAddress);
      const transport = options?.pinnedTransport ?? strictHttpsTransport.request;
      response = await transport(parsed, { headers, signal, lookup: pinnedLookup, pinnedAddress });
    } else {
      response = await fetch(parsed, { redirect: 'manual', signal, headers });
    }
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (!location) throw new Error('无效跳转');
    try {
      url = new URL(location, parsed).href;
    } catch (error) {
      console.warn('[touched.page] Invalid redirect location:', error);
      throw new Error('无效跳转');
    }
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
