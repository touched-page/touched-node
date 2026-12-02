import { describe, expect, it } from 'vitest';
import {
  createMemoryWebRepository,
  createWebApp,
  isRawSourceKeyLike,
  localizedWorkTitle,
  mergeTitlesI18n,
  removeWorkTitleAlias,
} from '../src/index.js';
import { createWebStore } from '../src/persistence.js';
import { WORKBENCH_CSS } from '../src/styles/workbench.js';

describe('Live Audit Fix Wave — Bundle 1 (TA + 4 P0s)', () => {
  it('blocks raw source keys in isRawSourceKeyLike, mergeTitlesI18n, and localizedWorkTitle while preserving real titles', () => {
    expect(isRawSourceKeyLike('vndb:v20802')).toBe(true);
    expect(isRawSourceKeyLike('steam:632470')).toBe(true);
    expect(isRawSourceKeyLike('bangumi:12345')).toBe(true);
    expect(isRawSourceKeyLike('erogamescape:20764')).toBe(true);
    expect(isRawSourceKeyLike('letterboxd:dune-part-two')).toBe(true);
    expect(isRawSourceKeyLike('custom_ns:id99')).toBe(true);

    // Real work titles with colons must never be falsely flagged
    expect(isRawSourceKeyLike('Re:Zero')).toBe(false);
    expect(isRawSourceKeyLike('Re:Creators')).toBe(false);
    expect(isRawSourceKeyLike('CHAOS:HEAD')).toBe(false);
    expect(isRawSourceKeyLike('Persona5:Royal')).toBe(false);
    expect(isRawSourceKeyLike('Rance X -決戦-')).toBe(false);
    expect(isRawSourceKeyLike('11:14')).toBe(false);

    // mergeTitlesI18n strips incoming & existing raw source keys
    const merged = mergeTitlesI18n(
      { en: ['vndb:v20802', 'Rance X -Kessen-'], ja: ['ランス10'] },
      [{ title: 'steam:632470' }, { title: 'Re:Zero' }],
    );
    expect(merged.en).toEqual(['Rance X -Kessen-', 'Re:Zero']);
    expect(merged.ja).toEqual(['ランス10']);

    // localizedWorkTitle defensively skips polluted entries even if already in DB
    const pollutedWork = {
      primaryTitle: 'ランス10',
      titlesI18n: { en: ['vndb:v20802', 'Rance X -Kessen-'], ja: ['ランス10'] },
    };
    expect(localizedWorkTitle(pollutedWork, 'en')).toBe('Rance X -Kessen-');
    expect(localizedWorkTitle({ primaryTitle: 'vndb:v20802', titlesI18n: { ja: ['ランス10'] } }, 'en')).toBe('ランス10');

    // removeWorkTitleAlias removes only the targeted entry
    const removed = removeWorkTitleAlias(
      { en: ['Rance X -Kessen-', 'R10'], ja: ['ランス10'] },
      'en',
      'R10',
    );
    expect(removed.removed).toBe(true);
    expect(removed.next).toEqual({ en: ['Rance X -Kessen-'], ja: ['ランス10'] });
  });

  it('uses gender-neutral TA for zh-CN/zh-TW visitor tabs and removes dead .pn-filter-bar native selects', async () => {
    const app = createWebApp({ allowDemoSwitch: true });
    const zhVisitor = await (await app.request('/@haruka?hl=zh-CN')).text();
    expect(zhVisitor).toContain('aria-label="@haruka" title="@haruka">TA</a>');
    const twVisitor = await (await app.request('/@haruka?hl=zh-TW')).text();
    expect(twVisitor).toContain('aria-label="@haruka" title="@haruka">TA</a>');
    const enVisitor = await (await app.request('/@haruka?hl=en')).text();
    expect(enVisitor).toContain('aria-label="@haruka" title="@haruka">Them</a>');

    const libHtml = await (await app.request('/@lin?tab=library')).text();
    expect(libHtml).not.toContain('pn-filter-bar');
    expect(libHtml).not.toContain('<select name="category"');
  });

  it('renders mobile topic editor actions in normal flow with full 40px height (no sticky crush)', () => {
    const idx = WORKBENCH_CSS.indexOf('.pn-topic-studio-actions {\n      order: 3;');
    expect(idx).toBeGreaterThan(-1);
    const slice = WORKBENCH_CSS.slice(idx, idx + 620);
    expect(slice).toContain('position: static;');
    expect(slice).toContain('flex-direction: column;');
    expect(slice).toContain('min-height: 40px;');
  });

  it('gates comment form on /articles/:id when viewer cannot publish publicly and exposes localized 403 map', async () => {
    const store = createWebStore();
    const repo = createMemoryWebRepository(store);
    const sampleArticleId = store.state.studiesByHandle.lin.articles[0]?.id;
    expect(sampleArticleId).toBeTruthy();
    await repo.registerStudy({
      handle: 'rookie_commenter',
      displayName: 'Rookie',
      email: 'rookie@gmail.com',
      authUserId: 'auth-rookie-1',
    });
    const token = await repo.createSession('rookie_commenter', false);
    const app = createWebApp({ repo, defaultUserHandle: null });

    const artRes = await app.request(`/articles/${encodeURIComponent(sampleArticleId)}?tab=comments&hl=zh-CN`, {
      headers: { cookie: `tp_session_user=${token}` },
    });
    expect(artRes.status).toBe(200);
    const html = await artRes.text();
    expect(html).toContain('data-comment-eligibility-notice');
    expect(html).toContain('/settings#sec-profile');
    expect(html).not.toContain('class="comment-reply-form tp-article-reply-form"');
    expect(html).toContain('当前账号尚未解锁公开发布权限');
  });
});
