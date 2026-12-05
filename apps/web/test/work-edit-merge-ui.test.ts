import { Window } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import { renderWorkEditConsensusScript } from '../src/client/work-edit-consensus.js';
import { renderWorkEditMergeScript } from '../src/client/work-edit-merge.js';
import { renderWorkEditSources } from '../src/client/work-edit-sources.js';
import type { ClientScriptConfig } from '../src/client/index.js';
import type { DemoUserState, DemoUserStudy, DemoWork } from '../src/data.js';
import type { WorkPendingConsensusProposal } from '../src/data/work-merge.js';
import { withDisplayContext } from '../src/i18n.js';
import { renderWorkEditConsensusSlot } from '../src/views/work-edit-consensus.js';
import { findWorkDuplicates, renderWorkEditMergeDialog, renderWorkEditMergeRegion } from '../src/views/work-edit-merge.js';
import { renderWorkEditSourcesSection } from '../src/views/work-edit-sources.js';
import { renderWorkEditPage } from '../src/views/work-edit.view.js';

const base = '/@lin/works/current';
const source = { id: 'steam-source', namespace: 'steam', externalId: '42', canonicalUrl: 'https://store.steampowered.com/app/42/' };
const work = (id: string, overrides: Partial<DemoWork> = {}): DemoWork => ({
  id, primaryTitle: 'Steins;Gate', titlesI18n: {}, category: 'game', subtype: '',
  releaseYear: 2009, creatorText: '', ratingAverage: '', ratingCount: 0,
  sourceRefs: [], topicTags: [], impressions: [], articles: [], ...overrides,
});
const state = (workId: string, overrides: Partial<DemoUserState> = {}): DemoUserState => ({
  id: `state-${workId}`, workId, workTitle: 'Steins;Gate', category: 'game', status: '',
  summaryNote: '', reconsumeCount: 0, workUrl: `/works/${workId}`, discussUrl: '', updatedAt: '',
  ...overrides,
});
const current = work('current', { sourceRefs: [source, { ...source, id: 'vndb-source', namespace: 'vndb' }] });
const duplicate = work('duplicate', { primaryTitle: '命运石之门', titlesI18n: { en: ['ＳＴＥＩＮＳ;ＧＡＴＥ'] } });
const manualOnly = work('manual', { primaryTitle: 'Unrelated Title', category: 'book', titlesI18n: { ja: ['検索用別名'] } });
const foreign = work('foreign', { primaryTitle: 'Do not serialize outside the owner library' });
const currentState = state('current', { summaryNote: 'Current private review' });
const libraryStates = [currentState, state('duplicate', { rating: 5, summaryNote: 'Candidate private review' }), state('manual')];
const libraryWorks = [current, duplicate, manualOnly, foreign];
const opts = { handle: 'lin', work: current, state: currentState, libraryWorks, libraryStates, active: true };

describe('Wave 5 editor merge UI', () => {
  it('requires exact normalized title overlap, compatible category/year and an eligible pair', () => {
    const candidates = [
      current, duplicate, work('prefix', { primaryTitle: 'Steins;Gate Zero' }),
      work('wrong-category', { category: 'screen' }), work('other-category', { category: 'other' }),
      work('remake', { releaseYear: 2021 }), work('edge', { releaseYear: 2012 }),
      work('unknown-year', { releaseYear: 0 }), work('blocked'),
    ];
    expect(findWorkDuplicates(current, candidates, new Set(['blocked'])).map((w) => w.id))
      .toEqual(['duplicate', 'other-category', 'edge', 'unknown-year']);
  });

  it('keeps actor-dismissed works in owner-only manual search and excludes hard locks', async () => {
    const study = { handle: 'lin', states: libraryStates, topics: [] } as unknown as DemoUserStudy;
    const vm = {
      display: { locale: 'en', viewer: { handle: 'lin', displayName: 'Lin' }, avatars: {} },
      handle: 'lin', study, work: current, mergeLibraryWorks: libraryWorks, hasMergeSnapshot: true,
    };
    const win = new Window({ settings: { disableJavaScriptEvaluation: true } });
    try {
      win.document.write(renderWorkEditPage({ ...vm, activeTab: 'media', duplicateDismissedWorkIds: ['duplicate'], mergeBlockedWorkIds: ['manual'] }));
      const region = win.document.querySelector('[data-work-merge]')!;
      expect(region.querySelector('[role="note"]')?.textContent).toContain('merge history');
      expect(region.querySelector('[data-merge-suggestion]')).toBeNull();
      expect(region.querySelector('[data-merge-search]')).not.toBeNull();
      expect(region.nextElementSibling?.matches('[data-work-sources-section]')).toBe(true);
      const panel = win.document.querySelector('[data-work-edit-panel="media"]')!;
      expect(panel.firstElementChild?.querySelector('[data-edit-custom-title-input]')).not.toBeNull();
      expect(panel.querySelector('.pn-edit-aliases-sec [data-edit-alias-input]')).not.toBeNull();
      const entries = JSON.parse(region.getAttribute('data-merge-library') || '{}').entries;
      expect(entries.map((entry: { id: string }) => entry.id)).toEqual(['duplicate']);
      expect(win.document.querySelectorAll('[data-source-split]')).toHaveLength(0);
      expect(win.document.querySelectorAll('[data-source-unlink-btn]')).toHaveLength(2);
      const labels = (selector: string) => Array.from(win.document.querySelectorAll(selector)).map((node) => node.textContent);
      const autonyms = ['简体', '繁體', '日本語', '한국어', 'EN'];
      expect(labels('[data-hl-select] option')).toEqual(autonyms);
      expect(win.document.querySelector('[data-edit-alias-locale]')).toBeNull();
      expect(renderWorkEditPage({ ...vm, activeTab: 'general' })).not.toContain('Candidate private review');
      expect(renderWorkEditPage({ ...vm, activeTab: 'media', display: { ...vm.display, viewer: null } })).not.toContain('Candidate private review');
    } finally {
      await win.happyDOM.close();
    }
  });
});

function setup(
  restored?: string,
  active = true,
  pageWork = current,
  showRegion = true,
  proposals: readonly WorkPendingConsensusProposal[] = [],
  locale: 'en' | 'zh-CN' = 'en',
) {
  const url = 'https://touched.page' + base + '/edit?tab=media';
  const win = new Window({ url });
  win.document.body.innerHTML = withDisplayContext({ locale }, () => `
    <section data-work-edit-panel="media"${active ? '' : ' hidden'}>
      ${showRegion ? renderWorkEditMergeRegion({ ...opts, active, work: pageWork }) : ''}
      ${renderWorkEditSourcesSection({ handle: 'lin', work: current, canMerge: true })}
      ${renderWorkEditConsensusSlot({ handle: 'lin', workId: pageWork.id, proposals })}
    </section>${renderWorkEditMergeDialog('/@lin/works/' + pageWork.id)}`);
  if (restored) win.sessionStorage.setItem('tp-editor-merge-toast-v1', restored);
  const location = { search: '?tab=media', assign: vi.fn(), reload: vi.fn() };
  const clearCache = vi.fn();
  Object.assign(win, { __tpClearSoftNavCache: clearCache });
  const fetch = vi.fn();
  const toast = vi.fn();
  const sourcesScript = renderWorkEditSources({
    i18nStrings: { sourceNames: { steam: 'Steam', vndb: 'VNDB' } },
  } as unknown as ClientScriptConfig);
  new Function(
    'window', 'document', 'location', 'fetch', 'showToast', 'CustomEvent',
    renderWorkEditMergeScript() + renderWorkEditConsensusScript() + sourcesScript,
  )(
    win, win.document, location, fetch, toast, win.CustomEvent,
  );
  const click = (selector: string) => win.document.querySelector<import('happy-dom').HTMLElement>(selector)!.click();
  return { win, doc: win.document, click, fetch, toast, location, clearCache };
}

describe('Wave 5 editor merge interactions', () => {
  it('suggests the more complete work, requires a review choice, and undoes at the originating base', async () => {
    const ui = setup();
    try {
      expect(ui.doc.querySelector('[data-merge-suggestion] strong')?.textContent).toBe('ＳＴＥＩＮＳ;ＧＡＴＥ');
      expect(ui.doc.querySelector('[data-merge-pick="duplicate"]')?.classList.contains('tp-btn-solid')).toBe(true);
      expect(ui.doc.querySelector('[data-merge-dismiss="duplicate"]')?.classList.contains('tp-btn-sm')).toBe(true);
      ui.click('[data-merge-pick="duplicate"]');
      const dialog = ui.doc.querySelector('dialog')!;
      await vi.waitFor(() => expect(dialog.hasAttribute('open')).toBe(true));
      expect(dialog.querySelector('[data-merge-primary="duplicate"] img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
      expect(dialog.querySelector('[data-merge-primary="duplicate"]')?.getAttribute('aria-pressed')).toBe('true');
      expect(dialog.querySelector('[data-merge-submit]')?.hasAttribute('disabled')).toBe(true);
      ui.click('[data-merge-review="a"]');
      ui.fetch.mockResolvedValueOnce(Response.json({ revisionId: 'rev', mergedWorkId: 'duplicate' }));
      ui.click('[data-merge-submit]');
      await vi.waitFor(() => expect(ui.location.assign).toHaveBeenCalledWith('/@lin/works/duplicate/edit?tab=media'));
      expect(ui.fetch.mock.calls[0][0]).toBe(base + '/merge');
      expect(JSON.parse(ui.fetch.mock.calls[0][1].body)).toEqual({ otherWorkId: 'duplicate', primaryWorkId: 'duplicate', reviewChoice: 'secondary' });
      const notice = JSON.parse(ui.win.sessionStorage.getItem('tp-editor-merge-toast-v1')!);
      expect(notice.base).toBe('/@lin/works/duplicate');
      const restored = setup(JSON.stringify(notice), true, duplicate);
      try {
        restored.fetch.mockResolvedValueOnce(Response.json({ ok: true }));
        await restored.toast.mock.lastCall![0].onAction();
        expect(restored.fetch.mock.calls[0][0]).toBe(base + '/merge-undo');
        expect(JSON.parse(restored.fetch.mock.calls[0][1].body)).toEqual({ revisionId: 'rev' });
        expect(restored.win.sessionStorage.getItem('tp-editor-merge-toast-v1')).toContain('undone');
      } finally {
        await restored.win.happyDOM.close();
      }
    } finally {
      await ui.win.happyDOM.close();
    }
  });

  it('searches aliases across categories, dismisses and refreshes the current editor after source split', async () => {
    const ui = setup();
    try {
      ui.click('[data-merge-search]');
      const input = ui.doc.querySelector<import('happy-dom').HTMLInputElement>('[data-merge-search-input]')!;
      await vi.waitFor(() => expect(ui.doc.activeElement).toBe(input));
      input.value = '検索用別名';
      input.dispatchEvent(new ui.win.Event('input', { bubbles: true }));
      expect(ui.doc.querySelector('[data-merge-results] [data-merge-pick="manual"]')).not.toBeNull();
      ui.click('[data-merge-results] [data-merge-pick="manual"]');
      expect(ui.doc.querySelector('[data-merge-reviews]')?.hasAttribute('hidden')).toBe(true);
      ui.click('[data-merge-close]');
      ui.fetch.mockResolvedValueOnce(Response.json({ ok: true }));
      ui.click('[data-merge-dismiss="duplicate"]');
      await vi.waitFor(() => expect(ui.doc.querySelector('[data-merge-suggestion]')).toBeNull());
      expect(ui.doc.querySelector('[data-merge-search]')).not.toBeNull();
      expect(ui.fetch.mock.calls[0][0]).toBe(base + '/merge-dismiss');
      expect(JSON.parse(ui.fetch.mock.calls[0][1].body)).toEqual({ otherWorkId: 'duplicate' });
      ui.fetch.mockResolvedValueOnce(Response.json({
        ok: true,
        status: 'split',
        workId: 'current',
        canonicalKey: 'current',
        removedSourceRefId: 'vndb-source',
        splitWorkSlug: 'split-work',
        splitWorkUrl: '/works/split-work',
        stateMoved: false,
        message: 'Source split into a separate work',
      }));
      ui.click('[data-source-unlink-btn="vndb-source"]');
      await vi.waitFor(() => expect(ui.doc.querySelectorAll('[data-work-sources-list] .pn-edit-source-row')).toHaveLength(1));
      expect(ui.clearCache).toHaveBeenCalledOnce();
      expect(ui.fetch.mock.calls[1][0]).toBe(base + '/sources/vndb-source/delete');
      expect(ui.toast).toHaveBeenLastCalledWith(expect.objectContaining({
        message: 'Source split into a separate work',
        tone: 'success',
        actionLabel: 'View →',
        actionHref: '/works/split-work',
      }));
    } finally {
      await ui.win.happyDOM.close();
    }
  });

  it('hydrates the merge region when the existing in-place editor switch reveals Media', async () => {
    const ui = setup(undefined, false);
    try {
      expect(ui.doc.querySelector('[data-merge-unloaded]')).not.toBeNull();
      expect(ui.fetch).not.toHaveBeenCalled();
      ui.fetch.mockResolvedValueOnce(new Response(renderWorkEditMergeRegion(opts)));
      ui.doc.querySelector('[data-work-edit-panel="media"]')!.removeAttribute('hidden');
      await vi.waitFor(() => expect(ui.doc.querySelector('[data-merge-suggestion="duplicate"]')).not.toBeNull());
      expect(ui.fetch.mock.calls[0][0]).toBe(base + '/edit?tab=media');
    } finally {
      await ui.win.happyDOM.close();
    }
  });

  it('opens a detached editor when the actor state moved and surfaces split Toast even without a region', async () => {
    const ui = setup();
    try {
      ui.fetch.mockResolvedValueOnce(Response.json({
        ok: true,
        status: 'split',
        workId: 'detached',
        canonicalKey: 'detached',
        removedSourceRefId: 'vndb-source',
        splitWorkSlug: 'current',
        splitWorkUrl: '/works/current',
        redirectWorkPublicId: 'detached',
        stateMoved: true,
        message: 'Source split into a separate work',
      }));
      ui.click('[data-source-unlink-btn="vndb-source"]');
      await vi.waitFor(() => expect(ui.location.assign).toHaveBeenCalledWith('/@lin/works/detached/edit?tab=media'));
      const savedToast = ui.win.sessionStorage.getItem('tp-editor-source-toast-v1')!;
      expect(savedToast).toBeTruthy();
      const nextWin = new Window({ url: 'https://touched.page/@lin/works/detached/edit?tab=media' });
      try {
        nextWin.sessionStorage.setItem('tp-editor-source-toast-v1', savedToast);
        const nextToast = vi.fn();
        const sourcesScript = renderWorkEditSources({
          i18nStrings: { sourceNames: { steam: 'Steam', vndb: 'VNDB' } },
        } as unknown as ClientScriptConfig);
        new Function('window', 'document', 'location', 'fetch', 'showToast', 'CustomEvent', sourcesScript)(
          nextWin, nextWin.document, { search: '?tab=media', assign: vi.fn(), reload: vi.fn() }, vi.fn(), nextToast, nextWin.CustomEvent,
        );
        expect(nextToast).toHaveBeenLastCalledWith(expect.objectContaining({
          message: 'Source split into a separate work',
          actionLabel: 'View →',
          actionHref: '/works/current',
        }));
      } finally {
        await nextWin.happyDOM.close();
      }
    } finally {
      await ui.win.happyDOM.close();
    }
  });

  it('offers refresh, not Undo again, when a later change prevents undo', async () => {
    const ui = setup(JSON.stringify({ base, undoBase: base, key: 'success', revisionId: 'rev', expires: Date.now() + 10000 }));
    try {
      ui.fetch.mockResolvedValueOnce(Response.json({ error: 'merge_undo_conflict' }, { status: 409 }));
      await ui.toast.mock.lastCall![0].onAction();
      expect(ui.toast.mock.lastCall![0]).toMatchObject({ actionLabel: 'Refresh page', message: expect.stringContaining('can no longer be undone') });
      ui.toast.mock.lastCall![0].onAction();
      expect(ui.location.reload).toHaveBeenCalledOnce();
      expect(ui.fetch).toHaveBeenCalledOnce();
    } finally {
      await ui.win.happyDOM.close();
    }
  });

  it('rolls back a dismissed suggestion after a conflict and surfaces pending merges distinctly', async () => {
    const ui = setup();
    try {
      ui.fetch.mockResolvedValueOnce(Response.json({ error: 'merge_locked' }, { status: 409 }));
      ui.click('[data-merge-dismiss="duplicate"]');
      const row = ui.doc.querySelector('[data-merge-suggestion="duplicate"]')!;
      expect(row.hasAttribute('hidden')).toBe(true);
      await vi.waitFor(() => expect(row.hasAttribute('hidden')).toBe(false));
      expect(ui.toast.mock.lastCall![0]).toMatchObject({ actionLabel: 'Refresh page' });
      ui.click('[data-merge-pick="duplicate"]');
      await vi.waitFor(() => expect(ui.doc.querySelector('dialog')?.hasAttribute('open')).toBe(true));
      ui.click('[data-merge-primary="current"]');
      ui.click('[data-merge-review="concat"]');
      ui.fetch.mockResolvedValueOnce(Response.json({ revisionId: 'rev-pending', mergedWorkId: 'current', pending: true }));
      ui.click('[data-merge-submit]');
      await vi.waitFor(() => expect(ui.location.assign).toHaveBeenCalledWith(base + '/edit?tab=media'));
      const pending = setup(ui.win.sessionStorage.getItem('tp-editor-merge-toast-v1')!);
      try {
        expect(pending.toast.mock.lastCall![0]).toMatchObject({ message: expect.stringContaining('public merge is pending'), tone: 'info', actionLabel: 'Undo' });
      } finally {
        await pending.win.happyDOM.close();
      }
    } finally {
      await ui.win.happyDOM.close();
    }
  });

  it.each([
    ['merge_topic_privacy_conflict', 409, 'non-public topic'],
    ['split_topic_privacy_conflict', 409, 'non-public topic'],
    ['shared_split_forbidden', 403, 'publishing eligibility'],
  ] as const)('shows a specific error without an unrelated refresh for %s', async (error, status, message) => {
    const ui = setup();
    try {
      ui.fetch.mockResolvedValueOnce(Response.json({ ok: false, error }, { status }));
      if (error.startsWith('merge_')) {
        ui.click('[data-merge-pick="duplicate"]');
        await vi.waitFor(() => expect(ui.doc.querySelector('dialog')?.hasAttribute('open')).toBe(true));
        ui.click('[data-merge-review="a"]');
        ui.click('[data-merge-submit]');
      } else {
        ui.click('[data-source-unlink-btn="vndb-source"]');
      }
      await vi.waitFor(() => expect(ui.toast).toHaveBeenCalledWith({ message: expect.stringContaining(message), tone: 'error' }));
      expect(ui.location.assign).not.toHaveBeenCalled();
    } finally {
      await ui.win.happyDOM.close();
    }
  });

  it('hides pending consensus section when empty and renders in-place row on split_proposed without error', async () => {
    const ui = setup(undefined, true, current, true, [], 'zh-CN');
    try {
      expect(ui.doc.querySelector('[data-work-consensus-section]')).toBeNull();
      expect(ui.doc.querySelector('[data-work-consensus-slot]')?.hasAttribute('hidden')).toBe(true);
      const splitProposal: WorkPendingConsensusProposal = {
        id: 'prop-split-1',
        kind: 'split',
        sourceNamespace: 'vndb',
        sourceExternalId: '42',
        targetWorkSlug: 'current',
        targetWorkTitle: 'Steins;Gate',
        yesCount: 1,
        noCount: 3,
        quorum: 3,
        viewerVote: 'yes',
        status: 'pending',
      };
      ui.fetch.mockResolvedValueOnce(Response.json({
        ok: true,
        status: 'split_proposed',
        proposalId: splitProposal.id,
        yesCount: 1,
        noCount: 3,
        quorum: 3,
        viewerVote: 'yes',
        proposal: splitProposal,
      }));
      ui.click('[data-source-unlink-btn="vndb-source"]');
      await vi.waitFor(() => expect(ui.doc.querySelector('[data-consensus-proposal="prop-split-1"]')).not.toBeNull());
      expect(ui.doc.querySelector('[data-work-consensus-slot]')?.hasAttribute('hidden')).toBe(false);
      expect(ui.doc.querySelector('[data-consensus-tally]')?.textContent).toContain('支持拆分 1 · 保留合并 3');
      expect(ui.doc.querySelector('[data-consensus-vote="yes"]')?.textContent).toBe('支持拆分');
      expect(ui.doc.querySelector('[data-consensus-vote="no"]')?.textContent).toBe('保留合并');
      expect(ui.doc.querySelector('[data-consensus-vote="yes"]')?.getAttribute('aria-pressed')).toBe('true');
      expect(ui.doc.querySelector('[data-consensus-vote="no"]')?.getAttribute('aria-pressed')).toBe('false');
      expect(ui.toast).toHaveBeenCalledWith({ message: '已提交拆分共识投票', tone: 'info' });
      expect(ui.location.assign).not.toHaveBeenCalled();
    } finally {
      await ui.win.happyDOM.close();
    }
  });

  it('handles AJAX consensus-vote updates in-place and navigates cleanly on merged / split completion', async () => {
    const mergeProposal: WorkPendingConsensusProposal = {
      id: 'prop-merge-1',
      kind: 'merge',
      sourceNamespace: 'steam',
      sourceExternalId: '42',
      sourceCanonicalUrl: 'https://store.steampowered.com/app/42/',
      targetWorkSlug: 'duplicate',
      targetWorkTitle: '白色相簿2',
      yesCount: 1,
      noCount: 0,
      quorum: 2,
      viewerVote: null,
      status: 'pending',
    };
    const ui = setup(undefined, true, current, true, [mergeProposal], 'zh-CN');
    try {
      expect(ui.doc.querySelector('[data-work-consensus-section]')).not.toBeNull();
      expect(ui.doc.querySelector('[data-consensus-proposal="prop-merge-1"]')?.textContent).toContain('待合并共识 · 《白色相簿2》');
      expect(ui.doc.querySelector('[data-consensus-tally]')?.textContent).toContain('赞成 1 · 反对 0');

      ui.fetch.mockResolvedValueOnce(Response.json({
        ok: true,
        status: 'disputed',
        proposalId: 'prop-merge-1',
        yesCount: 1,
        noCount: 1,
        quorum: 2,
        viewerVote: 'no',
      }));
      ui.click('[data-consensus-vote="no"]');
      await vi.waitFor(() => expect(ui.doc.querySelector('[data-consensus-vote="no"]')?.getAttribute('aria-pressed')).toBe('true'));
      expect(ui.doc.querySelector('[data-consensus-tally]')?.textContent).toContain('赞成 1 · 反对 1');
      expect(ui.doc.querySelector('[data-consensus-disputed]')?.hasAttribute('hidden')).toBe(false);
      expect(ui.fetch.mock.calls[0][0]).toBe(base + '/consensus-vote');
      expect(JSON.parse(ui.fetch.mock.calls[0][1].body)).toEqual({ proposalId: 'prop-merge-1', vote: 'no' });

      ui.fetch.mockResolvedValueOnce(Response.json({
        ok: true,
        status: 'merged',
        proposalId: 'prop-merge-1',
        yesCount: 2,
        noCount: 0,
        quorum: 2,
        viewerVote: 'yes',
        canonicalWorkSlug: 'duplicate',
      }));
      ui.click('[data-consensus-vote="yes"]');
      await vi.waitFor(() => expect(ui.location.assign).toHaveBeenCalledWith('/@lin/works/duplicate/edit?tab=media'));
      expect(ui.win.sessionStorage.getItem('tp-editor-merge-toast-v1')).toContain('consensusMerged');
    } finally {
      await ui.win.happyDOM.close();
    }
  });
});
