import type { WebAppContext } from '../context.js';
import { currentLocale } from '../i18n.js';
import { renderGuidelinesPage } from '../views/guidelines.view.js';
import { renderDocsWorkdbPage } from '../views/docs-workdb.view.js';

const DOCS_ORIGIN = 'https://touched-page.github.io';
const SAFE_DOC_SEGMENT = /^[a-z0-9][a-z0-9._-]*$/i;

export function resolveDocsRedirectTarget(locale: string, requestPath: string): string {
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';
  const localeRoot = isZh ? `${DOCS_ORIGIN}/zh/` : `${DOCS_ORIGIN}/`;
  const rawSuffix = requestPath.replace(/^\/docs\/?/i, '').trim();
  if (!rawSuffix) return localeRoot;

  let decoded: string;
  try {
    decoded = decodeURIComponent(rawSuffix);
  } catch (error) {
    console.warn('[touched.page/docs] Malformed docs subpath ignored:', error instanceof Error ? error.name : 'uri_error');
    return localeRoot;
  }
  if (decoded.includes('\\') || decoded.includes('//')) return localeRoot;
  const trimmed = decoded.replace(/^\/+|\/+$/g, '');
  if (!trimmed) return localeRoot;

  const segments = trimmed.split('/');
  if (segments.length > 6 || !segments.every(seg => SAFE_DOC_SEGMENT.test(seg) && seg !== '.' && seg !== '..')) {
    return localeRoot;
  }

  const encodedPath = segments.map(encodeURIComponent).join('/');
  if (segments[0].toLowerCase() === 'zh') {
    return `${DOCS_ORIGIN}/${encodedPath}`;
  }
  return isZh ? `${DOCS_ORIGIN}/zh/${encodedPath}` : `${DOCS_ORIGIN}/${encodedPath}`;
}

export function registerGuidelinesRoutes(ctx: WebAppContext) {
  const { app, buildDisplayContext } = ctx;

  app.get('/guidelines', async c => {
    const display = await buildDisplayContext();
    return c.html(renderGuidelinesPage({ display }));
  });

  app.get('/community', c => c.redirect('/guidelines', 302));

  app.get('/docs/community-workdb', async c => {
    const display = await buildDisplayContext();
    return c.html(renderDocsWorkdbPage({ display }));
  });

  app.get('/docs/workdb', c => c.redirect('/docs/community-workdb', 302));

  const redirectToDocs = (c: any) => {
    const target = resolveDocsRedirectTarget(currentLocale(), c.req.path);
    c.header('Cache-Control', 'public, max-age=300');
    c.header('Vary', 'Accept-Language, Cookie');
    return c.redirect(target, 302);
  };

  app.get('/docs', redirectToDocs);
  app.get('/docs/*', redirectToDocs);
}
