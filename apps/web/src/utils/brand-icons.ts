import { readFileSync } from 'node:fs';
import type { Hono } from 'hono';

export const BRAND_ICON_CACHE_CONTROL = 'public, max-age=86400';
export const PWA_ICON_CACHE_CONTROL = 'public, max-age=604800';

let cachedFaviconSvg: string | null = null;
let cachedAppleTouchIconPng: Buffer | null = null;
let cachedFavicon32Png: Buffer | null = null;
let cachedPwaIcon192Png: Buffer | null = null;
let cachedPwaIcon512Png: Buffer | null = null;
let cachedPwaIcon192MaskablePng: Buffer | null = null;
let cachedPwaIcon512MaskablePng: Buffer | null = null;

export function getFaviconSvg(): string {
  if (cachedFaviconSvg === null) {
    cachedFaviconSvg = readFileSync(new URL('../../public/favicon.svg', import.meta.url), 'utf8');
  }
  return cachedFaviconSvg;
}

export function getAppleTouchIconPng(): Buffer {
  if (cachedAppleTouchIconPng === null) {
    cachedAppleTouchIconPng = readFileSync(new URL('../../public/apple-touch-icon.png', import.meta.url));
  }
  return cachedAppleTouchIconPng;
}

export function getFavicon32Png(): Buffer {
  if (cachedFavicon32Png === null) {
    cachedFavicon32Png = readFileSync(new URL('../../public/favicon-32.png', import.meta.url));
  }
  return cachedFavicon32Png;
}

export function getPwaIcon192Png(): Buffer {
  if (cachedPwaIcon192Png === null) {
    cachedPwaIcon192Png = readFileSync(new URL('../../public/pwa-icon-192.png', import.meta.url));
  }
  return cachedPwaIcon192Png;
}

export function getPwaIcon512Png(): Buffer {
  if (cachedPwaIcon512Png === null) {
    cachedPwaIcon512Png = readFileSync(new URL('../../public/pwa-icon-512.png', import.meta.url));
  }
  return cachedPwaIcon512Png;
}

export function getPwaIcon192MaskablePng(): Buffer {
  if (cachedPwaIcon192MaskablePng === null) {
    cachedPwaIcon192MaskablePng = readFileSync(new URL('../../public/pwa-icon-192-maskable.png', import.meta.url));
  }
  return cachedPwaIcon192MaskablePng;
}

export function getPwaIcon512MaskablePng(): Buffer {
  if (cachedPwaIcon512MaskablePng === null) {
    cachedPwaIcon512MaskablePng = readFileSync(new URL('../../public/pwa-icon-512-maskable.png', import.meta.url));
  }
  return cachedPwaIcon512MaskablePng;
}

export function registerBrandIconRoutes(app: Hono): void {
  const registerPngRoute = (path: string, load: () => Buffer, cacheControl: string) => {
    app.get(path, c => {
      c.header('Content-Type', 'image/png');
      c.header('Cache-Control', cacheControl);
      c.header('X-Content-Type-Options', 'nosniff');
      return c.body(new Uint8Array(load()), 200);
    });
  };

  app.get('/favicon.svg', c => {
    c.header('Content-Type', 'image/svg+xml; charset=utf-8');
    c.header('Cache-Control', BRAND_ICON_CACHE_CONTROL);
    c.header('X-Content-Type-Options', 'nosniff');
    return c.body(getFaviconSvg(), 200);
  });

  registerPngRoute('/apple-touch-icon.png', getAppleTouchIconPng, BRAND_ICON_CACHE_CONTROL);
  registerPngRoute('/favicon-32.png', getFavicon32Png, BRAND_ICON_CACHE_CONTROL);
  registerPngRoute('/favicon.ico', getFavicon32Png, BRAND_ICON_CACHE_CONTROL);
  registerPngRoute('/pwa-icon-192.png', getPwaIcon192Png, PWA_ICON_CACHE_CONTROL);
  registerPngRoute('/pwa-icon-512.png', getPwaIcon512Png, PWA_ICON_CACHE_CONTROL);
  registerPngRoute('/pwa-icon-192-maskable.png', getPwaIcon192MaskablePng, PWA_ICON_CACHE_CONTROL);
  registerPngRoute('/pwa-icon-512-maskable.png', getPwaIcon512MaskablePng, PWA_ICON_CACHE_CONTROL);
}
