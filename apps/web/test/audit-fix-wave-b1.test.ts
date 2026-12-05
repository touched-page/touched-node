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

    // mergeTitlesI18n strips incoming & existing raw source keys, keeps 1 canonical title per display locale, and routes extras to aliases
    const merged = mergeTitlesI18n(
      { en: ['vndb:v20802', 'Rance X -Kessen-'], ja: ['ランス10'] },
      [{ title: 'steam:632470' }, { title: 'Re:Zero' }],
    );
    expect(merged.en).toEqual(['Rance X -Kessen-']);
    expect(merged.ja).toEqual(['ランス10']);
    expect(merged.aliases).toEqual(['Re:Zero']);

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

  it('renders mobile topic editor Save in a compact smart-sticky top-right bar and Delete in a quiet bottom-right footer (zero 100%-width stacked bars)', () => {
    const mobWorkbench = WORKBENCH_CSS.slice(WORKBENCH_CSS.indexOf('@media (max-width: 768px)'));
    expect(mobWorkbench).toContain('.pn-topic-card-bar {\n      order: 0;');
    expect(mobWorkbench).toContain('.pn-topic-card-bar .pn-topic-save-rank-btn {\n      display: none !important;');
    expect(mobWorkbench).toContain('.pn-topic-edit-footer {\n      order: 4;');
    expect(mobWorkbench).not.toContain('.pn-topic-studio-actions');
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

  it('omits full-width private eligibility banner on space, article reader, and writer while keeping /settings progress and inline reply gate', async () => {
    const store = createWebStore();
    const repo = createMemoryWebRepository(store);
    await repo.registerStudy({
      handle: 'rookie_quiet',
      displayName: '静默旅人',
      email: 'rookie-quiet@gmail.com',
      authUserId: 'auth-rookie-quiet',
    });
    const token = await repo.createSession('rookie_quiet', false);
    const cookie = `tp_session_user=${token}`;
    const app = createWebApp({ repo, defaultUserHandle: null });

    const publishRes = await app.request('/write/publish', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({
        title: '新手的私密随笔',
        workId: 'disco-elysium',
        contentMarkdown: '第一段记录文字。',
        allowComments: true,
      }),
    });
    expect(publishRes.status).toBe(303);
    const ownArticlePath = publishRes.headers.get('location')!;

    const extractMain = (html: string) => /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1] ?? html;

    for (const path of ['/@rookie_quiet?hl=zh-CN', '/@rookie_quiet/blog/new?hl=zh-CN', '/write?hl=zh-CN']) {
      const res = await app.request(path, { headers: { cookie } });
      expect(res.status, path).toBe(200);
      const mainHtml = extractMain(await res.text());
      expect(mainHtml, path).not.toContain('已累计活跃');
      expect(mainHtml, path).not.toContain('满 30 天');
      expect(mainHtml, path).not.toContain('<p class="study-card" role="status">');
      if (path.startsWith('/@rookie_quiet?')) {
        expect(mainHtml, path).not.toContain('解锁公开发布');
      } else {
        expect(mainHtml, path).toContain('data-unpublished-inline-notice');
      }
    }

    const ownArticleRes = await app.request(`${ownArticlePath}?hl=zh-CN`, { headers: { cookie } });
    expect(ownArticleRes.status).toBe(200);
    const ownArticleMain = extractMain(await ownArticleRes.text());
    expect(ownArticleMain).not.toContain('已累计活跃');
    expect(ownArticleMain).not.toContain('满 30 天');
    expect(ownArticleMain).not.toContain('<p class="study-card" role="status">');

    const publicArticleId = store.state.studiesByHandle.lin.articles[0]!.id;
    const publicArticleMain = extractMain(
      await (
        await app.request(`/articles/${encodeURIComponent(publicArticleId)}?tab=comments&hl=zh-CN`, {
          headers: { cookie },
        })
      ).text(),
    );
    expect(publicArticleMain).not.toContain('已累计活跃');
    expect(publicArticleMain).not.toContain('满 30 天');
    expect(publicArticleMain).not.toContain('<p class="study-card" role="status">');
    expect(publicArticleMain).toContain('data-comment-eligibility-notice');

    const settingsRes = await app.request('/settings?hl=zh-CN', { headers: { cookie } });
    expect(settingsRes.status).toBe(200);
    const settingsMain = extractMain(await settingsRes.text());
    expect(settingsMain).toContain('尚未解锁公开发布');
    expect(settingsMain).toContain('data-eligibility-details');
    expect(settingsMain).toContain('(1/3)');
  });
});
