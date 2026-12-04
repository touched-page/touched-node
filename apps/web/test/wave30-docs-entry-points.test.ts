import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { resolveDocsRedirectTarget } from '../src/routes/guidelines.routes.js';

const EMOJI_RE = /\p{Extended_Pictographic}/u;

const EXPECTED_DOCS_LABELS: Array<[string, string]> = [
  ['zh-CN', '官网与文档'],
  ['zh-TW', '官網與文件'],
  ['en', 'Website & Docs'],
  ['ja', '公式サイト・ガイド'],
  ['ko', '공식 사이트 · 문서'],
];

const EXPECTED_SUPPORTED_SITES_LABELS: Array<[string, string]> = [
  ['zh-CN', '支持哪些站点？'],
  ['zh-TW', '支援哪些站點？'],
  ['en', 'Supported sites'],
  ['ja', '対応サイト一覧'],
  ['ko', '지원 사이트 목록'],
];

describe('Wave 30 — Clear Official Site & Supported-Sites Entry Points', () => {
  it('redirects /docs/guide/supported-sites cleanly by viewer locale', async () => {
    expect(resolveDocsRedirectTarget('zh-CN', '/docs/guide/supported-sites')).toBe(
      'https://touched-page.github.io/zh/guide/supported-sites',
    );
    expect(resolveDocsRedirectTarget('zh-TW', '/docs/guide/supported-sites')).toBe(
      'https://touched-page.github.io/zh/guide/supported-sites',
    );
    expect(resolveDocsRedirectTarget('en', '/docs/guide/supported-sites')).toBe(
      'https://touched-page.github.io/guide/supported-sites',
    );
    expect(resolveDocsRedirectTarget('ja', '/docs/guide/supported-sites')).toBe(
      'https://touched-page.github.io/guide/supported-sites',
    );
    expect(resolveDocsRedirectTarget('ko', '/docs/guide/supported-sites')).toBe(
      'https://touched-page.github.io/guide/supported-sites',
    );

    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const zhRes = await app.request('/docs/guide/supported-sites?hl=zh-CN', { redirect: 'manual' });
    expect(zhRes.status).toBe(302);
    expect(zhRes.headers.get('location')).toBe('https://touched-page.github.io/zh/guide/supported-sites');

    const twRes = await app.request('/docs/guide/supported-sites', {
      headers: { 'Accept-Language': 'zh-TW,zh;q=0.9' },
      redirect: 'manual',
    });
    expect(twRes.status).toBe(302);
    expect(twRes.headers.get('location')).toBe('https://touched-page.github.io/zh/guide/supported-sites');

    const enRes = await app.request('/docs/guide/supported-sites?hl=en', { redirect: 'manual' });
    expect(enRes.status).toBe(302);
    expect(enRes.headers.get('location')).toBe('https://touched-page.github.io/guide/supported-sites');

    const jaRes = await app.request('/docs/guide/supported-sites?hl=ja', { redirect: 'manual' });
    expect(jaRes.status).toBe(302);
    expect(jaRes.headers.get('location')).toBe('https://touched-page.github.io/guide/supported-sites');

    const koRes = await app.request('/docs/guide/supported-sites?hl=ko', { redirect: 'manual' });
    expect(koRes.status).toBe(302);
    expect(koRes.headers.get('location')).toBe('https://touched-page.github.io/guide/supported-sites');
  });

  it('renders data-header-docs-link inside top-right dropdown for signed-in users and guests across all 5 locales', async () => {
    for (const defaultUserHandle of ['lin', null] as const) {
      const app = createWebApp({ defaultUserHandle, allowLiveFetch: false });
      for (const [hl, expectedLabel] of EXPECTED_DOCS_LABELS) {
        const html = await (await app.request(`/?hl=${hl}`)).text();
        const win = new Window({ url: `https://touched.page/?hl=${hl}` });
        try {
          win.document.write(html);
          const dropdown = win.document.querySelector('[data-header-dropdown] .header-dropdown-menu');
          expect(dropdown, `missing dropdown for ${defaultUserHandle ?? 'guest'} (${hl})`).not.toBeNull();

          const docsLink = dropdown!.querySelector('a[data-header-docs-link]');
          expect(docsLink, `missing data-header-docs-link for ${defaultUserHandle ?? 'guest'} (${hl})`).not.toBeNull();
          expect(docsLink!.getAttribute('href')).toBe('/docs');
          expect(docsLink!.getAttribute('target')).toBe('_blank');
          expect(docsLink!.getAttribute('rel')).toBe('noopener noreferrer');
          expect(docsLink!.querySelector('.dropdown-item-left svg')).not.toBeNull();
          const docsLabelText = docsLink!.querySelector('.dropdown-item-left span')?.textContent?.trim() || '';
          expect(docsLabelText).toBe(expectedLabel);
          expect(EMOJI_RE.test(docsLabelText)).toBe(false);

          const footerLink = win.document.querySelector('[data-site-footer] a[data-footer-docs-link]');
          expect(footerLink, `missing footer docs link (${hl})`).not.toBeNull();
          expect(footerLink!.getAttribute('href')).toBe('/docs');
          expect(footerLink!.textContent?.trim()).toBe(expectedLabel);
          expect(EMOJI_RE.test(footerLink!.textContent || '')).toBe(false);
        } finally {
          await win.happyDOM.close();
        }
      }
    }
  });

  it('renders subtle data-supported-sites-link on /works/search for signed-in users and guests across all 5 locales', async () => {
    for (const defaultUserHandle of ['lin', null] as const) {
      const app = createWebApp({ defaultUserHandle, allowLiveFetch: false });
      for (const [hl, expectedLabel] of EXPECTED_SUPPORTED_SITES_LABELS) {
        const html = await (
          await app.request(`/works/search?hl=${hl}`, { headers: { accept: 'text/html' } })
        ).text();
        const win = new Window({ url: `https://touched.page/works/search?hl=${hl}` });
        try {
          win.document.write(html);
          const link = win.document.querySelector('[data-works-search-form] a[data-supported-sites-link]');
          expect(link, `missing data-supported-sites-link for ${defaultUserHandle ?? 'guest'} (${hl})`).not.toBeNull();
          expect(link!.getAttribute('href')).toBe('/docs/guide/supported-sites');
          expect(link!.getAttribute('target')).toBe('_blank');
          expect(link!.getAttribute('rel')).toBe('noopener noreferrer');
          expect(link!.textContent?.trim()).toBe(expectedLabel);
          expect(EMOJI_RE.test(link!.textContent || '')).toBe(false);
        } finally {
          await win.happyDOM.close();
        }
      }
    }
  });

  it('uses updated localized Website & Docs labels in mobile /settings About row across all 5 locales', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    for (const [hl, expectedLabel] of EXPECTED_DOCS_LABELS) {
      const html = await (await app.request(`/settings?hl=${hl}`)).text();
      const win = new Window({ url: `https://touched.page/settings?hl=${hl}` });
      try {
        win.document.write(html);
        const mobDocs = win.document.querySelector('[data-settings-mob-docs]');
        expect(mobDocs, `missing mobile settings docs row (${hl})`).not.toBeNull();
        expect(mobDocs!.getAttribute('href')).toBe('/docs');
        expect(mobDocs!.querySelector('.tp-settings-mob-row-title')?.textContent?.trim()).toBe(expectedLabel);
      } finally {
        await win.happyDOM.close();
      }
    }
  });
});
