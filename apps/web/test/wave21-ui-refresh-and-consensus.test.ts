import { Hono } from 'hono';
import { Window, type HTMLButtonElement as HappyButton, type HTMLElement as HappyElement } from 'happy-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebApp, getAppJsPath, type WebAppContext } from '../src/index.js';
import { renderCatalogClientProvidersScript } from '../src/client/catalog-client-providers.js';
import { renderCatalogExternalSearchScript } from '../src/client/catalog-external-search.js';
import { renderWorkEditConsensusScript } from '../src/client/work-edit-consensus.js';
import { renderWorkEditMergeScript } from '../src/client/work-edit-merge.js';
import type { DemoWork } from '../src/data.js';
import type { WorkPendingConsensusProposal } from '../src/data/work-merge.js';
import { withDisplayContext } from '../src/i18n.js';
import { translate } from '../src/locales/index.js';
import { registerWorkEditMergeRoutes } from '../src/routes/work-edit-merge.routes.js';
import { WORK_EDIT_MERGE_CSS } from '../src/styles/work-edit-merge.js';
import { renderWorkEditConsensusSlot } from '../src/views/work-edit-consensus.js';
import { renderWorkEditSourcesSection } from '../src/views/work-edit-sources.js';

afterEach(() => vi.unstubAllEnvs());

const jsonPost = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    accept: 'application/json',
    'x-requested-with': 'fetch',
    ...headers,
  },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

describe('Wave 21 — Part 1: ErogameScape client wiring & 5-locale naming', () => {
  it('plans erogamescape for game/all on Latin/Kana/Han queries, excludes on pure Hangul/empty, and runs in cjkKeylessSet', () => {
    const planFn = new Function(`const TP_CATALOG_STR = {};\n${renderCatalogClientProvidersScript()}\nreturn planClientCatalogProviders;`)() as (
      media: string,
      byok: unknown,
      query: string,
    ) => { keylessEdgeProviders: string[] };

    for (const q of ['Clannad', 'クラナド', '命运石之门']) {
      expect(planFn('game', null, q).keylessEdgeProviders).toEqual(['erogamescape', 'gog']);
      expect(planFn('all', null, q).keylessEdgeProviders).toContain('erogamescape');
      expect(planFn('book', null, q).keylessEdgeProviders).not.toContain('erogamescape');
      expect(planFn('film', null, q).keylessEdgeProviders).not.toContain('erogamescape');
      expect(planFn('audio', null, q).keylessEdgeProviders).not.toContain('erogamescape');
    }

    expect(planFn('game', null, '블루 아카이브').keylessEdgeProviders).toEqual(['gog']);
    expect(planFn('all', null, '블루 아카이브').keylessEdgeProviders).not.toContain('erogamescape');
    expect(planFn('game', null, '').keylessEdgeProviders).toEqual(['gog']);
    expect(planFn('all', null, '   ').keylessEdgeProviders).not.toContain('erogamescape');

    const extScript = renderCatalogExternalSearchScript();
    expect(extScript).toMatch(/cjkKeylessSet\s*=\s*new Set\(\[[^\]]*'erogamescape'[^\]]*\]\)/);

    expect(translate('zh-CN', 'source.erogamescape')).toBe('批评空间');
    expect(translate('zh-TW', 'source.erogamescape')).toBe('批評空間');
    expect(translate('en', 'source.erogamescape')).toBe('ErogameScape');
    expect(translate('ja', 'source.erogamescape')).toBe('批評空間');
    expect(translate('ko', 'source.erogamescape')).toBe('ErogameScape');
  });
});

describe('Wave 21 — Part 2: Tab 3 refresh source metadata button, client flow & proxy route', () => {
  it('renders .tp-source-refresh-btn on Verified sources (even single-source), omits on web sources and when catalogEdgeUrl is absent', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave21-ssr-secret');
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });

    const res = await app.request('/@lin/works/frieren/edit?tab=media');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    const html = await res.text();
    const win = new Window({ settings: { disableJavaScriptEvaluation: true } });
    try {
      win.document.write(html);
      const doc = win.document;
      const section = doc.querySelector('[data-work-sources-section]')!;
      expect(section.getAttribute('data-catalog-edge-url')).toBe('https://edge.example');
      expect(section.getAttribute('data-catalog-edge-token')).toMatch(/^tpc1\./);
      expect(Number(section.getAttribute('data-catalog-edge-token-exp'))).toBeGreaterThan(0);
      expect(section.getAttribute('data-catalog-token-endpoint')).toBe('/works/catalog-token');
      expect(section.getAttribute('data-refresh-action')).toBe('/@lin/works/frieren/refresh-source');

      const refreshBtns = doc.querySelectorAll('.pn-source-row-actions .tp-source-refresh-btn[data-source-refresh-btn]');
      expect(refreshBtns).toHaveLength(1);
      expect(refreshBtns[0].getAttribute('data-source-url')).toContain('https://');
      expect(refreshBtns[0].querySelector('svg')?.getAttribute('stroke')).toBe('currentColor');
      expect(doc.querySelectorAll('[data-source-unlink-btn]')).toHaveLength(0);
      expect(doc.querySelectorAll('[data-source-split]')).toHaveLength(0);
    } finally {
      await win.happyDOM.close();
    }

    const mixedWork: DemoWork = {
      id: 'mixed123',
      primaryTitle: 'Mixed Work',
      titlesI18n: {},
      category: 'game',
      subtype: '',
      releaseYear: 2024,
      creatorText: '',
      ratingAverage: '',
      ratingCount: 0,
      topicTags: [],
      impressions: [],
      articles: [],
      sourceRefs: [
        { id: 'sr-v', namespace: 'steam', externalId: '42', canonicalUrl: 'https://store.steampowered.com/app/42/', label: 'Steam' },
        { id: 'sr-w', namespace: 'web', externalId: 'indie', canonicalUrl: 'https://indie.example/game', label: 'Indie' },
      ],
    };

    const withEdgeHtml = withDisplayContext({ locale: 'zh-CN' }, () =>
      renderWorkEditSourcesSection({
        handle: 'lin',
        work: mixedWork,
        catalogEdgeUrl: 'https://edge.example',
        catalogEdgeToken: 'tpc1.abc',
        catalogEdgeTokenExp: 9999999999,
      }),
    );
    const w2 = new Window({ settings: { disableJavaScriptEvaluation: true } });
    try {
      w2.document.body.innerHTML = withEdgeHtml;
      expect(w2.document.querySelector('[data-source-ref-id="sr-v"] [data-source-refresh-btn="sr-v"]')).not.toBeNull();
      expect(w2.document.querySelector('[data-source-ref-id="sr-w"] [data-source-refresh-btn]')).toBeNull();
    } finally {
      await w2.happyDOM.close();
    }

    const withoutEdgeHtml = withDisplayContext({ locale: 'zh-CN' }, () =>
      renderWorkEditSourcesSection({ handle: 'lin', work: mixedWork }),
    );
    const w3 = new Window({ settings: { disableJavaScriptEvaluation: true } });
    try {
      w3.document.body.innerHTML = withoutEdgeHtml;
      const sec = w3.document.querySelector('[data-work-sources-section]')!;
      expect(sec.hasAttribute('data-catalog-edge-url')).toBe(false);
      expect(sec.hasAttribute('data-catalog-edge-token')).toBe(false);
      expect(w3.document.querySelectorAll('.tp-source-refresh-btn')).toHaveLength(0);
    } finally {
      await w3.happyDOM.close();
    }

    expect(WORK_EDIT_MERGE_CSS).toContain('.tp-source-refresh-btn');
    expect(WORK_EDIT_MERGE_CSS).toContain('tp-source-spin');
    expect(WORK_EDIT_MERGE_CSS).toContain('html[data-theme="light"] .pn-source-row-actions .tp-source-refresh-btn');
  });

  it('extracts signed candidate via edge, forwards to refresh-source, and displays factual updated/up-to-date/error toasts in Happy-DOM', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave21-client-secret');
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const html = await (await app.request('/@lin/works/frieren/edit?tab=media&hl=zh-CN')).text();
    const clientScript = await (await app.request(getAppJsPath())).text();

    const win = new Window({ url: 'https://touched.page/@lin/works/frieren/edit?tab=media&hl=zh-CN' });
    try {
      const doc = win.document;
      doc.documentElement.innerHTML = html;

      const signedCandidate = {
        namespace: 'bangumi',
        externalId: '400602',
        canonicalUrl: 'https://bgm.tv/subject/400602',
        title: '葬送的芙莉莲',
        mediaType: 'film',
        subtype: 'anime',
        creator: '斋藤圭一郎',
        releaseYear: 2023,
        altTitles: { ja: ['葬送のフリーレン'] },
        catalogSig: 'sig-refresh-frieren-1',
      };

      let mode: 'updated' | 'upToDate' | 'failExtract' = 'updated';
      const fetchCalls: Array<{ url: string; init?: RequestInit }> = [];
      win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        fetchCalls.push({ url, init });
        if (url === 'https://edge.example/v1/extract') {
          if (mode === 'failExtract') return Response.json({ ok: false, status: 'error', reason: 'upstream_502' }, { status: 502 });
          return Response.json({ ok: true, status: 'ok', candidate: signedCandidate });
        }
        if (url === '/@lin/works/frieren/refresh-source') {
          return Response.json(
            mode === 'updated'
              ? { ok: true, updatedFields: ['creatorText', 'releaseYear', 'titlesI18n'], sourceRefMetaChanged: false }
              : { ok: true, updatedFields: [], sourceRefMetaChanged: false },
          );
        }
        return app.request(input, init);
      }) as unknown as typeof win.fetch;

      new Function(
        'window', 'document', 'location', 'history', 'localStorage', 'sessionStorage',
        'fetch', 'requestAnimationFrame', 'getComputedStyle', 'Event', 'HTMLElement', 'navigator',
        clientScript,
      )(
        win, doc, win.location, win.history, win.localStorage, win.sessionStorage,
        win.fetch, win.requestAnimationFrame.bind(win), win.getComputedStyle.bind(win),
        win.Event, win.HTMLElement, win.navigator,
      );

      const btn = doc.querySelector<HappyButton>('[data-source-refresh-btn]')!;
      btn.click();

      await vi.waitFor(() =>
        expect(doc.querySelector('[data-tp-toast-msg]')?.textContent).toBe('已更新：作者、年份、译名'),
      );
      expect(btn.disabled).toBe(false);
      expect(btn.classList.contains('is-loading')).toBe(false);
      expect(btn.hasAttribute('aria-busy')).toBe(false);

      const extractCall = fetchCalls.find((c) => c.url === 'https://edge.example/v1/extract')!;
      expect(extractCall.init).toMatchObject({ method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
      expect((extractCall.init?.headers as Record<string, string>)?.Authorization).toMatch(/^Bearer tpc1\./);

      const proxyCall = fetchCalls.find((c) => c.url === '/@lin/works/frieren/refresh-source')!;
      expect(JSON.parse(String(proxyCall.init?.body))).toEqual(signedCandidate);

      mode = 'upToDate';
      btn.click();
      await vi.waitFor(() =>
        expect(doc.querySelector('[data-tp-toast-msg]')?.textContent).toBe('来源信息已是最新'),
      );

      mode = 'failExtract';
      btn.click();
      await vi.waitFor(() => {
        const toastEl = doc.getElementById('tp-global-toast') as HappyElement | null;
        expect(toastEl?.classList.contains('is-error')).toBe(true);
        expect(doc.querySelector('[data-tp-toast-msg]')?.textContent).toBe('刷新来源元信息失败，请稍后重试');
      });
      expect(btn.disabled).toBe(false);
      expect(btn.classList.contains('is-loading')).toBe(false);

      // Linking another verified source preserves refresh button inside .pn-source-row-actions, and unlinking preserves single-row refresh wrapper
      const linkInput = doc.querySelector<HTMLInputElement>('[data-source-link-input]')!;
      const linkBtn = doc.querySelector<HappyButton>('[data-source-link-submit]')!;
      linkInput.value = 'imdb:tt777666';
      linkBtn.click();
      await vi.waitFor(() => expect(doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row')).toHaveLength(2));
      const addedRow = doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row')[1];
      expect(addedRow.querySelector('.pn-source-row-actions [data-source-refresh-btn]')).not.toBeNull();
      expect(addedRow.querySelector('.pn-source-row-actions [data-source-unlink-btn]')).not.toBeNull();

      addedRow.querySelector<HappyButton>('[data-source-unlink-btn]')!.click();
      await vi.waitFor(() => expect(doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row')).toHaveLength(1));
      const remainingRow = doc.querySelector('[data-work-sources-list] .pn-edit-source-row')!;
      expect(remainingRow.querySelector('.pn-source-row-actions [data-source-refresh-btn]')).not.toBeNull();
      expect(remainingRow.querySelector('[data-source-unlink-btn]')).toBeNull();
    } finally {
      await win.happyDOM.close();
    }

    // Consumes pending sessionStorage toast on reload
    const reloadWin = new Window({ url: 'https://touched.page/@lin/works/frieren/edit?tab=media&hl=zh-CN' });
    try {
      reloadWin.document.documentElement.innerHTML = html;
      reloadWin.sessionStorage.setItem(
        'tp-source-refresh-toast-v1',
        JSON.stringify({ message: '已更新：封面、译名', workId: 'frieren', expires: Date.now() + 30000 }),
      );
      new Function(
        'window', 'document', 'location', 'history', 'localStorage', 'sessionStorage',
        'fetch', 'requestAnimationFrame', 'getComputedStyle', 'Event', 'HTMLElement', 'navigator',
        clientScript,
      )(
        reloadWin, reloadWin.document, reloadWin.location, reloadWin.history, reloadWin.localStorage, reloadWin.sessionStorage,
        vi.fn(async () => Response.json({ ok: true })), reloadWin.requestAnimationFrame.bind(reloadWin),
        reloadWin.getComputedStyle.bind(reloadWin), reloadWin.Event, reloadWin.HTMLElement, reloadWin.navigator,
      );
      expect(reloadWin.document.querySelector('[data-tp-toast-msg]')?.textContent).toBe('已更新：封面、译名');
      expect(reloadWin.sessionStorage.getItem('tp-source-refresh-toast-v1')).toBeNull();
    } finally {
      await reloadWin.happyDOM.close();
    }
  });

  it('enforces auth, ownership, CSRF, JSON validation, and forwards Platform apiFetch on POST /@:handle/works/:workId/refresh-source', async () => {
    const apiFetch = vi.fn(async (req: Request) => {
      const body = await req.json();
      return Response.json(
        {
          ok: true,
          forwardedUrl: req.url,
          cookie: req.headers.get('cookie'),
          auth: req.headers.get('authorization'),
          userId: req.headers.get('x-user-id'),
          xff: req.headers.get('x-forwarded-for'),
          cfIp: req.headers.get('cf-connecting-ip'),
          updatedFields: ['creatorText'],
          receivedSig: body.catalogSig,
        },
        { status: 200 },
      );
    });

    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin', apiFetch });
    const reqOpts = (body: unknown, extraHeaders: Record<string, string> = {}) =>
      jsonPost(body, { Origin: 'https://touched.page', ...extraHeaders });

    expect((await createWebApp({ allowLiveFetch: false, defaultUserHandle: null }).request('https://touched.page/@lin/works/frieren/refresh-source', reqOpts({ catalogSig: 's' }))).status).toBe(401);
    expect((await app.request('https://touched.page/@aki/works/frieren/refresh-source', reqOpts({ catalogSig: 's' }))).status).toBe(403);
    expect((await app.request('https://touched.page/@lin/works/frieren/refresh-source', reqOpts({ catalogSig: 's' }, { Origin: 'https://evil.example' }))).status).toBe(403);
    expect((await app.request('https://touched.page/@lin/works/frieren/refresh-source', reqOpts({ catalogSig: 's' }, { 'Sec-Fetch-Site': 'cross-site' }))).status).toBe(403);
    expect((await app.request('https://touched.page/@lin/works/frieren/refresh-source', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain', Origin: 'https://touched.page' },
      body: '{}',
    })).status).toBe(400);
    expect((await app.request('https://touched.page/@lin/works/frieren/refresh-source', reqOpts('{bad-json'))).status).toBe(400);
    expect((await app.request('https://touched.page/@lin/works/frieren/refresh-source', reqOpts(['not-object']))).status).toBe(400);
    expect(apiFetch).not.toHaveBeenCalled();

    const okRes = await app.request(
      'https://touched.page/@lin/works/frieren/refresh-source',
      reqOpts(
        { namespace: 'bangumi', externalId: '400602', catalogSig: 'sig-123' },
        {
          cookie: 'tp_hl=zh-CN; custom=1',
          authorization: 'Bearer abc',
          'x-user-id': 'usr_lin',
          'x-forwarded-for': '203.0.113.5',
          'cf-connecting-ip': '203.0.113.5',
        },
      ),
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('cache-control')).toBe('private, no-store');
    expect(await okRes.json()).toMatchObject({
      ok: true,
      forwardedUrl: 'http://127.0.0.1/api/works/frieren/refresh-source',
      cookie: 'tp_hl=zh-CN; custom=1',
      auth: 'Bearer abc',
      userId: 'usr_lin',
      xff: '203.0.113.5',
      cfIp: '203.0.113.5',
      updatedFields: ['creatorText'],
      receivedSig: 'sig-123',
    });

    // Registers unconditionally even when repo.mutateWorkMerge is absent
    const standalone = new Hono();
    const refreshWorkSource = vi.fn(async () => ({ ok: true as const, updatedFields: ['releaseYear'] }));
    registerWorkEditMergeRoutes({
      app: standalone,
      currentHandle: () => 'lin',
      publicOrigin: () => 'https://touched.page',
      rejectUnauthenticated: () => new Response(null, { status: 401 }),
      repo: { refreshWorkSource },
    } as unknown as WebAppContext);

    const repoRes = await standalone.request(
      'https://touched.page/@lin/works/k7m4p9x2/refresh-source',
      reqOpts({ catalogSig: 'sig-standalone' }),
    );
    expect(repoRes.status).toBe(200);
    expect(await repoRes.json()).toEqual({ ok: true, updatedFields: ['releaseYear'] });
    expect(refreshWorkSource).toHaveBeenCalledWith('lin', 'k7m4p9x2', { catalogSig: 'sig-standalone' });
  });
});

describe('Wave 21 — Part 3: 待拆分共识 copy clarity across SSR and dynamic upsertProposal', () => {
  const splitProposal: WorkPendingConsensusProposal = {
    id: 'prop-split-clarity',
    kind: 'split',
    sourceNamespace: 'erogamescape',
    sourceExternalId: '13119',
    targetWorkSlug: 'k7m4p9x2',
    targetWorkTitle: 'Steins;Gate',
    yesCount: 1,
    noCount: 2,
    quorum: 3,
    viewerVote: null,
    status: 'pending',
  };
  const mergeProposal: WorkPendingConsensusProposal = {
    id: 'prop-merge-clarity',
    kind: 'merge',
    sourceNamespace: 'steam',
    sourceExternalId: '632470',
    targetWorkSlug: 'disco-elysium',
    targetWorkTitle: '极乐迪斯科',
    yesCount: 1,
    noCount: 0,
    quorum: 2,
    viewerVote: null,
    status: 'pending',
  };

  it.each([
    ['zh-CN', '支持拆分 1 · 保留合并 2 · 需 3 票且 > 50%', '支持拆分', '保留合并', '赞成 1 · 反对 0 · 需 2 票且 ≥ 2/3', '同意', '反对'],
    ['zh-TW', '支持拆分 1 · 保留合併 2 · 需 3 票且 > 50%', '支持拆分', '保留合併', '贊成 1 · 反對 0 · 需 2 票且 ≥ 2/3', '同意', '反對'],
    ['ja', '分離に賛成 1 · 統合を維持 2 · 3 票以上かつ過半数', '分離に賛成', '統合を維持', '賛成 1 · 反対 0 · 2 票以上かつ 2/3 以上', '同意', '反対'],
    ['ko', '분리 찬성 1 · 합치기 유지 2 · 3표 이상 및 과반수', '분리 찬성', '합치기 유지', '찬성 1 · 반대 0 · 2표 이상 및 2/3 이상', '동의', '반대'],
    ['en', 'Split 1 · Keep merged 2 · Needs 3 votes & > 50%', 'Support split', 'Keep merged', 'Agree 1 · Oppose 0 · Needs 2 votes & ≥ 2/3', 'Agree', 'Oppose'],
  ] as const)(
    'renders clear split vs merge consensus labels in SSR and client upsertProposal (%s)',
    async (locale, splitTally, splitYes, splitNo, mergeTally, mergeYes, mergeNo) => {
      const ssrHtml = withDisplayContext({ locale }, () =>
        renderWorkEditConsensusSlot({ handle: 'lin', workId: 'k7m4p9x2', proposals: [splitProposal, mergeProposal] }),
      );
      const win = new Window({ url: 'https://touched.page/@lin/works/k7m4p9x2/edit?tab=media' });
      try {
        win.document.body.innerHTML = ssrHtml;
        const splitRow = win.document.querySelector('[data-consensus-proposal="prop-split-clarity"]')!;
        expect(splitRow.querySelector('[data-consensus-tally]')?.textContent).toBe(splitTally);
        expect(splitRow.querySelector('[data-consensus-vote="yes"]')?.textContent).toBe(splitYes);
        expect(splitRow.querySelector('[data-consensus-vote="no"]')?.textContent).toBe(splitNo);

        const mergeRow = win.document.querySelector('[data-consensus-proposal="prop-merge-clarity"]')!;
        expect(mergeRow.querySelector('[data-consensus-tally]')?.textContent).toBe(mergeTally);
        expect(mergeRow.querySelector('[data-consensus-vote="yes"]')?.textContent).toBe(mergeYes);
        expect(mergeRow.querySelector('[data-consensus-vote="no"]')?.textContent).toBe(mergeNo);

        // Dynamic client upsertProposal on empty slot
        win.document.body.innerHTML = withDisplayContext({ locale }, () =>
          renderWorkEditConsensusSlot({ handle: 'lin', workId: 'k7m4p9x2', proposals: [] }),
        );
        new Function('window', 'document', 'location', 'fetch', 'showToast', renderWorkEditMergeScript() + renderWorkEditConsensusScript())(
          win, win.document, { search: '?tab=media', assign: vi.fn(), reload: vi.fn() }, vi.fn(), vi.fn(),
        );
        const upsert = (win as unknown as { __tpUpsertConsensusProposal: (p: WorkPendingConsensusProposal) => void }).__tpUpsertConsensusProposal;
        upsert(mergeProposal);
        upsert(splitProposal);

        const dynSplit = win.document.querySelector('[data-consensus-proposal="prop-split-clarity"]')!;
        expect(dynSplit.querySelector('[data-consensus-tally]')?.textContent).toBe(splitTally);
        expect(dynSplit.querySelector('[data-consensus-vote="yes"]')?.textContent).toBe(splitYes);
        expect(dynSplit.querySelector('[data-consensus-vote="no"]')?.textContent).toBe(splitNo);

        const dynMerge = win.document.querySelector('[data-consensus-proposal="prop-merge-clarity"]')!;
        expect(dynMerge.querySelector('[data-consensus-tally]')?.textContent).toBe(mergeTally);
        expect(dynMerge.querySelector('[data-consensus-vote="yes"]')?.textContent).toBe(mergeYes);
        expect(dynMerge.querySelector('[data-consensus-vote="no"]')?.textContent).toBe(mergeNo);
      } finally {
        await win.happyDOM.close();
      }
    },
  );
});

describe('Wave 21 — Work Detail Hero leadQuote (Option C: viewer own review only)', () => {
  it('hides Hero leadQuote for guests & unreviewed viewers and shows viewer own first-line quote regardless of sort', async () => {
    const app = createWebApp({ enableDemoAuth: true, allowLiveFetch: false, defaultUserHandle: null });
    const harukaCookie = `tp_session_user=${await app.repo.createSession('haruka')}`;
    const lin = app.store.studyFor('lin');
    const haruka = app.store.studyFor('haruka');
    const targetWorkId = lin.states[0].workId;
    lin.states[0].summaryNote = '林的评价首行，绝不应出现在陌生人的 Hero 里。\n\n第二段详细感受。';
    lin.states[0].updatedAt = '2026-11-20T10:00:00.000Z';

    // Remove any existing haruka review on targetWorkId first to test unreviewed signed-in viewer
    haruka.states = haruka.states.filter(st => st.workId !== targetWorkId);

    // 1. Guest sees NO Hero quote even though lin wrote a review
    const guestHtml = await (await app.request(`/works/${encodeURIComponent(targetWorkId)}`)).text();
    expect(guestHtml).not.toContain('pn-editorial-quote');

    // 2. Signed-in viewer without a review sees NO Hero quote even though lin wrote a review
    const unreviewedHtml = await (await app.request(`/works/${encodeURIComponent(targetWorkId)}`, {
      headers: { cookie: harukaCookie },
    })).text();
    expect(unreviewedHtml).not.toContain('pn-editorial-quote');

    // 3. Work with zero reviews also shows NO defaultLeadQuote filler for guests or signed-in viewers
    const zeroWorkId = 'zero-review-work';
    app.store.state.works[zeroWorkId] = {
      ...app.store.state.works[targetWorkId],
      id: zeroWorkId, primaryTitle: 'Zero Review Work', ratingCount: 0, ratingAverage: '', impressions: [], articles: [],
    };
    const zeroGuestHtml = await (await app.request(`/works/${zeroWorkId}`)).text();
    expect(zeroGuestHtml).not.toContain('pn-editorial-quote');

    // 4. Viewer who wrote a review sees THEIR OWN first-line quote regardless of sort order (even when lin's review is newer/top)
    haruka.states.unshift({
      ...lin.states[0],
      id: 'st-haruka-own-quote',
      summaryNote: '遥自己的第一行短评。\n\n遥的第二段正文。',
      rating: 4,
      systemList: '4',
      updatedAt: '2026-11-01T10:00:00.000Z',
    });
    for (const sort of ['latest', 'top', 'taste'] as const) {
      const html = await (await app.request(`/works/${encodeURIComponent(targetWorkId)}?sort=${sort}`, {
        headers: { cookie: harukaCookie },
      })).text();
      const win = new Window({ url: `https://touched.page/works/${targetWorkId}?sort=${sort}` });
      try {
        win.document.write(html);
        const quoteText = win.document.querySelector('.emby-hero-stage .pn-editorial-quote')?.textContent?.trim();
        expect(quoteText).toBe('遥自己的第一行短评。');
      } finally {
        await win.happyDOM.close();
      }
    }
  });
});
