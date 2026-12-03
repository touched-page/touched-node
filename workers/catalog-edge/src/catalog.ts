export const LOCALES = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const;
export const MEDIA = ['all', 'game', 'film', 'book', 'audio'] as const;
export const FALLBACK_PROVIDERS = ['bangumi', 'vndb', 'itunes', 'googlebooks'] as const;

export type Locale = (typeof LOCALES)[number];
export type Media = (typeof MEDIA)[number];
export type Provider = (typeof FALLBACK_PROVIDERS)[number] | 'steam' | 'tmdb' | 'igdb';
export interface Env {
  ALLOWED_ORIGINS?: string;
  CATALOG_EDGE_HMAC_SECRET?: string;
  TMDB_API_TOKEN?: string;
  IGDB_CLIENT_ID?: string;
  IGDB_CLIENT_SECRET?: string;
  GOOGLE_BOOKS_API_KEY?: string;
}

interface SearchInput {
  query: string;
  media: Media;
  locale: Locale;
}

export interface ProviderInput extends SearchInput {
  env: Env;
  signal: AbortSignal;
}

export interface Candidate {
  namespace: Exclude<Provider, 'itunes'> | 'applemusic';
  externalId: string;
  title: string;
  altTitles?: Record<string, string[]>;
  mediaType: Exclude<Media, 'all'>;
  subtype?: string;
  creator?: string;
  releaseYear?: number;
  coverUrl?: string;
  coverFallbackUrl?: string;
  canonicalUrl: string;
  isNsfw: boolean;
}

const encoder = new TextEncoder();
export const CATALOG_SIG_TTL_SEC = 600;

export async function signCandidates(candidates: Candidate[], secret: string, now = Date.now()) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expiry = Math.floor(now / 1000) + CATALOG_SIG_TTL_SEC;
  return Promise.all(candidates.map(async candidate => {
    // Matches the production verifier's catalogSig wire format.
    const altTitles = Object.entries(candidate.altTitles ?? {}).sort(([a], [b]) => a.localeCompare(b, 'en'));
    const payload = JSON.stringify([
      expiry, candidate.namespace, candidate.externalId, candidate.canonicalUrl, candidate.title,
      altTitles, candidate.mediaType, candidate.subtype ?? '', candidate.creator ?? '',
      candidate.releaseYear ?? null, candidate.isNsfw,
    ]);
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
    const base64url = btoa(String.fromCharCode(...mac)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return { ...candidate, catalogSig: `${expiry}.${base64url}` };
  }));
}

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function records(value: unknown) {
  return Array.isArray(value) ? value.slice(0, 64).map(asRecord) : [];
}

export function rows(value: unknown) {
  if (!Array.isArray(value)) throw new Error('invalid_upstream_shape');
  return records(value);
}

export function text(value: unknown, max = 300): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max).replace(/[\uD800-\uDBFF]$/u, '').trimEnd() : '';
}

export function id(value: unknown, pattern = /^\d+$/) {
  const str = typeof value === 'number' && Number.isSafeInteger(value) ? String(value) :
    typeof value === 'string' ? value.trim() : '';
  return str.length <= 200 && pattern.test(str) ? str : '';
}

export function year(value: unknown): number | undefined {
  const m = /\b(1[89]\d{2}|20\d{2}|21\d{2}|2200)\b/.exec(String(value ?? ''));
  return m ? Number(m[0]) : undefined;
}

export function localeOf(value: unknown): Locale | undefined {
  const loc = text(value).toLowerCase().replace(/_/g, '-');
  if (/^zh-(tw|hant|hk|mo)$/.test(loc)) return 'zh-TW';
  if (/^zh(?:-(cn|hans|sg))?$/.test(loc)) return 'zh-CN';
  return /^(en|ja|ko)(?:-|$)/.exec(loc)?.[1] as Locale | undefined;
}

export function inferLocale(title: string): Locale {
  if (/[\u3040-\u30ff\uff66-\uff9f]/u.test(title)) return 'ja';
  if (/\p{Script=Hangul}/u.test(title)) return 'ko';
  if (/\p{Script=Han}/u.test(title)) return 'zh-CN';
  return 'en';
}

export function aliases(entries: Array<[Locale | undefined, string]>) {
  const out: Record<string, string[]> = {};
  for (const [locale, title] of entries) {
    if (!title || /https?:\/\//i.test(title)) continue;
    const key = locale ?? inferLocale(title);
    const list = out[key] ??= [];
    if (list.length < 8 && !list.some(item => item.toLowerCase() === title.toLowerCase())) list.push(title);
  }
  return Object.keys(out).length ? out : undefined;
}

export function cover(value: unknown, hosts: string[]): string | undefined {
  if (typeof value !== 'string' || !value || value.length > 2048) return;
  let url: URL;
  try {
    url = new URL(value.startsWith('//') ? `https:${value}` : value.replace(/^\s*http:\/\//i, 'https://'));
  } catch (error) {
    void error;
    return;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
  if (!hosts.some(host => host.startsWith('.') ? url.hostname.endsWith(host) : url.hostname === host)) return;
  if (url.searchParams.get('edge') === 'curl') url.searchParams.delete('edge');
  return url.href;
}

export const RESULTS_PER_PROVIDER = 8;

export function searchUrl(endpoint: string, params: Record<string, string>): URL {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params).toString();
  return url;
}

async function readUpstreamJson(response: Response): Promise<unknown> {
  const maxBytes = 512 * 1024;
  if (!response.body || Number(response.headers.get('content-length')) > maxBytes) {
    await response.body?.cancel();
    throw new Error('invalid_upstream_size');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let result = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(result + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error('invalid_upstream_size');
      }
      result += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function providerJson(url: URL | string, signal: AbortSignal, init?: RequestInit): Promise<unknown> {
  const headers = new Headers(init?.headers);
  headers.set('accept', 'application/json');
  headers.set('user-agent', 'touched.page catalog-edge/1.0 (+https://touched.page)');
  // Cloudflare Workers supports 'manual' (not 'error'); any 3xx/opaqueredirect fails !response.ok below.
  const response = await fetch(String(url), { ...init, headers, signal, redirect: 'manual' });
  if (response.type === 'opaqueredirect' || !response.ok) {
    await response.body?.cancel();
    throw new Error(`upstream_http_${response.status || 302}`);
  }
  return readUpstreamJson(response);
}

export function jsonPost(body: object): RequestInit {
  return { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
}
