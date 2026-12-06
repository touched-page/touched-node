import { escapeHtml } from '@touched/widgets';
import { t, withDisplayContext } from '../i18n.js';
import { isRobotsNoindexEnabled, ROBOTS_NOINDEX_META } from '../utils/robots.js';

export function renderOfflinePage(locale = 'zh-CN'): string {
  const safeLocale = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'].includes(locale) ? locale : 'zh-CN';
  const robotsTag = isRobotsNoindexEnabled() ? `\n  <meta name="robots" content="${ROBOTS_NOINDEX_META}" />` : '';
  return withDisplayContext({ locale: safeLocale }, () => {
    const title = t('pwa.offlineTitle');
    const heading = t('pwa.offlineHeading');
    const desc = t('pwa.offlineDesc');
    const reloadLabel = t('pwa.reloadBtn');
    return `<!DOCTYPE html>
<html lang="${safeLocale}" data-theme="dark" data-theme-mode="dark" style="color-scheme:dark;">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />${robotsTag}
  <meta name="color-scheme" content="dark" id="tp-color-scheme-meta" />
  <meta name="theme-color" content="#09090B" id="tp-theme-color-meta" />
  <title>${escapeHtml(title)} — touched.page</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <script>
    try {
      var saved = localStorage.getItem('tp-theme') || 'dark';
      var resolved = (saved === 'light' || saved === 'dark')
        ? saved
        : (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
      var scheme = resolved === 'light' ? 'only light' : 'dark';
      document.documentElement.setAttribute('data-theme', resolved);
      document.documentElement.setAttribute('data-theme-mode', ['system', 'dark', 'light'].includes(saved) ? saved : resolved);
      document.documentElement.style.colorScheme = scheme;
      var schemeMeta = document.getElementById('tp-color-scheme-meta');
      if (schemeMeta) schemeMeta.setAttribute('content', scheme);
      var meta = document.getElementById('tp-theme-color-meta');
      if (meta) meta.setAttribute('content', resolved === 'light' ? '#F4F5F8' : '#09090B');
    } catch (error) { console.warn('[touched.page] Offline theme init fallback:', error); }
  </script>
  <style>
    :root {
      color-scheme: dark;
      --tp-bg: #09090B;
      --tp-surface: linear-gradient(180deg, #17171C 0%, #121216 100%);
      --tp-ink: #F4F4F5;
      --tp-ink-secondary: #A1A1AA;
      --tp-border: rgba(255, 255, 255, 0.085);
      --tp-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.075), 0 14px 36px rgba(0, 0, 0, 0.48);
      --tp-font: "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "PingFang TC", "Hiragino Sans", "Pretendard", "Noto Sans SC", sans-serif;
    }
    html[data-theme="light"] {
      color-scheme: only light;
      --tp-bg: #F4F5F8;
      --tp-surface: rgba(255, 255, 255, 0.92);
      --tp-ink: #0F172A;
      --tp-ink-secondary: #475569;
      --tp-border: rgba(15, 23, 42, 0.1);
      --tp-shadow: 0 18px 40px -12px rgba(15, 23, 42, 0.14);
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
      background: var(--tp-bg);
      color: var(--tp-ink);
      font-family: var(--tp-font);
      -webkit-font-smoothing: antialiased;
    }
    @media (display-mode: standalone) {
      html, body { overscroll-behavior-y: contain; }
    }
    body {
      min-height: 100svh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: calc(1.5rem + env(safe-area-inset-top, 0px)) 1.25rem calc(1.5rem + env(safe-area-inset-bottom, 0px));
    }
    .tp-offline-card {
      width: 100%;
      max-width: 380px;
      padding: 2rem 1.75rem;
      border-radius: 18px;
      background: var(--tp-surface);
      border: 1px solid var(--tp-border);
      box-shadow: var(--tp-shadow);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 0.95rem;
    }
    .tp-offline-icon {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      display: block;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
    }
    .tp-offline-brand {
      font-size: 0.84rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--tp-ink-secondary);
    }
    .tp-offline-brand .dot { color: #F75B47; }
    h1 {
      margin: 0;
      font-size: 1.18rem;
      font-weight: 700;
      line-height: 1.35;
      color: var(--tp-ink);
    }
    p {
      margin: 0;
      font-size: 0.86rem;
      line-height: 1.6;
      color: var(--tp-ink-secondary);
    }
    .tp-offline-btn {
      margin-top: 0.4rem;
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.42rem;
      height: 36px;
      padding: 0 1.15rem;
      border-radius: 9px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: #2563EB;
      color: #FFFFFF;
      font-family: inherit;
      font-size: 0.84rem;
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .tp-offline-btn:hover { background: #1D4ED8; }
    .tp-offline-btn:focus-visible { outline: 2px solid #60A5FA; outline-offset: 2px; }
  </style>
</head>
<body>
  <main class="tp-offline-card" role="main">
    <img class="tp-offline-icon" src="/favicon.svg" width="56" height="56" alt="touched.page" />
    <span class="tp-offline-brand">touched<span class="dot">.</span>page</span>
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(desc)}</p>
    <button type="button" class="tp-offline-btn" data-offline-reload onclick="window.location.reload()">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
      <span>${escapeHtml(reloadLabel)}</span>
    </button>
  </main>
</body>
</html>`;
  });
}
