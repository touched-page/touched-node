import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { createBlogTemplateApp, createWebApp, type SpacePayload } from '../src/index.js';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function readPngMeta(bytes: Uint8Array): { width: number; height: number; colorType: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
    colorType: view.getUint8(25),
  };
}

function readRgbaCornerAlpha(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const idats: Uint8Array[] = [];
  let offset = 8;
  while (offset + 8 <= bytes.byteLength) {
    const length = view.getUint32(offset, false);
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
    if (type === 'IDAT') idats.push(bytes.subarray(offset + 8, offset + 8 + length));
    if (type === 'IEND') break;
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idats));
  return raw[4];
}

const sampleSpace: SpacePayload = {
  user: { handle: 'lin', displayName: '林', bio: '读书与游戏' },
  works: [],
  articles: [],
  topics: [],
  footprints: [],
};

describe('Brand favicon and apple-touch-icon assets', () => {
  it('serves /favicon.svg, /apple-touch-icon.png, /favicon-32.png, and /favicon.ico on platform web app', async () => {
    const app = createWebApp({ defaultUserHandle: null });

    const svgRes = await app.request('/favicon.svg');
    expect(svgRes.status).toBe(200);
    expect(svgRes.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');
    expect(svgRes.headers.get('cache-control')).toBe('public, max-age=86400');
    expect(svgRes.headers.get('x-content-type-options')).toBe('nosniff');
    const svgText = await svgRes.text();
    expect(svgText).toContain('<svg ');
    expect(svgText).toContain('viewBox="0 0 512 512"');
    expect(svgText).toContain('<circle ');
    expect(svgText).toContain('</svg>');

    const svgHead = await app.request('/favicon.svg', { method: 'HEAD' });
    expect(svgHead.status).toBe(200);
    expect(svgHead.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');

    const appleRes = await app.request('/apple-touch-icon.png');
    expect(appleRes.status).toBe(200);
    expect(appleRes.headers.get('content-type')).toBe('image/png');
    expect(appleRes.headers.get('cache-control')).toBe('public, max-age=86400');
    const appleBytes = new Uint8Array(await appleRes.arrayBuffer());
    expect(Array.from(appleBytes.slice(0, 8))).toEqual(PNG_MAGIC);
    expect(readPngMeta(appleBytes)).toEqual({ width: 180, height: 180, colorType: 2 });

    const appleHead = await app.request('/apple-touch-icon.png', { method: 'HEAD' });
    expect(appleHead.status).toBe(200);
    expect(appleHead.headers.get('content-type')).toBe('image/png');

    const icon32Res = await app.request('/favicon-32.png');
    expect(icon32Res.status).toBe(200);
    expect(icon32Res.headers.get('content-type')).toBe('image/png');
    expect(icon32Res.headers.get('cache-control')).toBe('public, max-age=86400');
    const icon32Bytes = new Uint8Array(await icon32Res.arrayBuffer());
    expect(Array.from(icon32Bytes.slice(0, 8))).toEqual(PNG_MAGIC);
    expect(readPngMeta(icon32Bytes)).toEqual({ width: 32, height: 32, colorType: 6 });
    expect(readRgbaCornerAlpha(icon32Bytes)).toBe(0);

    const icoRes = await app.request('/favicon.ico');
    expect(icoRes.status).toBe(200);
    expect(icoRes.headers.get('content-type')).toBe('image/png');
    expect(icoRes.headers.get('cache-control')).toBe('public, max-age=86400');
    const icoBytes = new Uint8Array(await icoRes.arrayBuffer());
    expect(Array.from(icoBytes.slice(0, 8))).toEqual(PNG_MAGIC);
    expect(readPngMeta(icoBytes)).toEqual({ width: 32, height: 32, colorType: 6 });
    expect(readRgbaCornerAlpha(icoBytes)).toBe(0);

    const svgV2Res = await app.request('/favicon.svg?v=2');
    expect(svgV2Res.status).toBe(200);
    expect(await svgV2Res.text()).toContain('<circle ');

    const homeHtml = await (await app.request('/')).text();
    expect(homeHtml).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2">');
    expect(homeHtml).toContain('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">');
  });

  it('serves brand icons and links them in standalone single-tenant app HTML', async () => {
    const app = createBlogTemplateApp({ space: sampleSpace });

    const html = await (await app.request('/')).text();
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg">');
    expect(html).toContain('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">');

    const svgRes = await app.request('/favicon.svg');
    expect(svgRes.status).toBe(200);
    expect(svgRes.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');
    expect(svgRes.headers.get('cache-control')).toBe('public, max-age=86400');
    expect(await svgRes.text()).toContain('<svg ');

    const appleRes = await app.request('/apple-touch-icon.png');
    expect(appleRes.status).toBe(200);
    expect(appleRes.headers.get('content-type')).toBe('image/png');
    expect(appleRes.headers.get('cache-control')).toBe('public, max-age=86400');
    const appleBytes = new Uint8Array(await appleRes.arrayBuffer());
    expect(Array.from(appleBytes.slice(0, 8))).toEqual(PNG_MAGIC);

    const icoRes = await app.request('/favicon.ico');
    expect(icoRes.status).toBe(200);
    expect(icoRes.headers.get('cache-control')).toBe('public, max-age=86400');
  });
});
