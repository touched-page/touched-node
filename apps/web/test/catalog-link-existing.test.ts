import { Window, type HTMLElement, type HTMLInputElement } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import { renderCatalogLinkExistingScript } from '../src/client/catalog-link-existing.js';
import { renderCatalogRenderHelpersScript } from '../src/client/catalog-render-helpers.js';

const title = '阿兹特克的永生者';
const publicId = 'abcdefgh';
const workId = 'work-internal';
const weread = {
  namespace: 'weread', externalId: 'weread-id', canonicalUrl: 'https://weread.qq.com/web/reader/weread-id',
  title, primaryTitle: title, mediaType: 'book', subtype: 'book',
};
const qidian = {
  namespace: 'qidian', externalId: '1015648531', canonicalUrl: 'https://book.qidian.com/info/1015648531/',
  title, primaryTitle: title, mediaType: 'book', subtype: 'web_novel',
  existingPublicId: publicId, existingWorkId: workId, inLibrary: true,
};

function createPicker(win: Window, fetch: (url: string, init?: RequestInit) => Promise<Response>, withOverlay: boolean, withLocal = false) {
  const { setup, catalogClick, after } = renderCatalogLinkExistingScript('/login?returnTo=');
  win.document.body.innerHTML = '<main data-works-search-page><div data-ws-local-results></div><div data-ws-external-results></div></main>';
  if (withLocal) {
    win.document.querySelector('[data-ws-local-results]')!.innerHTML = `<article data-ws-work-id="${publicId}" data-ws-work-title="${title}" data-ws-work-category="book" data-ws-work-cat="网文"></article>`;
  }
  // Execute the emitted script and real catalog row renderer without making
  // network requests to the external providers.
  new Function('window', 'document', 'fetch', 'candidates', 'stale', `
    const TP_CATALOG_STR = { linkInLibraryTag: '已入库', addedBadge: '✓ 已入库', linkExistingBtn: '关联已有' };
    const TP_CATALOG_SOURCE_META = { weread: { name: '微信读书' }, qidian: { name: '起点' } };
    const TP_CATALOG_MEDIA_LABELS = { book: '书籍', web_novel: '网文' };
    const tpCatalogCandidates = new Map();
    let tpCatalogCandidateSeq = 0;
    const abortQuietly = (ctrl) => ctrl?.abort();
    const renderSourceBadgeSvgClient = () => '';
    const isCatalogCandidateNsfw = () => false;
    const escapeClientHtml = (s) => String(s ?? '');
    ${setup}
    ${renderCatalogRenderHelpersScript()}
    ${after}
    document.addEventListener('click', (e) => { ${catalogClick} });
    renderCatalogCandidateRowsHtml([stale], 'page');
    document.querySelector('[data-ws-external-results]').innerHTML = renderCatalogCandidateRowsHtml(candidates, 'page');
  `)(win, win.document, fetch, withOverlay ? [weread, qidian] : [weread], {
    ...qidian, existingPublicId: 'stalewrk', existingWorkId: 'stale-internal',
  });
}

describe('catalog link picker automatic suggestions', () => {
  it.each([[true, false], [false, false], [true, true]])('links the exact-title Qidian work without typing (overlay: %s, current local row: %s)', async (withOverlay, withLocal) => {
    const win = new Window({ url: 'https://touched.page/works/search' });
    const { document } = win;
    const search = Promise.withResolvers<Response>();
    const fetch = vi.fn((url: string, _init?: RequestInit) => url.startsWith('/works/search?')
      ? search.promise
      : Promise.resolve(Response.json({ ok: true, canonicalKey: publicId })));
    try {
      createPicker(win, fetch, withOverlay, withLocal);
      document.querySelector<HTMLElement>('[data-catalog-link-existing]')!.click();
      const pop = document.querySelector('[data-ws-link-popover]')!;
      const input = pop.querySelector<HTMLInputElement>('[data-ws-link-search]')!;
      const getOptions = () => [...pop.querySelectorAll<HTMLElement>('[data-ws-link-target]')];
      expect(input.value).toBe('');
      expect(getOptions().map((option) => option.getAttribute('data-ws-link-target'))).toEqual(withOverlay ? [publicId] : []);
      if (withOverlay) expect(getOptions()[0].textContent).toBe(`${title}已入库 · 起点 · 网文`);
      expect(fetch).toHaveBeenCalledExactlyOnceWith(
        '/works/search?' + new URLSearchParams({ format: 'json', q: title, limit: '8' }), expect.anything(),
      );

      const firstFocus = getOptions()[0] || input;
      firstFocus.focus();
      // The server normally returns the public key; with an overlay, use the
      // internal ID here to exercise dedup across the two known identities.
      search.resolve(Response.json({ works: [
        { id: withOverlay ? workId : publicId, title, category: 'book', subtype: 'web_novel', inLibrary: true },
      ] }));
      await search.promise;
      // Allow the response and JSON continuations to run before asserting focus.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      expect(input.value).toBe('');
      expect(getOptions()).toHaveLength(1);
      const [target] = getOptions();
      expect(target.getAttribute('data-ws-link-target')).toBe(publicId);
      expect(target.textContent).toBe(`${title}已入库 · ${withOverlay ? '起点 · ' : ''}网文`);
      expect(target.closest('[data-ws-link-group]')?.getAttribute('data-ws-link-group')).toBe('matched');
      expect(document.activeElement).toBe(withOverlay ? target : input);

      target.click();
      await vi.waitFor(() => expect(document.querySelector('[data-catalog-namespace="weread"] [data-ws-linked="linked"]')?.getAttribute('href')).toBe(`/works/${publicId}`));
      expect(fetch).toHaveBeenLastCalledWith(`/works/${publicId}/link-source`, expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"namespace":"weread"'),
      }));
    } finally {
      await win.happyDOM.close();
    }
  });

  it('aborts pre-search immediately on input or dismissal and ignores a late pre-search response', async () => {
    const win = new Window({ url: 'https://touched.page/works/search' });
    const { document } = win;
    const search = Promise.withResolvers<Response>();
    const fetch = vi.fn((_url: string, _init?: RequestInit) => search.promise);
    try {
      createPicker(win, fetch, false);
      const trigger = document.querySelector<HTMLElement>('[data-catalog-link-existing]')!;
      trigger.click();
      const input = document.querySelector<HTMLInputElement>('[data-ws-link-search]')!;
      input.value = 'different title';
      input.dispatchEvent(new win.Event('input', { bubbles: true }));
      expect(fetch.mock.calls[0][1]?.signal?.aborted).toBe(true);
      search.resolve(Response.json({ works: [{ id: publicId, title, category: 'book' }] }));
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      expect(document.querySelector('[data-ws-link-target]')).toBeNull();
      expect(fetch).toHaveBeenCalledTimes(1);

      trigger.click();
      trigger.click();
      trigger.click();
      expect(fetch.mock.calls[1][1]?.signal?.aborted).toBe(true);
      expect(document.querySelector('[data-ws-link-popover]')).toBeNull();
    } finally {
      await win.happyDOM.close();
    }
  });
});
