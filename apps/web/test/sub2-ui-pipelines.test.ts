import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { withDisplayContext } from '../src/i18n.js';
import { renderWorkCoverBox, renderWorkCoverImg, renderWorkMiniThumb, resolveWorkCoverUrl } from '../src/views/work-cover.js';
import { renderFilterPopoverShell } from '../src/views/filter-popover-shell.js';
import { renderPopoverControllerScript } from '../src/client/popover-controller.js';
import { renderAjaxActionScript } from '../src/client/ajax-action.js';
import { createStaticRuntimeConfig } from '../src/client/runtime-config.js';

const baseDisplay = { locale: 'zh-CN' as const, viewer: null };

describe('Sub-2 Pipeline A — Unified Work Cover & NSFW Blur Veil (work-cover.ts)', () => {
  it('proxies safe covers, falls back to editorial SVG when missing, and enforces zero-proxy invariant on NSFW', () => {
    const safeRaw = 'https://img1.doubanio.com/view/subject/l/public/safe.jpg';
    const nsfwRaw = 'https://img1.doubanio.com/view/subject/l/public/adult.jpg';

    withDisplayContext({ ...baseDisplay, nsfwMode: 'blur' }, () => {
      const safe = resolveWorkCoverUrl({ coverUrl: safeRaw, fallbackTitle: 'Disco Elysium', fallbackCategory: 'game' });
      expect(safe.src).toBe(`/api/proxy/image?url=${encodeURIComponent(safeRaw)}`);
      expect(safe.noProxy).toBe(false);
      expect(safe.hasArtwork).toBe(true);

      const safeImg = renderWorkCoverImg({ coverUrl: safeRaw, fallbackTitle: 'Disco Elysium', alt: 'Disco Elysium', loading: 'lazy' });
      expect(safeImg).toContain('referrerpolicy="no-referrer"');
      expect(safeImg).toContain(`/api/proxy/image?url=${encodeURIComponent(safeRaw)}`);
      expect(safeImg).not.toContain('data-no-proxy');
      expect(safeImg).not.toContain('data-nsfw-img');

      const fallbackBox = renderWorkCoverBox({ tag: 'a', href: '/works/empty', wrapClass: 'poster-art-wrap', coverUrl: '', fallbackTitle: 'No Art', fallbackCategory: 'book', alt: 'No Art' });
      expect(fallbackBox).toContain('data:image/svg+xml');
      expect(fallbackBox).toContain('referrerpolicy="no-referrer"');
      expect(fallbackBox).not.toContain('is-nsfw-blurred');

      // NSFW blur mode: NEVER proxied even if input was pre-wrapped in /api/proxy/image
      const preProxied = `/api/proxy/image?url=${encodeURIComponent(nsfwRaw)}`;
      const nsfwBlur = renderWorkCoverBox({ tag: 'a', href: '/works/rance', wrapClass: 'poster-art-wrap', coverUrl: preProxied, fallbackTitle: 'Rance', fallbackCategory: 'game', alt: 'Rance', isNsfw: true });
      expect(nsfwBlur).toContain(`src="${nsfwRaw}"`);
      expect(nsfwBlur).not.toContain('/api/proxy/image');
      expect(nsfwBlur).toContain('data-no-proxy="1"');
      expect(nsfwBlur).toContain('data-nsfw-img="1"');
      expect(nsfwBlur).toContain('is-nsfw-blurred');
      expect(nsfwBlur).toContain('data-nsfw-cover="1"');
      expect(nsfwBlur).toContain('data-nsfw-veil');

      // Globally NSFW with personal safe override: unblurred but STILL zero-proxy
      const overrideSafe = renderWorkCoverBox({ tag: 'a', href: '/works/rance', wrapClass: 'poster-art-wrap', coverUrl: nsfwRaw, fallbackTitle: 'Rance', alt: 'Rance', isNsfw: false, noProxy: true });
      expect(overrideSafe).toContain(`src="${nsfwRaw}"`);
      expect(overrideSafe).not.toContain('/api/proxy/image');
      expect(overrideSafe).toContain('data-no-proxy="1"');
      expect(overrideSafe).not.toContain('is-nsfw-blurred');

      // blurOnlyWithArtwork skips blur veil when artwork is missing while preserving zero-proxy
      const noArtNsfw = renderWorkCoverBox({ tag: 'a', href: '/works/n1', blurredTag: 'div', wrapClass: 'tp-ws-thumb-wrap', coverUrl: '', fallbackTitle: 'No Art Adult', fallbackCategory: 'game', alt: 'No Art Adult', isNsfw: true, blurOnlyWithArtwork: true });
      expect(noArtNsfw.startsWith('<a ')).toBe(true);
      expect(noArtNsfw).toContain('data-no-proxy="1"');
      expect(noArtNsfw).not.toContain('is-nsfw-blurred');

      // Mini thumb blurs to frosted eye tile in blur mode
      expect(renderWorkMiniThumb({ coverUrl: nsfwRaw, isNsfw: true })).toContain('data-nsfw-mini-thumb="1"');
    });

    // NSFW show mode: unblurred, zero veil, STILL never proxied
    withDisplayContext({ ...baseDisplay, nsfwMode: 'show' }, () => {
      const nsfwShow = renderWorkCoverBox({ tag: 'div', wrapClass: 'emby-poster-frame', coverUrl: nsfwRaw, fallbackTitle: 'Rance', alt: 'Rance', isNsfw: true });
      expect(nsfwShow).toContain(`src="${nsfwRaw}"`);
      expect(nsfwShow).not.toContain('/api/proxy/image');
      expect(nsfwShow).toContain('data-no-proxy="1"');
      expect(nsfwShow).toContain('data-nsfw-cover="0"');
      expect(nsfwShow).not.toContain('is-nsfw-blurred');
      expect(nsfwShow).not.toContain('data-nsfw-veil');

      const showMini = renderWorkMiniThumb({ coverUrl: nsfwRaw, isNsfw: true });
      expect(showMini).toContain(`src="${nsfwRaw}"`);
      expect(showMini).toContain('data-no-proxy="1"');
      expect(showMini).not.toContain('/api/proxy/image');
    });
  });
});

describe('Sub-2 Pipeline B — Glass Filter Popover Shell & Dismissible Controller', () => {
  it('renders identical shell structure for library and blog filter popovers with active/idle states', () => {
    withDisplayContext(baseDisplay, () => {
      const idleHtml = renderFilterPopoverShell({
        id: 'pn-filter-popover',
        summaryAttr: 'data-pn-filter-summary',
        resetAttr: 'data-pn-filter-reset',
        activeCount: 0,
        totalCount: 12,
        matchedCount: 12,
        bodyHtml: '<div class="pn-filter-section">Body</div>',
      });
      expect(idleHtml).toContain('id="pn-filter-popover"');
      expect(idleHtml).toContain('class="pn-filter-popover"');
      expect(idleHtml).toContain('role="dialog"');
      expect(idleHtml).not.toContain('tabindex=');
      expect(idleHtml).toContain('data-pn-filter-summary');
      expect(idleHtml).toContain('data-total="12"');
      expect(idleHtml).toContain('data-pn-filter-reset disabled');

      const activeMobHtml = renderFilterPopoverShell({
        id: 'pn-mob-lib-filter-popover',
        className: 'tp-mob-filter-popover',
        attrs: 'data-mob-lib-filter-popover',
        tabindex: -1,
        summaryAttr: 'data-mob-lib-filter-summary',
        resetAttr: 'data-mob-filter-reset',
        activeCount: 2,
        totalCount: 12,
        matchedCount: 4,
        bodyHtml: '<div class="pn-filter-section">Mobile Body</div>',
      });
      expect(activeMobHtml).toContain('class="pn-filter-popover tp-mob-filter-popover"');
      expect(activeMobHtml).toContain('tabindex="-1"');
      expect(activeMobHtml).toContain('pn-filter-summary-badge is-active');
      expect(activeMobHtml).toContain('pn-filter-reset-btn is-active');
      expect(activeMobHtml).not.toContain('disabled');
    });
  });

  it('handles toggle, outside click, backdrop consumption, Escape, mutual close, and chrome sync', () => {
    const win = new Window({ url: 'http://localhost/' });
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <button id="trig-a" aria-expanded="false">A</button>
        <div id="pop-a" class="pn-filter-popover">
          <span class="pn-filter-summary-badge" data-tpl-all="全部 {total}" data-tpl-active="已选 {selected} · {matched}" data-total="10">全部 10</span>
          <button class="pn-filter-reset-btn" disabled>重置</button>
        </div>
        <span id="badge-a" hidden>0</span>
        <button id="trig-b" aria-expanded="false">B</button>
        <div id="pop-b" class="pn-filter-popover">B body</div>
        <div id="backdrop" data-mob-filter-backdrop></div>
        <div id="outside">Outside</div>
      `;
      const script = `${renderPopoverControllerScript()}
        document.addEventListener('click', (e) => { if (handlePopoverOutsideClick(e.target)) return; });`;
      new Function('window', 'document', script)(win, doc);

      const ctrl = (win as unknown as { __tpPopovers: Record<string, (...args: unknown[]) => unknown> }).__tpPopovers;
      const trigA = doc.getElementById('trig-a') as HappyElement;
      const popA = doc.getElementById('pop-a') as HappyElement;
      const badgeA = doc.getElementById('badge-a') as HappyElement;
      const trigB = doc.getElementById('trig-b') as HappyElement;
      const popB = doc.getElementById('pop-b') as HappyElement;

      let focusedA = false;
      trigA.focus = () => { focusedA = true; };

      ctrl.register({
        id: 'pop-a',
        isOpen: () => popA.classList.contains('is-open'),
        contains: (t: Node) => popA.contains(t) || trigA.contains(t),
        getTrigger: () => trigA,
        backdropSelector: '[data-mob-filter-backdrop]',
        restoreFocusOnBackdrop: true,
        close: (rf: boolean) => { popA.classList.remove('is-open'); if (rf) trigA.focus(); },
      });
      ctrl.register({
        id: 'pop-b',
        isOpen: () => popB.classList.contains('is-open'),
        contains: (t: Node) => popB.contains(t) || trigB.contains(t),
        getTrigger: () => trigB,
        close: () => { popB.classList.remove('is-open'); },
      });

      // Open A + sync chrome
      popA.classList.add('is-open');
      ctrl.syncFilterChrome({ root: popA, trigger: trigA, badge: badgeA, activeCount: 1, matchedCount: 3, totalCount: 10, isOpen: true, canReset: true });
      expect(trigA.getAttribute('aria-expanded')).toBe('true');
      expect(badgeA.hidden).toBe(false);
      expect(badgeA.textContent).toBe('1');
      expect(popA.querySelector('.pn-filter-summary-badge')?.textContent).toBe('已选 1 · 3');
      expect((popA.querySelector('.pn-filter-reset-btn') as HTMLButtonElement).disabled).toBe(false);

      // Mutual close when opening B
      ctrl.closeAll('pop-b', false);
      popB.classList.add('is-open');
      ctrl.setExpanded(trigB, true);
      expect(popA.classList.contains('is-open')).toBe(false);
      expect(trigA.getAttribute('aria-expanded')).toBe('false');
      expect(popB.classList.contains('is-open')).toBe(true);

      // Outside click closes B
      (doc.getElementById('outside') as HappyElement).click();
      expect(popB.classList.contains('is-open')).toBe(false);
      expect(trigB.getAttribute('aria-expanded')).toBe('false');

      // Escape closes A and restores focus
      popA.classList.add('is-open');
      ctrl.setExpanded(trigA, true);
      focusedA = false;
      doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      expect(popA.classList.contains('is-open')).toBe(false);
      expect(trigA.getAttribute('aria-expanded')).toBe('false');
      expect(focusedA).toBe(true);

      // Backdrop click closes A, restores focus, and reports consumedBackdrop = true
      popA.classList.add('is-open');
      focusedA = false;
      const consumed = ctrl.handleOutsideClick(doc.getElementById('backdrop'));
      expect(consumed).toBe(true);
      expect(popA.classList.contains('is-open')).toBe(false);
      expect(focusedA).toBe(true);
    } finally {
      win.happyDOM.close();
    }
  });
});

describe('Sub-2 Pipeline C — Unified Optimistic AJAX Action Helper (ajax-action.ts)', () => {
  function bootAjaxHarness() {
    const win = new Window({ url: 'http://localhost/works/test?tab=1' });
    const doc = win.document;
    doc.body.innerHTML = '<button id="act-btn">Like</button>';
    const TP_CFG = { loginPath: '/login', i18nStrings: {} };
    const toasts: Array<{ message: string; tone?: string }> = [];
    const clearSoftNav = vi.fn();
    (win as unknown as { __tpClearSoftNavCache: () => void }).__tpClearSoftNavCache = clearSoftNav;
    const script = renderAjaxActionScript(createStaticRuntimeConfig());
    const mockFetch = vi.fn();
    new Function('window', 'document', 'location', 'TP_CFG', 'fetch', 'showToast', script)(
      win,
      doc,
      win.location,
      TP_CFG,
      mockFetch,
      (opts: { message: string; tone?: string }) => toasts.push(opts),
    );
    const run = (win as unknown as { __tpRunOptimisticAction: (opts: Record<string, unknown>) => Promise<unknown> }).__tpRunOptimisticAction;
    return { win, doc, btn: doc.getElementById('act-btn') as HTMLButtonElement, run, mockFetch, toasts, clearSoftNav };
  }

  it('applies optimistic state, deduplicates concurrent double-clicks, and commits on success', async () => {
    const h = bootAjaxHarness();
    try {
      let resolveFetch!: (res: Response) => void;
      h.mockFetch.mockImplementationOnce(() => new Promise<Response>((r) => { resolveFetch = r; }));

      let uiCount = 0;
      const p1 = h.run({
        label: 'Test like',
        url: '/api/reviews/r1/like',
        lockEl: h.btn,
        lockMode: 'busy',
        optimistic: () => { uiCount = 1; },
        rollback: () => { uiCount = 0; },
        validate: (d: { liked?: boolean } | null) => Boolean(d && typeof d.liked === 'boolean'),
        commit: (d: { likeCount: number }) => { uiCount = d.likeCount; },
        successToast: 'Liked',
        errorToast: 'Failed',
      });
      // Optimistic state is immediate & button is busy-locked
      expect(uiCount).toBe(1);
      expect(h.btn.dataset.busy).toBe('1');

      // Double-click while in flight is ignored without a second fetch
      const p2 = h.run({
        label: 'Test like dup',
        url: '/api/reviews/r1/like',
        lockEl: h.btn,
        lockMode: 'busy',
        optimistic: () => { uiCount = 99; },
      });
      expect(await p2).toBeNull();
      expect(h.mockFetch).toHaveBeenCalledTimes(1);
      expect(uiCount).toBe(1);

      resolveFetch(new Response(JSON.stringify({ ok: true, liked: true, likeCount: 5 }), { status: 200 }));
      await p1;
      expect(uiCount).toBe(5);
      expect(h.btn.dataset.busy).toBeUndefined();
      expect(h.clearSoftNav).toHaveBeenCalledTimes(1);
      expect(h.toasts).toEqual([{ message: 'Liked' }]);
    } finally {
      h.win.happyDOM.close();
    }
  });

  it('rolls back optimistic state and emits error toast on HTTP failure or network error', async () => {
    const h = bootAjaxHarness();
    try {
      h.mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ ok: false }), { status: 500 }));
      let state = 'off';
      await h.run({
        label: 'Pref fail',
        url: '/api/me/preferences',
        method: 'PATCH',
        body: { nsfwMode: 'show' },
        lockEl: h.btn,
        lockMode: 'disabled',
        optimistic: () => { state = 'on'; },
        rollback: () => { state = 'off'; },
        errorToast: 'Save failed',
      });
      expect(state).toBe('off');
      expect(h.btn.disabled).toBe(false);
      expect(h.toasts).toEqual([{ message: 'Save failed', tone: 'error' }]);

      // 401 rolls back without error toast and redirects to login
      h.mockFetch.mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }));
      let state401 = 'off';
      await h.run({
        label: 'Pref 401',
        url: '/api/me/preferences',
        lockKey: 'pref-401',
        optimistic: () => { state401 = 'on'; },
        rollback: () => { state401 = 'off'; },
        errorToast: 'Should not fire',
      });
      expect(state401).toBe('off');
      expect(h.toasts).toHaveLength(1);
      expect(h.win.location.href).toContain('/login?returnTo=%2Fworks%2Ftest%3Ftab%3D1');
    } finally {
      h.win.happyDOM.close();
    }
  });
});
