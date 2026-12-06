import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLButtonElement as HappyButton, type HTMLInputElement as HappyInput } from 'happy-dom';
import { createWebApp, getAppJsPath } from '../src/index.js';

const EMOJI_PRES_RE = /\p{Emoji_Presentation}/u;
const EXTENDED_PICT_RE = /\p{Extended_Pictographic}/u;

const jsonPost = (body: unknown) => ({
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    accept: 'application/json',
    'x-requested-with': 'fetch',
  },
  body: JSON.stringify(body),
});

const formPost = (params: Record<string, string>) => ({
  method: 'POST',
  headers: {
    'content-type': 'application/x-www-form-urlencoded',
    accept: 'text/html',
  },
  body: new URLSearchParams(params).toString(),
});

describe('@touched/web — work edit multi-platform sources management', () => {
  it('renders multi-platform sources SSR section on multi-source works and omits unlink button on single-source works', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const window = new Window();
    try {
      const doc = window.document;
      const discoRes = await app.request('/@lin/works/disco-elysium/edit?tab=media');
      expect(discoRes.status).toBe(200);
      const discoHtml = await discoRes.text();
      doc.body.innerHTML = discoHtml;

      const section = doc.querySelector('[data-work-sources-section]')!;
      expect(section).not.toBeNull();
      expect(section.textContent).toContain('来源');
      expect(doc.querySelector('[data-sources-count]')?.textContent?.trim()).toBe('5');

      const rows = Array.from(doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row'));
      expect(rows).toHaveLength(5);
      const refsText = rows.map(row => row.querySelector('.pn-source-id-link')?.textContent?.trim() ?? '');
      expect(refsText).toEqual([
        'steam:632470',
        'douban:34861910',
        'bangumi:292970',
        'vndb:v26931',
        'erogamescape:13119',
      ]);
      for (const row of rows) {
        expect(row.querySelector('.pn-source-id-link svg')?.getAttribute('stroke')).toBe('currentColor');
      }

      for (const row of rows) {
        const pName = row.querySelector('.pn-edit-source-name')?.textContent?.trim() ?? '';
        expect(pName.length).toBeGreaterThan(0);
        const unlinkBtn = row.querySelector('[data-source-unlink-btn]');
        expect(unlinkBtn).not.toBeNull();
        const svg = unlinkBtn?.querySelector('svg');
        expect(svg).not.toBeNull();
        expect(svg?.getAttribute('stroke')).toBe('currentColor');
        expect(unlinkBtn?.querySelector('span.sr-only')?.textContent?.trim()).toBe('移除来源');
        const clone = unlinkBtn!.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('.sr-only').forEach(el => el.remove());
        expect(clone.textContent?.trim()).toBe('');
        expect(EXTENDED_PICT_RE.test(unlinkBtn!.outerHTML)).toBe(false);
      }

      expect(EMOJI_PRES_RE.test(section.outerHTML)).toBe(false);
      expect(EXTENDED_PICT_RE.test(section.outerHTML)).toBe(false);
      expect(section.querySelectorAll('[data-source-link-input]')).toHaveLength(1);
      const submitBtns = section.querySelectorAll('[data-source-link-submit]');
      expect(submitBtns).toHaveLength(1);
      expect(submitBtns[0].textContent?.trim()).toBe('关联来源');
      expect(EXTENDED_PICT_RE.test(submitBtns[0].outerHTML)).toBe(false);
      expect(section.querySelectorAll('.pn-source-link-composer button[type="submit"]')).toHaveLength(1);
      expect(section.querySelector('[data-merge-search]')).toBeNull();
      expect(section.previousElementSibling?.querySelector('[data-merge-search]')).toBeTruthy();

      const frierenRes = await app.request('/@lin/works/frieren/edit?tab=media');
      expect(frierenRes.status).toBe(200);
      doc.body.innerHTML = await frierenRes.text();
      expect(doc.querySelector('[data-sources-count]')?.textContent?.trim()).toBe('1');
      expect(doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row')).toHaveLength(1);
      expect(doc.querySelectorAll('[data-source-unlink-btn]')).toHaveLength(0);
    } finally {
      await window.happyDOM.close();
    }
  });

  it('redirects namespace:externalId aliases with 302 while preserving query strings', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });

    const r1 = await app.request('/works/steam:632470?lang=en');
    expect(r1.status).toBe(302);
    expect(r1.headers.get('Location')).toBe('/works/disco-elysium?lang=en');

    const r2 = await app.request('/works/steam%3A632470?sort=popular');
    expect(r2.status).toBe(302);
    expect(r2.headers.get('Location')).toBe('/works/disco-elysium?sort=popular');

    const r3 = await app.request('/@lin/works/steam:632470/edit?tab=media');
    expect(r3.status).toBe(302);
    expect(r3.headers.get('Location')).toBe('/@lin/works/disco-elysium/edit?tab=media');
  });

  it('enforces authentication and ownership guards on source link and unlink endpoints', async () => {
    const unauthApp = createWebApp({ allowLiveFetch: false, defaultUserHandle: null });
    const jsonUnauth = await unauthApp.request('/@lin/works/disco-elysium/sources', jsonPost({ sourceInput: 'steam:111' }));
    expect(jsonUnauth.status).toBe(401);

    const formUnauth = await unauthApp.request('/@lin/works/disco-elysium/sources', formPost({ sourceInput: 'steam:111' }));
    expect(formUnauth.status).toBe(302);
    expect(formUnauth.headers.get('Location')).toBe('/login');

    const unlinkUnauth = await unauthApp.request(
      '/@lin/works/disco-elysium/sources/sr-steam-632470/delete',
      formPost({}),
    );
    expect(unlinkUnauth.status).toBe(302);
    expect(unlinkUnauth.headers.get('Location')).toBe('/login');

    const linApp = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const wrongOwnerLink = await linApp.request('/@aki/works/disco-elysium/sources', jsonPost({ sourceInput: 'steam:111' }));
    expect(wrongOwnerLink.status).toBe(403);

    const wrongOwnerUnlink = await linApp.request(
      '/@aki/works/disco-elysium/sources/sr-steam-632470/delete',
      jsonPost({}),
    );
    expect(wrongOwnerUnlink.status).toBe(403);

    const wrongOwnerEdit = await linApp.request('/@aki/works/disco-elysium/edit?tab=media');
    expect(wrongOwnerEdit.status).toBe(403);
  });

  it('supports JSON and form linking, prevents removing the last source, and merges self-owned duplicates with 301', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });

    const linkRes = await app.request('/@lin/works/frieren/sources', jsonPost({ sourceInput: 'imdb:tt999888' }));
    expect(linkRes.status).toBe(200);
    const linkData = (await linkRes.json()) as {
      ok: boolean;
      status: string;
      workId: string;
      sourceRef: { id: string; namespace: string; externalId: string };
    };
    expect(linkData).toMatchObject({
      ok: true,
      status: 'linked',
      workId: 'frieren',
      sourceRef: { namespace: 'imdb', externalId: 'tt999888' },
    });
    expect(
      app.store.state.works.frieren.sourceRefs.some(sr => sr.namespace === 'imdb' && sr.externalId === 'tt999888'),
    ).toBe(true);

    const dupFormRes = await app.request('/@lin/works/frieren/sources', formPost({ sourceInput: 'imdb:tt999888' }));
    expect(dupFormRes.status).toBe(303);
    const dupLocation = dupFormRes.headers.get('Location') ?? '';
    expect(dupLocation).toContain('/@lin/works/frieren/edit?tab=media');
    expect(dupLocation).toContain('sourceStatus=already_linked');

    const unlinkAddedRes = await app.request(
      `/@lin/works/frieren/sources/${encodeURIComponent(linkData.sourceRef.id)}/delete`,
      jsonPost({}),
    );
    expect(unlinkAddedRes.status).toBe(200);
    expect(await unlinkAddedRes.json()).toMatchObject({
      ok: true,
      status: 'unlinked',
      workId: 'frieren',
      removedSourceRefId: linkData.sourceRef.id,
    });

    const onlyRefId = app.store.state.works['invisible-cities'].sourceRefs[0].id;
    const lastUnlinkRes = await app.request(
      `/@lin/works/invisible-cities/sources/${encodeURIComponent(onlyRefId)}/delete`,
      jsonPost({}),
    );
    expect(lastUnlinkRes.status).toBe(400);
    expect(await lastUnlinkRes.json()).toMatchObject({ ok: false, status: 400 });
    expect(app.store.state.works['invisible-cities'].sourceRefs).toHaveLength(1);

    const createRes = await app.request(
      `/works/by-url?${new URLSearchParams({ url: 'https://www.imdb.com/title/tt987654/' })}`,
    );
    expect(createRes.status).toBe(302);
    expect(createRes.headers.get('Location')).toBe('/works/imdb-tt987654');
    const markRes = await app.request('/works/imdb-tt987654/mark', jsonPost({ systemList: 'ready', tags: ['待合并'] }));
    expect(markRes.status).toBe(200);

    const mergeRes = await app.request('/@lin/works/frieren/sources', jsonPost({ sourceInput: 'imdb:tt987654' }));
    expect(mergeRes.status).toBe(200);
    expect(await mergeRes.json()).toMatchObject({
      ok: true,
      status: 'merged',
      workId: 'frieren',
      canonicalKey: 'frieren',
      mergedWorkId: 'imdb-tt987654',
    });
    expect(app.store.state.works['imdb-tt987654']).toBeUndefined();

    const redirectAfterMerge = await app.request('/works/imdb-tt987654?lang=ja');
    expect(redirectAfterMerge.status).toBe(301);
    expect(redirectAfterMerge.headers.get('Location')).toBe('/works/frieren?lang=ja');
  });

  it('handles interactive link, proposed notice, and unlink updates in HappyDOM without dirtying the media tab', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const window = new Window({ url: 'https://example.com/@lin/works/frieren/edit?tab=media' });
    try {
      const doc = window.document;
      const html = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
      doc.documentElement.innerHTML = html;

      const scripts = doc.querySelectorAll('script');
      const lastScript = scripts[scripts.length - 1];
      expect(lastScript?.getAttribute('src')).toBe(getAppJsPath());
      const clientScript = await (await app.request(getAppJsPath())).text();
      expect(clientScript).toContain('data-work-sources-section');

      const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
        if (typeof init?.body === 'string' && init.body.includes('proposed:work')) {
          return new Response(
            JSON.stringify({
              ok: true,
              status: 'proposed',
              workId: 'frieren',
              canonicalKey: 'frieren',
              proposalId: 'prop-mock-1',
              message: '该来源已归属其他成员记录的作品，已提交合并建议等待确认',
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return app.request(input, init);
      });

      new Function(
        'window',
        'document',
        'location',
        'history',
        'localStorage',
        'sessionStorage',
        'fetch',
        'requestAnimationFrame',
        'getComputedStyle',
        'Event',
        'HTMLElement',
        'navigator',
        clientScript,
      )(
        window,
        doc,
        window.location,
        window.history,
        window.localStorage,
        window.sessionStorage,
        fetchMock,
        window.requestAnimationFrame.bind(window),
        window.getComputedStyle.bind(window),
        window.Event,
        window.HTMLElement,
        window.navigator,
      );

      const mediaPanel = doc.querySelector('[data-work-edit-panel="media"]')!;
      const mediaTabBtn = doc.querySelector('[data-work-edit-tab="media"]')!;
      const input = doc.querySelector('[data-source-link-input]') as HappyInput;
      const submitBtn = doc.querySelector('[data-source-link-submit]') as HappyButton;
      const feedback = doc.querySelector('[data-source-feedback]') as HTMLElement;

      input.value = 'imdb:tt777666';
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
      input.dispatchEvent(new window.Event('change', { bubbles: true }));
      expect(mediaPanel.getAttribute('data-panel-dirty')).toBeNull();
      expect(mediaTabBtn.classList.contains('is-dirty')).toBe(false);

      submitBtn.click();
      await vi.waitFor(() => expect(doc.querySelector('[data-sources-count]')?.textContent).toBe('2'));
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row')).toHaveLength(2);
      expect(doc.querySelectorAll('[data-edit-sidebar-sources] .pn-source-pill')).toHaveLength(2);
      expect(feedback.hidden).toBe(false);
      expect(feedback.getAttribute('data-tone')).toBe('success');
      expect(input.value).toBe('');
      expect(doc.querySelectorAll('[data-source-unlink-btn]')).toHaveLength(2);

      input.value = 'proposed:work';
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
      submitBtn.click();
      await vi.waitFor(() => expect(feedback.getAttribute('data-tone')).toBe('info'));
      expect(feedback.hidden).toBe(false);
      expect(doc.querySelector('[data-sources-count]')?.textContent).toBe('2');

      const imdbRow = Array.from(doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row')).find(row =>
        row.textContent?.includes('imdb:tt777666'),
      )!;
      expect(imdbRow).toBeDefined();
      const unlinkBtn = imdbRow.querySelector('[data-source-unlink-btn]') as HappyButton;
      unlinkBtn.click();

      await vi.waitFor(() => expect(doc.querySelector('[data-sources-count]')?.textContent).toBe('1'));
      expect(doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row')).toHaveLength(1);
      expect(doc.querySelectorAll('[data-edit-sidebar-sources] .pn-source-pill')).toHaveLength(1);
      expect(doc.querySelectorAll('[data-source-unlink-btn]')).toHaveLength(0);
      expect(feedback.getAttribute('data-tone')).toBe('success');
    } finally {
      await window.happyDOM.close();
    }
  });
});
