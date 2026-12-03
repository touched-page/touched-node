import { createHash } from 'node:crypto';
import type { Context, Hono } from 'hono';
import { GLOBAL_STUDY_CSS } from './styles/index.js';
import { renderStaticClientScript } from './client/index.js';
import { matchesIfNoneMatch } from './utils/image-cache.js';

export const IMMUTABLE_ASSET_CACHE_CONTROL = 'public, max-age=31536000, immutable';
export const APP_ASSETS_PROVIDER_KEY = Symbol.for('touched.appAssetsProvider');

export interface AppAssetsMeta {
  cssHash: string;
  cssPath: string;
  cssEtag: string;
  jsHash: string;
  jsPath: string;
  jsEtag: string;
}

interface CompiledAsset {
  text: string;
  bytes: Uint8Array<ArrayBuffer>;
  hash: string;
  etag: string;
  path: string;
}

let cachedCss: CompiledAsset | null = null;
let cachedJs: CompiledAsset | null = null;

function compileAsset(text: string, ext: 'css' | 'js'): CompiledAsset {
  const bytes = new Uint8Array(Buffer.from(text, 'utf8'));
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  return {
    text,
    bytes,
    hash,
    etag: `"${hash}"`,
    path: `/assets/app.${hash}.${ext}`,
  };
}

function getCompiledCss(): CompiledAsset {
  if (!cachedCss) cachedCss = compileAsset(GLOBAL_STUDY_CSS, 'css');
  return cachedCss;
}

function getCompiledJs(): CompiledAsset {
  if (!cachedJs) cachedJs = compileAsset(renderStaticClientScript(), 'js');
  return cachedJs;
}

export function getAppCss(): string {
  return getCompiledCss().text;
}

export function getAppCssHash(): string {
  return getCompiledCss().hash;
}

export function getAppCssPath(): string {
  return getCompiledCss().path;
}

export function getAppJs(): string {
  return getCompiledJs().text;
}

export function getAppJsHash(): string {
  return getCompiledJs().hash;
}

export function getAppJsPath(): string {
  return getCompiledJs().path;
}

export function getAppAssetsMeta(): AppAssetsMeta {
  const css = getCompiledCss();
  const js = getCompiledJs();
  return {
    cssHash: css.hash,
    cssPath: css.path,
    cssEtag: css.etag,
    jsHash: js.hash,
    jsPath: js.path,
    jsEtag: js.etag,
  };
}

export function registerAppAssetRoutes(app: Hono): void {
  const css = getCompiledCss();
  const js = getCompiledJs();
  const serveAsset = (
    c: Context,
    asset: CompiledAsset,
    requestedHash: string,
    contentType: string,
  ) => {
    if (requestedHash !== asset.hash) {
      c.header('Cache-Control', 'no-store');
      return c.text('Not Found', 404);
    }
    const headers: Record<string, string> = {
      'Content-Type': contentType,
      'Cache-Control': IMMUTABLE_ASSET_CACHE_CONTROL,
      ETag: asset.etag,
      'X-Content-Type-Options': 'nosniff',
    };
    if (matchesIfNoneMatch(c.req.header('if-none-match'), asset.etag)) {
      return c.body(null, 304, headers);
    }
    return c.body(asset.bytes, 200, headers);
  };

  app.get('/assets/:file', c => {
    const file = c.req.param('file');
    const cssMatch = /^app\.([0-9a-f]{12})\.css$/.exec(file);
    if (cssMatch) {
      return serveAsset(c, css, cssMatch[1]!, 'text/css; charset=utf-8');
    }
    const jsMatch = /^app\.([0-9a-f]{12})\.js$/.exec(file);
    if (jsMatch) {
      return serveAsset(c, js, jsMatch[1]!, 'application/javascript; charset=utf-8');
    }
    c.header('Cache-Control', 'no-store');
    return c.text('Not Found', 404);
  });
}

(globalThis as Record<symbol, unknown>)[APP_ASSETS_PROVIDER_KEY] = {
  getAppCss,
  getAppCssPath,
  getAppJs,
  getAppJsPath,
};
