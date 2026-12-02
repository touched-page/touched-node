import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const PUBLIC_NODE_TIMEOUT_MS = 5_000;
const PUBLIC_NODE_MAX_BYTES = 512 * 1024;
const PUBLIC_NODE_MAX_REDIRECTS = 3;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata.goog',
]);

function parseIpv4Octets(addr: string): [number, number, number, number] | null {
  const parts = addr.split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map(part => (/^\d{1,3}$/.test(part) ? Number(part) : -1));
  if (nums.some(n => n < 0 || n > 255)) return null;
  return [nums[0], nums[1], nums[2], nums[3]];
}

function isPrivateIpv4(addr: string): boolean {
  const octets = parseIpv4Octets(addr);
  if (!octets) return true;
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 192 && b === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function extractMappedIpv4FromIpv6(normalized: string): string | null {
  const dotted = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(normalized);
  if (dotted) return dotted[1];
  const hex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(normalized);
  if (hex) {
    const hi = parseInt(hex[1], 16);
    const lo = parseInt(hex[2], 16);
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  }
  const nat64 = /^64:ff9b::(\d+\.\d+\.\d+\.\d+)$/i.exec(normalized);
  if (nat64) return nat64[1];
  return null;
}

export function isDisallowedHostOrIp(rawHost: string): boolean {
  const host = rawHost.trim().replace(/^\[|\]$/g, '').toLowerCase().replace(/\.+$/, '');
  if (!host) return true;
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return true;

  const ipVersion = isIP(host);
  if (ipVersion === 4) return isPrivateIpv4(host);
  if (ipVersion === 6) {
    const mapped = extractMappedIpv4FromIpv6(host);
    if (mapped) return isPrivateIpv4(mapped);
    if (host === '::' || host === '::1') return true;
    if (/^(?:fc|fd|fe[89ab]|ff)/i.test(host)) return true;
    if (/^::(?:ffff:)?0?:/i.test(host)) return true;
    if (/^64:ff9b:/i.test(host)) return true;
    return false;
  }
  return false;
}

export function normalizePublicNodeUrl(rawUrl: string): URL {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch (error) {
    throw new Error(`Invalid URL: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Only https:// URLs are allowed for read_public_node');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Credentials in URL are not allowed');
  }
  if (isDisallowedHostOrIp(parsed.hostname)) {
    throw new Error('Private, loopback, link-local, or local hosts are not allowed');
  }
  if (!parsed.pathname.endsWith('/touched.json') && parsed.pathname !== '/touched.json') {
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    parsed.pathname = `${cleanPath}/touched.json`;
  }
  return parsed;
}

async function assertPublicDns(
  hostname: string,
  dnsLookup?: (host: string) => Promise<Array<{ address: string }>>,
): Promise<void> {
  const cleanHost = hostname.replace(/^\[|\]$/g, '');
  if (isDisallowedHostOrIp(cleanHost)) {
    throw new Error('Private, loopback, link-local, or local hosts are not allowed');
  }
  if (isIP(cleanHost) !== 0) return;

  const resolver = dnsLookup ?? (host => lookup(host, { all: true }));
  let records: Array<{ address: string }>;
  try {
    records = await resolver(cleanHost);
  } catch (error) {
    throw new Error(`DNS resolution failed for ${cleanHost}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!records || records.length === 0) {
    throw new Error(`No DNS records found for ${cleanHost}`);
  }
  for (const record of records) {
    if (isDisallowedHostOrIp(record.address)) {
      throw new Error(`Host ${cleanHost} resolves to a non-public IP address`);
    }
  }
}

async function readResponseTextBounded(res: Response, maxBytes: number): Promise<string> {
  const declared = Number(res.headers.get('content-length') || '');
  if (Number.isFinite(declared) && declared > maxBytes) {
    await res.body?.cancel();
    throw new Error(`Response exceeds maximum allowed size of ${maxBytes} bytes`);
  }
  if (!res.body) {
    const text = await res.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error(`Response exceeds maximum allowed size of ${maxBytes} bytes`);
    }
    return text;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error(`Response exceeds maximum allowed size of ${maxBytes} bytes`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total).toString('utf8');
}

export interface ReadPublicNodeOptions {
  fetchImpl?: typeof fetch;
  dnsLookup?: (hostname: string) => Promise<Array<{ address: string }>>;
  maxBytes?: number;
  timeoutMs?: number;
}

export async function fetchPublicNodeJson(
  rawUrl: string,
  opts: ReadPublicNodeOptions = {},
): Promise<{ finalUrl: string; payload: Record<string, unknown> }> {
  const fetchFn = opts.fetchImpl ?? globalThis.fetch;
  const maxBytes = opts.maxBytes ?? PUBLIC_NODE_MAX_BYTES;
  const timeoutMs = opts.timeoutMs ?? PUBLIC_NODE_TIMEOUT_MS;
  const signal = AbortSignal.timeout(timeoutMs);

  let currentUrl = normalizePublicNodeUrl(rawUrl);

  for (let hop = 0; hop <= PUBLIC_NODE_MAX_REDIRECTS; hop += 1) {
    if (currentUrl.protocol !== 'https:' || currentUrl.username || currentUrl.password) {
      throw new Error('Redirect target must be a clean https:// URL');
    }
    await assertPublicDns(currentUrl.hostname, opts.dnsLookup);

    const res = await fetchFn(currentUrl.href, {
      method: 'GET',
      redirect: 'manual',
      signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'touched-mcp/0.1.0 (+https://touched.page)',
      },
    });

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.get('location');
      await res.body?.cancel();
      if (!location || hop === PUBLIC_NODE_MAX_REDIRECTS) {
        throw new Error('Too many or invalid redirects while fetching public node');
      }
      currentUrl = new URL(location, currentUrl);
      continue;
    }

    if (!res.ok) {
      await res.body?.cancel();
      throw new Error(`Public node returned HTTP ${res.status}`);
    }

    const text = await readResponseTextBounded(res, maxBytes);
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error(`Public node did not return valid JSON: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Public node payload must be a JSON object');
    }
    const obj = parsed as Record<string, unknown>;
    const version = String(obj.version || obj.protocol || '');
    if (version && !version.startsWith('touched.page/')) {
      throw new Error(`Unsupported protocol version: ${version}`);
    }
    if (!obj.profile && !obj.user && !Array.isArray(obj.reviews) && !Array.isArray(obj.posts)) {
      throw new Error('Payload does not look like a touched.json v1 document');
    }
    return { finalUrl: currentUrl.href, payload: obj };
  }

  throw new Error('Redirect limit exceeded');
}
