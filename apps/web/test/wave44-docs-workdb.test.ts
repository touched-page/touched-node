import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { DOCS_WORKDB_MESSAGES } from '../src/locales/docs-workdb.js';

const EMOJI_RE = /\p{Extended_Pictographic}/u;

const FORBIDDEN_COPY_RE =
  /log2|quorum|tier\s*[12]|user_work_states|source_refs|work_revisions|2\/3|66\.7%|50%|3\s*部作品|3\s*件作品|3\s*works|3\s*편|\bhmac\b|\bslug\b|\bsql\b|\bdatabase\b|\bapi\b|\bpx\b|\brem\b|\bwave\b|nsfw\s*proxy|og:image|书房|書房/iu;

const EXPECTED_TITLES: Array<[keyof typeof DOCS_WORKDB_MESSAGES, string]> = [
  ['zh-CN', '社区如何共同维护作品库'],
  ['zh-TW', '社群如何共同維護作品庫'],
  ['en', 'How the Community Curates the Catalog'],
  ['ja', 'コミュニティで作品カタログを共同管理する仕組み'],
  ['ko', '커뮤니티가 작품 카탈로그를 함께 관리하는 방법'],
];

describe('Wave 44 Outcome 3 — Plain-Language /docs/community-workdb Guide', () => {
  it('enforces copy red lines across all 5 locale message dictionaries', () => {
    for (const [locale, messages] of Object.entries(DOCS_WORKDB_MESSAGES)) {
      for (const [key, value] of Object.entries(messages)) {
        expect(EMOJI_RE.test(value), `${locale}:${key} contains emoji`).toBe(false);
        expect(FORBIDDEN_COPY_RE.test(value), `${locale}:${key} matched forbidden jargon: ${value}`).toBe(false);
      }
    }
  });

  it('serves GET /docs/community-workdb across all 5 locales for guests and signed-in users without adding global nav items', async () => {
    for (const defaultUserHandle of [null, 'lin'] as const) {
      const app = createWebApp({ defaultUserHandle, allowLiveFetch: false });
      for (const [hl, expectedTitle] of EXPECTED_TITLES) {
        const res = await app.request(`/docs/community-workdb?hl=${hl}`, {
          headers: { accept: 'text/html' },
        });
        expect(res.status, `status for ${defaultUserHandle ?? 'guest'} (${hl})`).toBe(200);
        const html = await res.text();
        const win = new Window({ url: `https://touched.page/docs/community-workdb?hl=${hl}` });
        try {
          win.document.write(html);
          const doc = win.document;

          const shell = doc.querySelector('.tp-guidelines-shell[data-docs-workdb-page]');
          expect(shell, `missing [data-docs-workdb-page] for ${hl}`).not.toBeNull();

          const h1 = shell!.querySelector('h1.tp-guidelines-title');
          expect(h1?.textContent?.trim()).toBe(expectedTitle);
          expect(shell!.querySelector('p.tp-guidelines-lead')?.textContent?.trim().length).toBeGreaterThan(10);

          const backToDiscover = shell!.querySelector('.tp-guidelines-topbar a.tp-guidelines-back[href="/"]');
          const toGuidelines = shell!.querySelector('.tp-guidelines-topbar a.tp-guidelines-back[href="/guidelines"]');
          expect(backToDiscover).not.toBeNull();
          expect(toGuidelines).not.toBeNull();
          expect(backToDiscover!.querySelector('svg[stroke="currentColor"]')).not.toBeNull();
          expect(toGuidelines!.querySelector('svg[stroke="currentColor"]')).not.toBeNull();

          const card = shell!.querySelector('article.tp-guidelines-card');
          expect(card).not.toBeNull();
          const sections = [...card!.querySelectorAll('section.tp-guidelines-section')];
          expect(sections.length).toBe(4);
          expect(sections.map(s => s.getAttribute('id'))).toEqual([
            'personal-edits',
            'shared-accuracy',
            'multi-platform',
            'safe-split',
          ]);
          for (const sec of sections) {
            expect(sec.querySelector('h2.tp-guidelines-sec-title')?.textContent?.trim().length).toBeGreaterThan(2);
            expect(sec.querySelectorAll('ul.tp-guidelines-list > li').length).toBe(3);
          }

          const linkRow = card!.querySelector('.tp-guidelines-contact-row[data-docs-workdb-links]');
          expect(linkRow).not.toBeNull();
          expect(linkRow!.querySelector('a.tp-guidelines-contact-email[href="/guidelines"]')).not.toBeNull();
          expect(linkRow!.querySelector('a.tp-guidelines-contact-email[href="/guidelines#publish-unlock"]')).not.toBeNull();
          const docsExtLink = linkRow!.querySelector('a.tp-guidelines-contact-email[href="/docs"]');
          expect(docsExtLink).not.toBeNull();
          expect(docsExtLink!.getAttribute('target')).toBe('_blank');
          expect(docsExtLink!.getAttribute('rel')).toBe('noopener noreferrer');

          const pageText = shell!.textContent || '';
          expect(EMOJI_RE.test(pageText), `page text has emoji (${hl})`).toBe(false);
          expect(FORBIDDEN_COPY_RE.test(pageText), `page text matched forbidden pattern (${hl})`).toBe(false);

          // Ensure no new top-level header nav items were introduced
          const headerTabs = [...doc.querySelectorAll('.site-header .header-space-tabs .np-tab-trigger')];
          if (defaultUserHandle === null) {
            expect(headerTabs.length).toBe(0);
          } else {
            expect(headerTabs.map(el => el.getAttribute('data-np-tab-btn'))).toEqual(['me', 'blog', 'library']);
          }
          expect(doc.querySelector('.site-header a[href="/docs/community-workdb"]')).toBeNull();
          expect(doc.querySelector('.site-header a[href="/docs/workdb"]')).toBeNull();
        } finally {
          await win.happyDOM.close();
        }
      }
    }
  });

  it('redirects GET /docs/workdb 302 to /docs/community-workdb', async () => {
    for (const defaultUserHandle of [null, 'lin'] as const) {
      const app = createWebApp({ defaultUserHandle, allowLiveFetch: false });
      const res = await app.request('/docs/workdb', { redirect: 'manual' });
      expect(res.status).toBe(302);
      expect(res.headers.get('location')).toBe('/docs/community-workdb');
    }
  });

  it('renders [data-guidelines-workdb-guide-link] inside #publish-unlock on GET /guidelines across all 5 locales', async () => {
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    for (const [hl] of EXPECTED_TITLES) {
      const res = await app.request(`/guidelines?hl=${hl}`, { headers: { accept: 'text/html' } });
      expect(res.status).toBe(200);
      const html = await res.text();
      const win = new Window({ url: `https://touched.page/guidelines?hl=${hl}` });
      try {
        win.document.write(html);
        const unlockSec = win.document.querySelector('#publish-unlock');
        expect(unlockSec, `missing #publish-unlock (${hl})`).not.toBeNull();
        expect(unlockSec!.querySelector('h2#gl-sec-publish-unlock')).not.toBeNull();
        const guideLink = unlockSec!.querySelector('p.tp-guidelines-note > a.tp-guidelines-contact-email[data-guidelines-workdb-guide-link]');
        expect(guideLink, `missing cross-link on /guidelines (${hl})`).not.toBeNull();
        expect(guideLink!.getAttribute('href')).toBe('/docs/community-workdb');
        expect(EMOJI_RE.test(guideLink!.textContent || '')).toBe(false);
      } finally {
        await win.happyDOM.close();
      }
    }
  });

  it('preserves 302 redirects for /docs, /docs/guide/protocol, /docs/guide/supported-sites, and unsafe subpaths', async () => {
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });

    const rootZh = await app.request('/docs?hl=zh-CN', { redirect: 'manual' });
    expect(rootZh.status).toBe(302);
    expect(rootZh.headers.get('location')).toBe('https://touched-page.github.io/zh/');

    const rootEn = await app.request('/docs?hl=en', { redirect: 'manual' });
    expect(rootEn.status).toBe(302);
    expect(rootEn.headers.get('location')).toBe('https://touched-page.github.io/');

    const protoZh = await app.request('/docs/guide/protocol?hl=zh-CN', { redirect: 'manual' });
    expect(protoZh.status).toBe(302);
    expect(protoZh.headers.get('location')).toBe('https://touched-page.github.io/zh/guide/protocol');

    const sitesEn = await app.request('/docs/guide/supported-sites?hl=en', { redirect: 'manual' });
    expect(sitesEn.status).toBe(302);
    expect(sitesEn.headers.get('location')).toBe('https://touched-page.github.io/guide/supported-sites');

    const unsafe = await app.request('/docs/..%2F..%2Fevil?hl=en', { redirect: 'manual' });
    expect(unsafe.status).toBe(302);
    expect(unsafe.headers.get('location')).toBe('https://touched-page.github.io/');
  });
});
