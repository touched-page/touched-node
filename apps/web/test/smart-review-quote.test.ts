import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import {
  createWebApp,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
  splitReviewQuoteAndBody,
  weightedTextLength,
} from '../src/index.js';

function createDom(html: string, url = 'http://localhost/@lin?tab=library') {
  const win = new Window({ url });
  win.document.write(html);
  win.document.close();
  return win;
}

describe('Smart pull-quote split & expandable review display', () => {
  it('handles Case A (short 1-line), Case B (quote + multi-para body), and Case C (overlong single line / emoji surrogate safety)', () => {
    // Case A: short 1-line (exact boundary 99 CJK & 198 ASCII)
    const exact99 = '书'.repeat(99);
    expect(splitReviewQuoteAndBody(exact99)).toEqual({
      quote: exact99,
      quoteTruncated: false,
      body: '',
      isLongSinglePara: false,
    });
    const exact198 = 'a'.repeat(198);
    expect(splitReviewQuoteAndBody(exact198)).toEqual({
      quote: exact198,
      quoteTruncated: false,
      body: '',
      isLongSinglePara: false,
    });

    // Case B: short first line + CRLF / blank lines + multi-paragraph body
    const multi = '  一声迟到的告别，让整个冬天慢了下来。\r\n\r\n第一段详细感受。\r\n\r\n第二段余韵。  ';
    expect(splitReviewQuoteAndBody(multi)).toEqual({
      quote: '一声迟到的告别，让整个冬天慢了下来。',
      quoteTruncated: false,
      body: '第一段详细感受。\n\n第二段余韵。',
      isLongSinglePara: false,
    });

    // Case C1: overlong single paragraph with emoji surrogate pairs
    const emojiLong = `${'星'.repeat(97)}🎮${'海'.repeat(40)}`;
    const resC1 = splitReviewQuoteAndBody(emojiLong);
    expect(resC1.quoteTruncated).toBe(true);
    expect(resC1.isLongSinglePara).toBe(true);
    expect(resC1.quote.endsWith('…')).toBe(true);
    expect(weightedTextLength(resC1.quote)).toBeLessThanOrEqual(REVIEW_QUOTE_MAX_WEIGHT);
    expect(resC1.quote).toContain('🎮');
    expect(resC1.body).toBe(emojiLong);

    // Case C2: overlong first line + second paragraph
    const overlongMulti = `${'长'.repeat(110)}\n\n第二段补充文字。`;
    const resC2 = splitReviewQuoteAndBody(overlongMulti);
    expect(resC2.quoteTruncated).toBe(true);
    expect(resC2.isLongSinglePara).toBe(false);
    expect(weightedTextLength(resC2.quote)).toBeLessThanOrEqual(REVIEW_QUOTE_MAX_WEIGHT);
    expect(resC2.body).toBe(overlongMulti);
  });

  it('syncs #pn-stage-note and expandable #pn-stage-note-body dynamically when switching works in Library', async () => {
    const app = createWebApp({ enableDemoAuth: true, allowLiveFetch: false });
    const lin = app.store.studyFor('lin');
    const [s0, s1, s2] = lin.states;
    const shortLine = '在废墟与宿醉中拼凑灵魂的侦探诗篇。';
    const multilineLead = '勇者死后的漫长旅途，把离别酿成了温柔的日常。';
    const multilineBody = [
      '第一段：真正动人的地方不在于打倒魔王，而在于十年之后再回头看见那些当时忽略的细节。',
      '第二段：配乐与留白共同构成了缓慢流逝的时间感，每一帧都在温柔地提醒我们珍惜同行的人。',
      '第三段：重温第二遍时，甚至能在前半段最平静的对话里听出结局的回响，后劲绵长无比。',
      '第四段：哪怕在多年以后翻开这部作品，依然会想起窗外飘雪的那个夜晚与未说完的告别。',
    ].join('\n\n');
    const overlongSingle =
      '这段评价刻意写成一个没有换行的超长自然段，用来验证当首行超过九十九个中文字符时，顶部大号衬线金句区域会自动在视觉宽度一百九十八以内优雅截断并加上省略号，同时下方正文区完整保留每一个字，并且支持一键展开全文与收起，绝对不会因为长评把整张右侧舞台或瀑布流卡片撑爆。' +
      '补充细节：无论是暗色蓝玻璃主题还是浅色纸张主题，排版层次都保持克制、舒适、耐读，同时保留了完整的阅读体验。';

    s0.summaryNote = shortLine;
    s1.summaryNote = `${multilineLead}\n\n${multilineBody}`;
    s2.summaryNote = overlongSingle;

    const html = await (
      await app.request(`/@lin?tab=library&work=${encodeURIComponent(s1.workId)}`, {
        headers: { cookie: 'tp_session_user=lin' },
      })
    ).text();
    const win = createDom(html, `http://localhost/@lin?tab=library&work=${encodeURIComponent(s1.workId)}`);
    try {
      const doc = win.document;
      const quoteEl = doc.getElementById('pn-stage-note')!;
      const bodyWrap = doc.getElementById('pn-stage-note-body-wrap')!;
      const bodyEl = doc.getElementById('pn-stage-note-body')!;
      const expandBtn = bodyWrap.querySelector<HTMLButtonElement>('[data-review-expand-btn]')!;

      // Initial render: Case B (multiline)
      expect(quoteEl.textContent?.trim()).toBe(multilineLead);
      expect(bodyWrap.hidden).toBe(false);
      expect(Array.from(bodyEl.querySelectorAll('.tp-review-p')).map(p => p.textContent?.trim())).toEqual(
        multilineBody.split('\n\n'),
      );
      expect(bodyEl.classList.contains('is-clamped')).toBe(true);
      expect(expandBtn.hidden).toBe(false);
      expect(expandBtn.textContent?.trim()).toBe('展开全文');

      // Expand & collapse on stage
      expandBtn.click();
      expect(expandBtn.getAttribute('aria-expanded')).toBe('true');
      expect(bodyEl.classList.contains('is-clamped')).toBe(false);
      expect(expandBtn.textContent?.trim()).toBe('收起');
      expandBtn.click();
      expect(expandBtn.getAttribute('aria-expanded')).toBe('false');
      expect(bodyEl.classList.contains('is-clamped')).toBe(true);
      expect(expandBtn.textContent?.trim()).toBe('展开全文');

      // Switch sidebar to Case A (short 1-line) -> body hidden
      const btn0 = doc.querySelector<HTMLButtonElement>(`[data-pn-work-select="${s0.workId}"]`)!;
      btn0.click();
      expect(quoteEl.textContent?.trim()).toBe(shortLine);
      expect(bodyWrap.hidden).toBe(true);

      // Switch sidebar to Case C (overlong single para) -> truncated quote + full expandable body
      const btn2 = doc.querySelector<HTMLButtonElement>(`[data-pn-work-select="${s2.workId}"]`)!;
      btn2.click();
      expect(quoteEl.textContent?.trim().endsWith('…')).toBe(true);
      expect(weightedTextLength(quoteEl.textContent || '')).toBeLessThanOrEqual(REVIEW_QUOTE_MAX_WEIGHT);
      expect(bodyWrap.hidden).toBe(false);
      expect(bodyEl.textContent?.trim()).toBe(overlongSingle);
      expect(bodyEl.classList.contains('is-clamped')).toBe(true);
      expect(expandBtn.hidden).toBe(false);
    } finally {
      win.close();
    }
  });

  it('renders smart quote + expandable body on /works/:id cards & keeps hero quote under 100 CJK across 5 locales', async () => {
    const app = createWebApp({ enableDemoAuth: true, allowLiveFetch: false });
    const lin = app.store.studyFor('lin');
    const target = lin.states[0];
    const longSingle =
      '这是作品页超长评价测试，第一行直接超过九十九个中文字符，确保作品页顶部的英雄区大号金句不会把版面撑爆，同时下方评价卡片默认以精炼引文折叠展示，点击展开全文即可顺滑阅读全部内容与每一处细节。' +
      '继续补充第二句和第三句思考，验证卡片展开后完整展示所有文字且不会出现重复首句。';
    target.summaryNote = longSingle;

    const expandLabels: Record<string, [string, string]> = {
      'zh-CN': ['展开全文', '收起'],
      'zh-TW': ['展開全文', '收起'],
      ja: ['全文を読む', '折りたたむ'],
      ko: ['전체 보기', '접기'],
      en: ['Read more', 'Show less'],
    };

    for (const [hl, [expandTxt, collapseTxt]] of Object.entries(expandLabels)) {
      const res = await app.request(`/works/${encodeURIComponent(target.workId)}?sort=latest&hl=${hl}`);
      expect(res.status).toBe(200);
      const html = await res.text();
      const win = createDom(html, `http://localhost/works/${encodeURIComponent(target.workId)}?sort=latest&hl=${hl}`);
      try {
        const heroQuote = win.document.querySelector('.emby-hero-stage .pn-editorial-quote')?.textContent?.trim() || '';
        expect(heroQuote.endsWith('…')).toBe(true);
        expect(weightedTextLength(heroQuote)).toBeLessThanOrEqual(REVIEW_QUOTE_MAX_WEIGHT);

        const cardWrap = win.document.querySelector('[data-impressions-list] [data-review-expand-root]')!;
        const expandBtn = cardWrap.querySelector<HTMLButtonElement>('[data-review-expand]')!;
        const bodyEl = cardWrap.querySelector<HTMLElement>('[data-review-body]')!;
        expect(expandBtn.textContent?.trim()).toBe(expandTxt);
        expect(bodyEl.textContent?.trim()).toBe(longSingle);
        expect(cardWrap.classList.contains('is-expanded')).toBe(false);

        expandBtn.click();
        expect(cardWrap.classList.contains('is-expanded')).toBe(true);
        expect(expandBtn.getAttribute('aria-expanded')).toBe('true');
        expect(expandBtn.textContent?.trim()).toBe(collapseTxt);
      } finally {
        win.close();
      }
    }
  });

  it('shows non-blocking over-99 quote hint in Work Editor and only blocks save above 1000 CJK / 2000 ASCII', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const targetWorkId = app.store.studyFor('lin').states[0].workId;
    const res = await app.request(`/@lin/works/${encodeURIComponent(targetWorkId)}/edit`);
    expect(res.status).toBe(200);
    const html = await res.text();
    const win = createDom(html, `http://localhost/@lin/works/${encodeURIComponent(targetWorkId)}/edit`);
    try {
      const doc = win.document;
      const textarea = doc.getElementById('pn-edit-review-note') as HTMLTextAreaElement;
      const counter = doc.querySelector<HTMLElement>('[data-review-char-count]')!;
      const hint = doc.querySelector<HTMLElement>('[data-review-quote-hint-el]')!;
      const saveBtn = doc.querySelector<HTMLButtonElement>('[data-work-edit-save-btn]')!;

      expect(textarea.getAttribute('maxlength')).toBe(String(REVIEW_NOTE_MAX_WEIGHT));

      // 120 CJK chars on line 1 -> shows non-blocking hint, save remains ENABLED
      textarea.value = '评'.repeat(120);
      textarea.dispatchEvent(new win.Event('input', { bubbles: true }));
      expect(counter.textContent?.trim()).toBe('120 / 1000');
      expect(counter.classList.contains('is-over')).toBe(false);
      expect(counter.classList.contains('is-quote-over')).toBe(true);
      expect(hint.hidden).toBe(false);
      expect(saveBtn.disabled).toBe(false);

      // 1001 CJK chars -> blocks save
      textarea.value = '评'.repeat(1001);
      textarea.dispatchEvent(new win.Event('input', { bubbles: true }));
      expect(counter.textContent?.trim()).toBe('1001 / 1000');
      expect(counter.classList.contains('is-over')).toBe(true);
      expect(saveBtn.disabled).toBe(true);
    } finally {
      win.close();
    }
  });
});
