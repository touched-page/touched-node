import { Window } from 'happy-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { buildClientScriptConfig } from '../src/client/build-config.js';
import { renderReportDialogScript } from '../src/client/report-dialog.js';
import { renderMobileSmartStickyScript } from '../src/client/mobile-smart-sticky.js';
import { withDisplayContext } from '../src/i18n.js';
import { DEFAULT_FEEDBACK_URL, resolveConfiguredFeedbackUrl } from '../src/utils/feedback-links.js';

function createReportConfig(locale: string) {
  return withDisplayContext({ locale }, () =>
    buildClientScriptConfig({
      locale,
      darkLabel: 'Dark',
      lightLabel: 'Light',
      countSuffix: 'items',
      loginPath: '/login',
      currentUserHandle: 'lin',
      currentUserDisplayName: 'Lin',
      currentUserAvatarUrl: '',
    }),
  );
}

describe('Wave 37 — Report Dialog Context-Awareness, Public Feedback Links, Resonance Copy & Mobile Keyboard Dock', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('dynamically updates report dialog target badge and reason options across all 5 targetTypes with zero stale state', async () => {
    const config = createReportConfig('zh-CN');
    const parts = renderReportDialogScript(config);
    const win = new Window({ url: 'https://touched.page/' });
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <button id="t-work" data-report-trigger data-report-target-type="work" data-report-target-id="w1" data-report-work-id="w1" data-report-label="《三体》">w</button>
        <button id="t-review" data-report-trigger data-report-target-type="review" data-report-target-id="r1" data-report-work-id="w1" data-report-label="@alice 对《三体》的评价">r</button>
        <button id="t-article" data-report-trigger data-report-target-type="article" data-report-target-id="a1" data-report-label="《长评》">a</button>
        <button id="t-user" data-report-trigger data-report-target-type="user" data-report-target-id="alice" data-report-label="@alice">u</button>
        <button id="t-comment" data-report-trigger data-report-target-type="comment" data-report-target-id="c1" data-report-label="@alice 的评论">c</button>
      `;

      const submitted: Array<Record<string, unknown>> = [];
      const mockFetch = async (_url: string, init: RequestInit) => {
        submitted.push(JSON.parse(String(init.body)));
        return { status: 200, ok: true, json: async () => ({ ok: true, id: 'rep-1' }) };
      };
      const toasts: string[] = [];

      const runner = new Function(
        'document',
        'window',
        'location',
        'fetch',
        'showToast',
        `
        ${parts.setup}
        document.addEventListener('click', (e) => { ${parts.clicks.report} });
        document.addEventListener('submit', (e) => { ${parts.submit} });
        `,
      );
      runner(doc, win, win.location, mockFetch, (o: { message: string }) => toasts.push(o.message));

      const openAndInspect = (id: string) => {
        (doc.getElementById(id) as HTMLElement).click();
        const dlg = doc.querySelector('[data-report-dialog]')!;
        const kind = dlg.querySelector('[data-report-target-kind]')?.textContent;
        const name = dlg.querySelector('[data-report-target-name]')?.textContent;
        const radios = Array.from(dlg.querySelectorAll('input[name="reason"]')) as HTMLInputElement[];
        const labels = radios.map(r => r.nextElementSibling?.textContent);
        const values = radios.map(r => r.value);
        const checked = radios.find(r => r.checked)?.value;
        return { dlg, kind, name, values, labels, checked };
      };

      // 1. Work -> 4 reasons including 漏标 NSFW, checked = nsfw_unmarked
      const w = openAndInspect('t-work');
      expect(w.kind).toBe('作品');
      expect(w.name).toBe('《三体》');
      expect(w.values).toEqual(['nsfw_unmarked', 'spam', 'abuse', 'other']);
      expect(w.checked).toBe('nsfw_unmarked');

      // 2. Switching to User immediately removes nsfw_unmarked and resets default selection to spam
      const u = openAndInspect('t-user');
      expect(u.kind).toBe('用户');
      expect(u.name).toBe('@alice');
      expect(u.values).toEqual(['spam', 'abuse', 'other']);
      expect(u.checked).toBe('spam');

      // 3. Switching to Review shows review-specific NSFW label and routes nsfw_unmarked to workId
      const r = openAndInspect('t-review');
      expect(r.kind).toBe('评价');
      expect(r.name).toBe('@alice 对《三体》的评价');
      expect(r.values).toEqual(['spam', 'abuse', 'nsfw_unmarked', 'other']);
      expect(r.labels[2]).toBe('漏标 NSFW（将反馈至对应作品）');
      expect(r.checked).toBe('spam');
      const nsfwRadio = r.dlg.querySelector('input[value="nsfw_unmarked"]') as HTMLInputElement;
      nsfwRadio.checked = true;
      r.dlg.querySelector('[data-report-form]')!.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(res => setTimeout(res, 10));
      expect(submitted[0]).toEqual({ targetType: 'work', targetId: 'w1', reason: 'nsfw_unmarked', detail: '' });

      // 4. Switching to Comment hides NSFW, resets selection to spam, and submits targetType='comment'
      const c = openAndInspect('t-comment');
      expect(c.kind).toBe('评论');
      expect(c.name).toBe('@alice 的评论');
      expect(c.values).toEqual(['spam', 'abuse', 'other']);
      expect(c.checked).toBe('spam');
      c.dlg.querySelector('[data-report-form]')!.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(res => setTimeout(res, 10));
      expect(submitted[1]).toEqual({ targetType: 'comment', targetId: 'c1', reason: 'spam', detail: '' });

      // 5. Article shows 随笔 + 4 reasons
      const a = openAndInspect('t-article');
      expect(a.kind).toBe('随笔');
      expect(a.name).toBe('《长评》');
      expect(a.values).toEqual(['nsfw_unmarked', 'spam', 'abuse', 'other']);
      expect(a.checked).toBe('nsfw_unmarked');
      expect(toasts.length).toBeGreaterThanOrEqual(2);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('adds public GitHub Issues + mailto links in Footer, /settings (#settings-account only), and /guidelines without duplicating in Mobile Overview About card or top header', async () => {
    expect(DEFAULT_FEEDBACK_URL).toBe('https://github.com/touched-page/feedback/issues');
    expect(resolveConfiguredFeedbackUrl('')).toBe(DEFAULT_FEEDBACK_URL);
    expect(resolveConfiguredFeedbackUrl('javascript:alert(1)')).toBe(DEFAULT_FEEDBACK_URL);
    expect(resolveConfiguredFeedbackUrl('https://github.com/touched-page/feedback/issues/new')).toBe(
      'https://github.com/touched-page/feedback/issues/new',
    );

    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const localeExpectations: Array<[string, string, string]> = [
      ['zh-CN', '意见反馈', '与我共同评价过'],
      ['zh-TW', '意見反饋', '與我共同評價過'],
      ['en', 'Feedback', 'works rated in common'],
      ['ja', 'フィードバック', '自分と共通で'],
      ['ko', '의견 보내기', '나와 공통 평가'],
    ];

    for (const [hl, footerFeedbackLabel, resonancePrefix] of localeExpectations) {
      const homeHtml = await (await app.request(`/?hl=${hl}`)).text();
      const homeWin = new Window({ url: `https://touched.page/?hl=${hl}` });
      try {
        homeWin.document.write(homeHtml);
        const footerLink = homeWin.document.querySelector('[data-site-footer] a[data-footer-feedback-link]');
        expect(footerLink?.getAttribute('href')).toBe(DEFAULT_FEEDBACK_URL);
        expect(footerLink?.getAttribute('target')).toBe('_blank');
        expect(footerLink?.getAttribute('rel')).toBe('noopener noreferrer');
        expect(footerLink?.textContent?.trim()).toBe(footerFeedbackLabel);
        // Never add feedback links to top header or avatar dropdown
        const header = homeWin.document.querySelector('header.site-header');
        expect(header?.querySelector('[data-footer-feedback-link], [data-settings-feedback-issues]')).toBeNull();
        expect(header?.innerHTML).not.toContain('feedback/issues');
      } finally {
        await homeWin.happyDOM.close();
      }

      const profileHtml = await (await app.request(`/@haruka?hl=${hl}`)).text();
      const profWin = new Window({ url: `https://touched.page/@haruka?hl=${hl}` });
      try {
        profWin.document.write(profileHtml);
        const overlapText = profWin.document.querySelector('[data-taste-overlap]')?.textContent || '';
        expect(overlapText).toContain(resonancePrefix);
        expect(overlapText).not.toContain('@lin');
      } finally {
        await profWin.happyDOM.close();
      }
    }

    // /settings exposes GitHub Issues + mailto exclusively inside #settings-account (zero duplicate rows in Mobile Overview About card)
    const defaultSettingsHtml = await (await app.request('/settings?hl=zh-CN')).text();
    const defWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      defWin.document.write(defaultSettingsHtml);
      const desktopIssues = defWin.document.querySelector('#settings-account [data-settings-feedback-issues]');
      const desktopEmail = defWin.document.querySelector('#settings-account [data-settings-feedback-email]');
      expect(desktopIssues?.getAttribute('href')).toBe('https://github.com/touched-page/feedback/issues');
      expect(desktopEmail?.getAttribute('href')).toBe('mailto:abuse@touched.page');
      const mobAbout = defWin.document.querySelector('[data-settings-mob-about]');
      expect(mobAbout).not.toBeNull();
      expect(mobAbout?.querySelector('[data-settings-mob-docs]')?.getAttribute('href')).toBe('/docs');
      expect(mobAbout?.querySelector('[data-settings-mob-guidelines]')?.getAttribute('href')).toBe('/guidelines');
      expect(mobAbout?.querySelectorAll('a.tp-settings-mob-about-row')).toHaveLength(2);
      expect(mobAbout?.querySelector('[data-settings-mob-feedback-issues]')).toBeNull();
      expect(mobAbout?.querySelector('[data-settings-mob-feedback-email]')).toBeNull();
    } finally {
      await defWin.happyDOM.close();
    }

    vi.stubEnv('TOUCHED_FEEDBACK_URL', 'https://github.com/touched-page/feedback/issues?q=is%3Aopen');
    vi.stubEnv('TOUCHED_CONTACT_EMAIL', 'support@touched.page');
    const settingsHtml = await (await app.request('/settings?hl=zh-CN')).text();
    const sWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      sWin.document.write(settingsHtml);
      const desktopIssues = sWin.document.querySelector('#settings-account [data-settings-feedback-issues]');
      const desktopEmail = sWin.document.querySelector('#settings-account [data-settings-feedback-email]');
      expect(desktopIssues?.getAttribute('href')).toBe('https://github.com/touched-page/feedback/issues?q=is%3Aopen');
      expect(desktopEmail?.getAttribute('href')).toBe('mailto:support@touched.page');
      expect(sWin.document.querySelector('[data-settings-mob-about] [data-settings-mob-feedback-issues]')).toBeNull();
      expect(sWin.document.querySelector('[data-settings-mob-about] [data-settings-mob-feedback-email]')).toBeNull();
      // Still strictly 4 top-level settings directory links
      expect(sWin.document.querySelectorAll('[data-settings-nav-link]')).toHaveLength(4);
    } finally {
      await sWin.happyDOM.close();
    }

    // /guidelines includes both GitHub Issues and contact email
    const glHtml = await (await app.request('/guidelines?hl=zh-CN')).text();
    expect(glHtml).toContain('data-feedback-issues-link');
    expect(glHtml).toContain('support@touched.page');

    // Personal Node hides platform content-report triggers and platform feedback section cleanly
    const pnApp = createWebApp({
      defaultUserHandle: 'lin',
      allowLiveFetch: false,
      personalNode: {
        getOwnerHandle: async () => 'lin',
        isOwnerAuthenticated: () => true,
        isOwnerMutationAllowed: () => true,
        hasOwnerKey: false,
      },
    });
    const pnWorkHtml = await (await pnApp.request('/works/disco-elysium?hl=zh-CN')).text();
    expect(pnWorkHtml).not.toContain('data-report-trigger');
    const pnProfileHtml = await (await pnApp.request('/@haruka?hl=zh-CN')).text();
    expect(pnProfileHtml).not.toContain('data-report-trigger');
    const pnSettingsHtml = await (await pnApp.request('/settings?hl=zh-CN')).text();
    expect(pnSettingsHtml).not.toContain('data-settings-feedback-section');
  });

  it('toggles tp-kbd-open on mobile text-input focus/blur and ignores non-text controls', async () => {
    expect(GLOBAL_STUDY_CSS).toContain('html.tp-kbd-open .site-header');
    expect(GLOBAL_STUDY_CSS).toContain('transform: translateY(120%) !important');

    const win = new Window({ url: 'https://touched.page/articles/1', width: 360, height: 700 });
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <textarea id="reply-box"></textarea>
        <input id="chk" type="checkbox" />
        <input id="txt" type="text" />
      `;
      const script = renderMobileSmartStickyScript();
      new Function('window', 'document', 'requestAnimationFrame', script)(
        win,
        doc,
        (fn: FrameRequestCallback) => fn(0),
      );

      const textarea = doc.getElementById('reply-box') as HTMLTextAreaElement;
      const checkbox = doc.getElementById('chk') as HTMLInputElement;
      const textInput = doc.getElementById('txt') as HTMLInputElement;

      // Focusing checkbox does NOT hide dock
      checkbox.focus();
      checkbox.dispatchEvent(new win.FocusEvent('focusin', { bubbles: true }));
      expect(doc.documentElement.classList.contains('tp-kbd-open')).toBe(false);

      // Focusing textarea hides dock immediately
      textarea.focus();
      textarea.dispatchEvent(new win.FocusEvent('focusin', { bubbles: true }));
      expect(doc.documentElement.classList.contains('tp-kbd-open')).toBe(true);

      // Switching directly to another text input keeps dock hidden without flicker
      textarea.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
      textInput.focus();
      textInput.dispatchEvent(new win.FocusEvent('focusin', { bubbles: true }));
      await new Promise(res => setTimeout(res, 90));
      expect(doc.documentElement.classList.contains('tp-kbd-open')).toBe(true);

      // Blurring restores dock cleanly
      textInput.blur();
      textInput.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
      await new Promise(res => setTimeout(res, 90));
      expect(doc.documentElement.classList.contains('tp-kbd-open')).toBe(false);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('unifies trailing comment and review icon buttons with flush-right optical alignment and mobile post vertical centering', () => {
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-actions-row .comment-report-btn,\n  .tp-comment-actions-row .comment-delete-btn');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-actions-row .comment-report-btn:last-child,\n  .tp-comment-actions-row .comment-delete-btn:last-child:not([data-confirming="true"]) { margin-right: calc((13px - var(--tp-ctrl-xs, 28px)) / 2); }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-actions-row .comment-report-btn + .comment-delete-btn { margin-left: 0; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-review-footer-right > .tp-review-report-btn:last-child {\n    margin-right: calc((13px - var(--tp-ctrl-xs, 28px)) / 2);\n  }');
    expect(GLOBAL_STUDY_CSS).toMatch(/\.tp-discover-stream \.feed-media-layout,\s*\.tp-discover-stream \.essay-feed-layout\s*\{[\s\S]*?align-items:\s*center;/);
    expect(GLOBAL_STUDY_CSS).toContain('.essay-feed-layout { display: grid; grid-template-columns: minmax(0, 1fr) 80px; gap: 0.95rem; align-items: center; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-post-card-body-row.has-work-cover { display: grid; grid-template-columns: minmax(0, 1fr) 80px; gap: 0.95rem; align-items: center; }');
  });
});
