import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput, type HTMLSelectElement as HappySelect } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';
import { zhCN } from '../src/locales/zh-CN.js';
import { zhTW } from '../src/locales/zh-TW.js';
import { en } from '../src/locales/en.js';
import { ja } from '../src/locales/ja.js';
import { ko } from '../src/locales/ko.js';

function createFixture(opts?: { manyTags?: boolean; locale?: string }) {
  const dir = mkdtempSync('/tmp/opencode/cycle4-mob-poster-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  const study = app.store.studyFor('lin');
  const baseStates = study.states.slice(0, 6);
  const categories = ['game', 'screen', 'book', 'audio'] as const;
  const tagPool = ['冒险', '剪辑', '历史', '友情', '叙事', '城市', '声音', '家庭', '成长', '摄影'];

  baseStates.forEach((st, idx) => {
    st.category = categories[idx % categories.length];
    if (idx < 4) {
      const rating = (5 - idx) as 5 | 4 | 3 | 2;
      st.systemList = String(rating) as '5' | '4' | '3' | '2';
      st.rating = rating;
    } else if (idx === 4) {
      st.systemList = 'ready';
      st.rating = undefined;
    } else {
      st.systemList = 'archive';
      st.rating = 5;
    }
    st.tags = opts?.manyTags
      ? tagPool.slice(idx, idx + 4)
      : idx < 2
        ? ['叙事', '雨夜']
        : [];
  });

  // Mark one ranked work as NSFW with an external non-proxyable cover
  const nsfwWork = app.store.state.works[baseStates[1].workId];
  if (nsfwWork) {
    nsfwWork.isNsfw = true;
    nsfwWork.coverUrl = 'https://img.doubanio.com/view/subject/l/public/nsfw-poster-test.jpg';
  }

  study.states = baseStates;
  study.topics = [
    {
      id: 'topic-city',
      title: '城市与路线',
      description: '城市漫游记录',
      tierLabels: {},
      items: [
        { workId: baseStates[0].workId, workTitle: baseStates[0].workTitle, category: baseStates[0].category, globalRating: 5, topicScore: 5, contextNote: '' },
        { workId: baseStates[1].workId, workTitle: baseStates[1].workTitle, category: baseStates[1].category, globalRating: 4, topicScore: 4, contextNote: '' },
        // Archived item included in topic to verify eligible option count excludes archive
        { workId: baseStates[5].workId, workTitle: baseStates[5].workTitle, category: baseStates[5].category, globalRating: 5, topicScore: 5, contextNote: '' },
      ],
    },
  ];

  const reqHeaders = opts?.locale ? { cookie: `tp_hl=${opts.locale}` } : undefined;
  return {
    app,
    baseStates,
    reqHeaders,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

function parseDoc(html: string, url: string) {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Cycle 4 P1: Mobile Library Filter single-scroll + tag search above tags', () => {
  it('enforces single-scroll mobile glass popover CSS while preserving PC tag scroll fade', () => {
    expect(GLOBAL_STUDY_CSS).toContain('.pn-filter-popover.tp-mob-filter-popover.is-open');
    expect(GLOBAL_STUDY_CSS).toContain('flex-direction: column;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-mob-filter-popover > .pn-filter-popover-head');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-mob-filter-popover > .pn-filter-body');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-mob-filter-popover .pn-tag-pills-wrap');
    expect(GLOBAL_STUDY_CSS).toContain('max-height: none;');
    expect(GLOBAL_STUDY_CSS).toContain('overflow-y: visible;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-tag-pills-wrap.has-scroll-bottom');
  });

  it('places tag search above tag pills when >= 6 tags, omits it when < 6, avoids duplicate panels, and filters/resets cleanly', async () => {
    const few = createFixture({ manyTags: false });
    try {
      const html = await (await few.app.request('/@lin?tab=library')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/@lin?tab=library');
      try {
        expect(doc.querySelectorAll('#pn-mob-lib-filter-popover')).toHaveLength(1);
        const pop = doc.getElementById('pn-mob-lib-filter-popover') as unknown as HappyElement;
        expect(pop.getAttribute('tabindex')).toBe('-1');
        expect(pop.querySelector('[data-mob-filter-tags-sec]')).not.toBeNull();
        expect(pop.querySelector('[data-mob-filter-tag-input]')).toBeNull();
      } finally {
        await close();
      }
    } finally {
      few.cleanup();
    }

    const many = createFixture({ manyTags: true, locale: 'en' });
    try {
      const html = await (await many.app.request('/@lin?tab=library', { headers: many.reqHeaders })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin?tab=library');
      try {
        expect(doc.querySelectorAll('#pn-mob-lib-filter-popover')).toHaveLength(1);
        const pop = doc.getElementById('pn-mob-lib-filter-popover') as unknown as HappyElement;
        const tagsSec = pop.querySelector('[data-mob-filter-tags-sec]') as unknown as HappyElement;
        const children = Array.from(tagsSec.children);
        const inputIdx = children.findIndex((el) => el.hasAttribute('data-mob-filter-tag-input'));
        const pillsIdx = children.findIndex((el) => el.classList.contains('pn-tag-pills-wrap'));
        expect(inputIdx).toBeGreaterThan(0);
        expect(pillsIdx).toBeGreaterThan(inputIdx);

        // Open, type tag search, verify pill filtering and header summary/Reset stay synced
        const toggle = doc.querySelector('[data-mob-lib-filter-toggle]') as unknown as HappyElement;
        toggle.click();
        expect(pop.classList.contains('is-open')).toBe(true);
        const tagInput = pop.querySelector('[data-mob-filter-tag-input]') as unknown as HappyInput;
        tagInput.value = '家庭';
        tagInput.dispatchEvent(new win.Event('input', { bubbles: true }));
        const visibleTags = Array.from(pop.querySelectorAll('[data-mob-filter-tag]')).filter((el) => !el.hasAttribute('hidden'));
        expect(visibleTags.map((el) => el.getAttribute('data-mob-filter-tag'))).toEqual(['家庭']);
        const resetBtn = pop.querySelector('[data-mob-filter-reset]') as unknown as HappyElement & { disabled: boolean };
        expect(resetBtn.disabled).toBe(false);

        // Reset restores all tags and clears input
        resetBtn.click();
        expect(tagInput.value).toBe('');
        expect(resetBtn.disabled).toBe(true);
        const restoredTags = Array.from(pop.querySelectorAll('[data-mob-filter-tag]')).filter((el) => !el.hasAttribute('hidden'));
        expect(restoredTags.length).toBeGreaterThanOrEqual(6);

        // Escape closes popover and keeps Posts unaffected
        doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(pop.classList.contains('is-open')).toBe(false);
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
      } finally {
        await close();
      }
    } finally {
      many.cleanup();
    }
  });
});

describe('Cycle 4 P1: Poster Studio ranked-only eligibility label across locales & client filter state', () => {
  it('provides plain ranked-only poster count labels across all 5 locales with zero emojis or forbidden terms', () => {
    const dicts = [
      ['zh-CN', zhCN, '54 部已评价作品', '1 部已评价作品'],
      ['zh-TW', zhTW, '54 部已評價作品', '1 部已評價作品'],
      ['en', en, '54 ranked works', '1 ranked work'],
      ['ja', ja, '評価済み 54 作品', '評価済み 1 作品'],
      ['ko', ko, '평가한 작품 54편', '평가한 작품 1편'],
    ] as const;
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const [, dict, exp54, exp1] of dicts) {
      expect(dict['poster.rankedCount'].replace('{count}', '54')).toBe(exp54);
      expect(dict['poster.rankedCountOne'].replace('{count}', '1')).toBe(exp1);
      expect(emojiRe.test(dict['poster.rankedCount'])).toBe(false);
      expect(emojiRe.test(dict['poster.rankedCountOne'])).toBe(false);
    }
  });

  it('shows ranked-only count on SSR and stays consistent across presets, tier toggles, category, NSFW exclude, and scope', async () => {
    const fixture = createFixture({ locale: 'en' });
    try {
      const html = await (await fixture.app.request('/@lin/poster', { headers: fixture.reqHeaders })).text();
      // Preserve NSFW no-proxy invariant
      expect(html).not.toContain('/api/proxy/image?url=https%3A%2F%2Fimg.doubanio.com%2Fview%2Fsubject%2Fl%2Fpublic%2Fnsfw-poster-test.jpg');

      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/poster');
      try {
        const label = doc.querySelector('[data-share-total-label]') as unknown as HappyElement;
        const countEl = doc.querySelector('[data-share-total-count]') as unknown as HappyElement;
        // 4 ranked (tiers 5,4,3,2), 1 unrated (ready, excluded), 1 archive (excluded)
        expect(label.textContent?.trim()).toBe('4 ranked works');
        expect(countEl.textContent?.trim()).toBe('4');
        // Topic option count excludes archived work (2 eligible, not 3)
        const topicOpt = doc.querySelector('[data-poster-scope] option[value="topic-city"]') as unknown as HappyElement;
        expect(topicOpt.textContent?.trim()).toBe('城市与路线 (2)');

        // Top 2 tiers -> 2 ranked works
        (doc.querySelector('[data-poster-tier-preset="top2"]') as unknown as HappyElement).click();
        expect(label.textContent?.trim()).toBe('2 ranked works');
        expect(doc.querySelector('[data-share-total-count]')?.textContent?.trim()).toBe('2');

        // Exclude NSFW while on Top 2 tiers (tier 4 item is NSFW) -> singular "1 ranked work"
        (doc.querySelector('[data-poster-nsfw-mode="exclude"]') as unknown as HappyElement).click();
        expect(label.textContent?.trim()).toBe('1 ranked work');
        expect(doc.querySelector('[data-share-total-count]')?.textContent?.trim()).toBe('1');
        expect(doc.querySelector('.np-share-item')).toBeNull();
        expect(doc.querySelector('[data-poster-canvas]')?.getAttribute('data-poster-rendered-nsfw-count')).toBe('0');

        // Turn off Tier 5 -> 0 ranked works
        (doc.querySelector('[data-poster-tier-toggle="5"]') as unknown as HappyElement).click();
        expect(label.textContent?.trim()).toBe('0 ranked works');

        // Restore All tiers + Blur covers -> 4 ranked works
        (doc.querySelector('[data-poster-tier-preset="all"]') as unknown as HappyElement).click();
        (doc.querySelector('[data-poster-nsfw-mode="blur"]') as unknown as HappyElement).click();
        expect(label.textContent?.trim()).toBe('4 ranked works');
        expect(doc.querySelector('[data-poster-canvas]')?.getAttribute('data-poster-rendered-nsfw-blurred')).toBe('1');

        // Category filter = game -> 1 ranked work
        const catSel = doc.querySelector('[data-poster-cat]') as unknown as HappySelect;
        catSel.value = 'game';
        catSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        expect(label.textContent?.trim()).toBe('1 ranked work');

        // Scope = topic-city, Category = all -> 2 ranked works
        catSel.value = 'all';
        catSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        const scopeSel = doc.querySelector('[data-poster-scope]') as unknown as HappySelect;
        scopeSel.value = 'topic-city';
        scopeSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        expect(label.textContent?.trim()).toBe('2 ranked works');
      } finally {
        await close();
      }

      // Verify zh-CN SSR rendering
      const zhHtml = await (await fixture.app.request('/@lin/poster', { headers: { cookie: 'tp_hl=zh-CN' } })).text();
      const zh = parseDoc(zhHtml, 'http://localhost/@lin/poster');
      try {
        expect(zh.doc.querySelector('[data-share-total-label]')?.textContent?.trim()).toBe('4 部已评价作品');
      } finally {
        await zh.close();
      }
    } finally {
      fixture.cleanup();
    }
  });
});
