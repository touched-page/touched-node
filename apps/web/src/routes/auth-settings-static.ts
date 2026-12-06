import { WORK_CARD_STYLES } from '@touched/widgets';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { WebAppContext } from '../context.js';
import { registerBrandIconRoutes } from '../utils/brand-icons.js';
import { getDefaultOgPngBuffer } from '../utils/og-default-png.js';
import { buildRobotsTxt, isRobotsNoindexEnabled } from '../utils/robots.js';

export function registerAuthSettingsStaticRoutes(ctx: WebAppContext) {
  const { app } = ctx;

  app.get('/robots.txt', c => {
    const noindex = isRobotsNoindexEnabled();
    return c.body(buildRobotsTxt(), 200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': noindex ? 'no-store' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });
  });

  app.get('/og-default.png', () =>
    new Response(new Uint8Array(getDefaultOgPngBuffer()), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=604800, immutable',
        'Access-Control-Allow-Origin': '*',
        'X-Content-Type-Options': 'nosniff',
      },
    }),
  );

  registerBrandIconRoutes(app);

  app.get('/extension.zip', c => {
    const archive = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/extension.zip');
    return c.body(new Uint8Array(readFileSync(archive)), 200, {
      'content-type': 'application/zip',
      'content-disposition': 'attachment; filename="touched-page-extension.zip"',
    });
  });

  app.get('/themes/:name', c => {
    const themes: Record<string, string> = {
      'parchment.css': `:root, :root[data-theme="dark"] {
      --tp-bg: #29231d; --tp-bg-solid: #352c23; --tp-bg-elevated: #352c23; --tp-bg-inset: #211c17;
      --tp-ink: #f0e3ca; --tp-ink-secondary: #c2b294; --tp-ink-muted: #ab987a;
      --tp-accent: #e0b675; --tp-accent-hover: #f5d299; --tp-accent-soft: #57422b;
      --tp-border: #514435; --tp-border-strong: #766146; --tp-surface-glass: #352c23;
      --tp-liquid-rim: inset 0 1px #766146; --tp-liquid-shadow: 0 12px 30px #17120e66;
    }
    :root[data-theme="light"] {
      --tp-bg: #f3ead6; --tp-bg-solid: #fff8e8; --tp-bg-elevated: #fff8e8; --tp-bg-inset: #eaddc3;
      --tp-ink: #382c20; --tp-ink-secondary: #66543e; --tp-ink-muted: #806c51;
      --tp-accent: #865223; --tp-accent-hover: #623711; --tp-accent-soft: #e8d6b7;
      --tp-border: #d8c6a6; --tp-border-strong: #b29a72; --tp-surface-glass: #fff8e8;
      --tp-liquid-rim: inset 0 1px #fffdf5; --tp-liquid-shadow: 0 12px 30px #63431b18;
    }`,
      'magazine.css': `:root, :root[data-theme="dark"] {
      --tp-bg: #141414; --tp-bg-solid: #1c1c1c; --tp-bg-elevated: #1c1c1c; --tp-bg-inset: #101010;
      --tp-ink: #fafafa; --tp-ink-secondary: #bcbcbc; --tp-ink-muted: #929292;
      --tp-accent: #ff7c70; --tp-accent-hover: #ffaaa2; --tp-accent-soft: #442321;
      --tp-border: #333; --tp-border-strong: #555; --tp-surface-glass: #1c1c1c;
      --tp-shadow: none; --tp-liquid-rim: none; --tp-liquid-shadow: none;
    }
    :root[data-theme="light"] {
      --tp-bg: #fafafa; --tp-bg-solid: #fff; --tp-bg-elevated: #fff; --tp-bg-inset: #f0f0f0;
      --tp-ink: #171717; --tp-ink-secondary: #525252; --tp-ink-muted: #737373;
      --tp-accent: #b52d25; --tp-accent-hover: #8c1f19; --tp-accent-soft: #fce9e7;
      --tp-border: #dedede; --tp-border-strong: #aaa; --tp-surface-glass: #fff;
    }`,
    };
    const name = c.req.param('name');
    if (!Object.hasOwn(themes, name)) return c.notFound();
    return c.body(themes[name], 200, { 'content-type': 'text/css; charset=utf-8' });
  });

  app.get('/widgets.js', c => {
    let script = `var TouchedWidgets = { WORK_CARD_STYLES: ${JSON.stringify(WORK_CARD_STYLES)} };\nif (typeof window !== 'undefined') { window.TouchedWidgets = TouchedWidgets; window.__TOUCHED_WIDGET_STYLES__ = TouchedWidgets.WORK_CARD_STYLES; }\n`;
    try {
      const bundlePath = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../packages/widgets/dist/widgets.browser.js');
      script =
        readFileSync(bundlePath, 'utf8') +
        `\nif (typeof window !== 'undefined') { window.TouchedWidgets = TouchedWidgets; window.__TOUCHED_WIDGET_STYLES__ = TouchedWidgets.WORK_CARD_STYLES; }\n`;
    } catch (error) {
      /* fallback to inline stub */
      console.warn('[touched.page] Fallback:', error);
    }
    return c.body(script, 200, {
      'content-type': 'application/javascript; charset=utf-8',
      'access-control-allow-origin': '*',
      'cross-origin-resource-policy': 'cross-origin',
    });
  });
}
