import { Hono, type Context } from 'hono';
import {
  createPersonalSpaceLoader,
  PersonalSpaceError,
  type PersonalSpaceErrorCode,
  type PersonalSpaceOptions,
} from './client.js';
import { BlogStream, renderArticle } from './components/BlogStream.js';
import { LibrarySection } from './components/LibrarySection.js';
import { ProfileSection } from './components/ProfileSection.js';
import { cleanTitle, escapeHtml, ICONS, normalizeDisplayMode, publicArticles, safeUrl } from './render.js';
import { resolveRssArticleTitle } from '../utils/article-text.js';
import { registerBrandIconRoutes } from '../utils/brand-icons.js';
import { styles, themeScript, toggleThemeScript } from './styles.js';
import type { SpacePayload } from './types.js';

export interface BlogTemplateOptions {
  space?: SpacePayload;
  apiUrl?: string;
  apiKey?: string;
  siteUrl?: string;
  fetchImpl?: PersonalSpaceOptions['fetchImpl'];
  timeoutMs?: number;
  cacheTtlMs?: number;
  staleWhileRevalidateMs?: number;
  now?: () => number;
}

function env(name: string): string | undefined {
  return (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name];
}

function normalizeOrigin(raw?: string, fallback = 'https://touched.page'): string {
  const candidate = (raw ?? '').trim();
  if (!candidate) return fallback;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch (error) {
    console.warn('[touched.page/single-tenant] Invalid siteUrl, falling back to default:', error instanceof Error ? error.name : 'invalid_url');
  }
  return fallback;
}

function renderStatusPage(code: PersonalSpaceErrorCode | 'NOT_FOUND' | 'UNKNOWN', siteOrigin: string): string {
  const copy: Record<typeof code, { tag: string; title: string; detail: string; hint?: string }> = {
    MISSING_KEY: {
      tag: '503 · CONFIGURATION',
      title: '尚未配置空间密钥',
      detail: '请在部署环境的服务器端环境变量中设置 TOUCHED_API_KEY（切勿写入前端代码）。',
      hint: `前往 ${siteOrigin}/settings 生成具备 read:self 权限的密钥，配置后重新部署即可。`,
    },
    INVALID_KEY: {
      tag: '502 · INVALID KEY',
      title: '空间密钥格式无效',
      detail: '环境变量 TOUCHED_API_KEY 须为有效的 tp_live_ 作用域密钥。',
      hint: `请前往 ${siteOrigin}/settings 检查并重新粘贴密钥。`,
    },
    UNAUTHORIZED: {
      tag: '502 · UNAUTHORIZED',
      title: '空间密钥已失效或被撤销',
      detail: '上游接口拒绝了当前的 API Key，为保护隐私已暂停读取。',
      hint: `请前往 ${siteOrigin}/settings 重新签发密钥并更新 TOUCHED_API_KEY。`,
    },
    FORBIDDEN: {
      tag: '502 · FORBIDDEN',
      title: '空间密钥缺少读取权限',
      detail: '当前 API Key 不包含 read:self 权限，无法拉取个人空间快照。',
      hint: `请前往 ${siteOrigin}/settings 创建包含 read:self 作用域的密钥。`,
    },
    UPSTREAM_ERROR: {
      tag: '502 · UPSTREAM',
      title: '暂时无法载入空间',
      detail: '上游数据源暂时不可达或响应异常，请稍后刷新页面重试。',
    },
    NOT_FOUND: {
      tag: '404 · NOT FOUND',
      title: '未找到这篇文字',
      detail: '这篇文字可能已被设为私密、移出公开目录，或链接地址有误。',
    },
    UNKNOWN: {
      tag: '502 · UNAVAILABLE',
      title: '暂时无法载入空间',
      detail: '空间内容暂时无法呈现，请稍后再试。',
    },
  };
  const info = copy[code];
  return `<!doctype html><html lang="zh-CN" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="dark" id="tp-color-scheme-meta"><title>${escapeHtml(info.title)}</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"><script>${themeScript}</script><style>${styles}</style></head><body>
    <main class="site-main status-main"><section class="status-card" role="status"><h1>${escapeHtml(info.title)}</h1><p class="status-detail">${escapeHtml(info.detail)}</p>${info.hint ? `<p class="status-hint">${escapeHtml(info.hint)}</p>` : ''}<div class="status-actions"><a class="btn-primary status-link" href="/">返回首页</a><span class="status-code">${escapeHtml(info.tag)}</span></div></section></main></body></html>`;
}

function page(space: SpacePayload, content: string, tab: string, siteOrigin: string, titleOverride?: string): string {
  const links: Array<[string, string]> = [['me', '我'], ['blog', '随笔'], ['library', '库']];
  const displayName = cleanTitle(space.user.displayName || space.user.handle);
  const pageTitle = titleOverride ? `${titleOverride} · ${displayName}` : displayName;
  const profileUrl = `${siteOrigin}/@${encodeURIComponent(space.user.handle)}`;
  const avatarSrc = safeUrl(space.user.avatarUrl);
  const initial = Array.from(displayName)[0] ?? 'T';
  return `<!doctype html><html lang="zh-CN" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="dark" id="tp-color-scheme-meta"><title>${escapeHtml(pageTitle)}</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"><link rel="alternate" type="application/rss+xml" title="${escapeHtml(displayName)} RSS" href="/rss.xml"><script>${themeScript}</script><style>${styles}</style></head><body>
    <header class="site-header"><div class="site-header-inner">
      <a class="brand" href="/">${escapeHtml(displayName)}</a>
      <nav class="space-tabs" aria-label="个人空间">${links.map(([key, label]) => `<a href="/?tab=${key}"${tab === key ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
      <div class="user-controls">
        <a class="user-chip" aria-label="我的空间" href="${escapeHtml(profileUrl)}">${avatarSrc ? `<img class="chip-avatar" src="${avatarSrc}" alt="" referrerpolicy="no-referrer">` : `<span class="chip-avatar avatar-fallback" aria-hidden="true">${escapeHtml(initial)}</span>`}<span class="chip-name">${escapeHtml(displayName)}</span></a>
        <a class="tp-icon-btn header-rss-btn" href="/rss.xml" title="RSS 订阅" aria-label="RSS 订阅">${ICONS.rss}<span class="sr-only">RSS</span></a>
        <button type="button" class="tp-icon-btn" data-theme-toggle aria-label="切换明暗主题" title="切换明暗主题">${ICONS.sun}${ICONS.moon}</button>
      </div>
    </div></header>
    <main class="site-main">${content}</main>
    <footer class="site-footer"><div class="site-footer-inner"><span class="footer-note">Powered by <a href="${escapeHtml(siteOrigin)}" target="_blank" rel="noopener noreferrer">touched.page</a></span><a class="tp-icon-btn footer-rss-btn" href="/rss.xml" title="RSS 订阅" aria-label="RSS 订阅">${ICONS.rss}<span class="sr-only">RSS</span></a></div></footer>
    <script>${toggleThemeScript}</script></body></html>`;
}

export function createBlogTemplateApp(options: BlogTemplateOptions = {}): Hono {
  const app = new Hono();
  const apiUrl = options.apiUrl ?? env('TOUCHED_API_BASE_URL') ?? env('TOUCHED_API_URL');
  const apiKey = options.apiKey ?? env('TOUCHED_API_KEY') ?? '';
  const siteOrigin = normalizeOrigin(options.siteUrl ?? env('TOUCHED_SITE_URL'), 'https://touched.page');
  const cacheTtlMs = Math.max(0, options.cacheTtlMs ?? 0);
  const staleWhileRevalidateMs = Math.max(0, options.staleWhileRevalidateMs ?? 0);
  const load = createPersonalSpaceLoader({
    space: options.space,
    apiUrl,
    apiKey,
    fetchImpl: options.fetchImpl,
    timeoutMs: options.timeoutMs,
    cacheTtlMs,
    staleWhileRevalidateMs,
    now: options.now,
  });

  const applyCacheHeaders = (c: Context, cacheStatus: string) => {
    c.header('X-Space-Cache', cacheStatus);
    if (cacheTtlMs > 0) {
      const sMaxAge = Math.max(1, Math.floor(cacheTtlMs / 1000));
      const swr = Math.max(0, Math.floor(staleWhileRevalidateMs / 1000));
      c.header('Cache-Control', swr > 0 ? `public, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}` : `public, s-maxage=${sMaxAge}`);
    } else {
      c.header('Cache-Control', 'private, no-store');
    }
  };

  app.use('*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    await next();
  });

  app.onError((error, c) => {
    c.header('Cache-Control', 'private, no-store');
    if (error instanceof PersonalSpaceError) {
      const status = error.code === 'MISSING_KEY' ? 503 : 502;
      return c.html(renderStatusPage(error.code, siteOrigin), status);
    }
    return c.html(renderStatusPage('UNKNOWN', siteOrigin), 502);
  });

  app.get('/health', c => c.json({ ok: true, mode: 'single-tenant', configured: Boolean(options.space || apiKey.trim()) }));
  app.get('/api/health', c => c.json({ ok: true, mode: 'single-tenant', configured: Boolean(options.space || apiKey.trim()) }));
  registerBrandIconRoutes(app);

  const renderSpaceRoute = async (c: Context) => {
    const { space, cacheStatus } = await load();
    applyCacheHeaders(c, cacheStatus);
    const rawTab = c.req.query('tab') ?? '';
    const tab = rawTab === 'notes' ? 'blog' : ['me', 'blog', 'library'].includes(rawTab) ? rawTab : 'me';
    const content = tab === 'blog'
      ? BlogStream(space, {
          q: c.req.query('q'),
          time: c.req.query('time'),
          page: Number(c.req.query('page')) || 1,
          perPage: Number(c.req.query('perPage')) || 10,
          siteOrigin,
        })
      : tab === 'library'
        ? LibrarySection(space, { siteOrigin })
        : ProfileSection(space, { siteOrigin });
    return c.html(page(space, content, tab, siteOrigin));
  };

  app.get('/', renderSpaceRoute);
  app.get('/api/index', renderSpaceRoute);

  app.get('/posts/:id', async c => {
    const { space, cacheStatus } = await load();
    const id = c.req.param('id');
    const article = publicArticles(space).find(item => item.id === id || (item.slug && item.slug === id));
    if (!article) {
      c.header('Cache-Control', 'private, no-store');
      return c.html(renderStatusPage('NOT_FOUND', siteOrigin), 404);
    }
    applyCacheHeaders(c, cacheStatus);
    return c.html(page(space, renderArticle(article, space, true, siteOrigin), 'blog', siteOrigin, resolveRssArticleTitle(article, '随笔')));
  });

  app.get('/rss.xml', async c => {
    const { space, cacheStatus } = await load();
    applyCacheHeaders(c, cacheStatus);
    const origin = new URL(c.req.url).origin;
    const xml = (text = '') => escapeHtml(text).replace(/&#39;/g, '&apos;');
    const items = publicArticles(space).map(article => {
      const link = `${origin}/posts/${encodeURIComponent(article.id)}`;
      const date = new Date(article.publishedAt);
      const mode = normalizeDisplayMode(article.displayMode);
      const body = article.body ?? article.contentMarkdown ?? article.summary ?? '';
      const description = mode === 'title_only' ? '' : mode === 'full_text' ? body : article.summary ?? body.slice(0, 240);
      return `<item><title>${xml(resolveRssArticleTitle(article, '随笔'))}</title><link>${xml(link)}</link><guid>${xml(link)}</guid>${Number.isNaN(date.getTime()) ? '' : `<pubDate>${date.toUTCString()}</pubDate>`}<description>${xml(description)}</description></item>`;
    }).join('');
    return c.body(
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(space.user.displayName)}</title><link>${xml(origin)}</link><description>${xml(space.user.bio)}</description>${items}</channel></rss>`,
      200,
      { 'Content-Type': 'application/rss+xml; charset=utf-8' },
    );
  });

  return app;
}
