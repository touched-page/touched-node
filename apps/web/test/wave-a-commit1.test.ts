import { describe, expect, it } from 'vitest';
import { parseHTML } from 'linkedom';
import { createWebApp, GLOBAL_STUDY_CSS, renderClientSourceBadgeHelpers, renderSourceBadgeSvg } from '../src/index.js';
import { MONOGRAM_STROKE_GLYPHS } from '../src/utils/source-badge-glyphs.js';
import { translate } from '../src/locales/index.js';

function withHtmlDoc(html: string, fn: (doc: Document) => void) {
  fn(parseHTML(html).document);
}

describe('Wave A Commit 1 — Source Badges, Pure Lock Private Badges & Work-Edit Remove Right-Align', () => {
  it('covers A-Z, 0-9, ., + in VN-style rounded stroke glyphs and keeps SSR/client badge output identical', () => {
    const requiredChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.+';
    for (const ch of requiredChars) {
      expect(MONOGRAM_STROKE_GLYPHS[ch], `missing glyph for ${ch}`).toBeDefined();
      expect(MONOGRAM_STROKE_GLYPHS[ch].w).toBeGreaterThan(0);
      expect(MONOGRAM_STROKE_GLYPHS[ch].d.length).toBeGreaterThan(4);
    }

    const helperCode = renderClientSourceBadgeHelpers();
    const renderClient = new Function(`${helperCode}; return renderSourceBadgeSvgClient;`)() as (raw: unknown) => string;

    const samples = [
      { label: 'STM', bg: '#132E53', fg: '#FFFFFF', icon: 'steam' },
      { label: 'SP', bg: '#1DB954', fg: '#FFFFFF', icon: 'spotify' },
      { label: 'BL', bg: '#FB7299', fg: '#FFFFFF', icon: 'bilibili' },
      { label: 'DB', bg: '#007722', fg: '#FFFFFF', icon: 'douban' },
      { label: 'ES', bg: '#1E293B', fg: '#FFFFFF', icon: 'game' },
      { label: 'DL', bg: '#052A83', fg: '#FFFFFF', icon: 'game' },
      { label: 'MAL', bg: '#2E51A2', fg: '#FFFFFF', icon: 'film' },
      { label: 'GOG', bg: '#5C2D91', fg: '#FFFFFF', icon: 'game' },
      { label: 'A.1', bg: '#1F2937', fg: '#F8FAFC', icon: 'book' },
      { label: '9+', bg: '#1F2937', fg: '#F8FAFC', icon: 'music' },
    ];

    for (const badge of samples) {
      const ssr = renderSourceBadgeSvg(badge);
      const client = renderClient(badge);
      expect(ssr, `SSR should never emit <text> for ${badge.label}`).not.toContain('<text');
      expect(client, `Client should never emit <text> for ${badge.label}`).not.toContain('<text');
      expect(client).toBe(ssr);
    }
  });

  it('uses concise public/private visibility labels across all 5 locales and renders pure lock badges without visible text', async () => {
    expect([translate('zh-CN', 'public'), translate('zh-CN', 'private')]).toEqual(['公开', '私密']);
    expect([translate('zh-TW', 'public'), translate('zh-TW', 'private')]).toEqual(['公開', '私密']);
    expect([translate('en', 'public'), translate('en', 'private')]).toEqual(['Public', 'Private']);
    expect([translate('ja', 'public'), translate('ja', 'private')]).toEqual(['公開', '非公開']);
    expect([translate('ko', 'public'), translate('ko', 'private')]).toEqual(['공개', '비공개']);

    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    // Mark an existing work private so mobile card, timeline, and archive badges render
    const editRes = await app.request('/@lin/works/frieren/edit', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        rating: '5',
        placement: 'library',
        visibility: 'private',
        note: '私密评价测试',
      }).toString(),
    });
    expect(editRes.status).toBe(303);

    const libHtml = await (await app.request('/@lin?tab=library')).text();
    await withHtmlDoc(libHtml, doc => {
      const privBadge = doc.querySelector('[data-mob-card-work="frieren"] [data-work-visibility="private"]');
      expect(privBadge).not.toBeNull();
      expect(privBadge?.getAttribute('aria-label')).toBe('私密');
      expect(privBadge?.querySelector('.sr-only')?.textContent).toBe('私密');
      expect(privBadge?.querySelectorAll('span:not(.sr-only)')).toHaveLength(0);
    });

    const editPageHtml = await (await app.request('/@lin/works/frieren/edit')).text();
    await withHtmlDoc(editPageHtml, doc => {
      const visLabels = Array.from(doc.querySelectorAll('[data-work-edit-visibility] .pn-tier-choice span')).map(el => el.textContent?.trim());
      expect(visLabels).toEqual(['公开', '私密']);
      expect(doc.querySelector('[data-work-edit-footer] [data-delete-work-btn]')).not.toBeNull();
    });

    // Right-aligned work-edit footer on desktop & mobile
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-footer {\n    position: static; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-footer .pn-delete-work-btn {\n      margin: 0 0 0 auto;');
  });
});
