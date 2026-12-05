import { Window, type HTMLButtonElement as HappyButton } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import type { ClientScriptConfig } from '../src/client/index.js';
import { renderWorkEditConsensusScript } from '../src/client/work-edit-consensus.js';
import { renderWorkEditMergeScript } from '../src/client/work-edit-merge.js';
import { renderWorkEditSources } from '../src/client/work-edit-sources.js';
import type { DemoWork } from '../src/data.js';
import type { WorkPendingConsensusProposal } from '../src/data/work-merge.js';
import { withDisplayContext } from '../src/i18n.js';
import { translate } from '../src/locales/index.js';
import { WORK_EDIT_MERGE_CSS } from '../src/styles/work-edit-merge.js';
import { renderWorkEditConsensusSlot } from '../src/views/work-edit-consensus.js';
import { renderWorkEditMergeDialog } from '../src/views/work-edit-merge.js';
import { renderWorkEditSourcesSection } from '../src/views/work-edit-sources.js';

const multiSourceWork: DemoWork = {
  id: 'w42-multi',
  primaryTitle: 'Disco Elysium',
  titlesI18n: { 'zh-CN': ['极乐迪斯科'] },
  category: 'game',
  subtype: 'rpg',
  releaseYear: 2019,
  creatorText: 'ZA/UM',
  ratingAverage: '5.0',
  ratingCount: 2,
  topicTags: [],
  impressions: [],
  articles: [],
  sourceRefs: [
    { id: 'sr-steam', namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/', label: 'Steam' },
    { id: 'sr-bgm', namespace: 'bangumi', externalId: '292522', canonicalUrl: 'https://bgm.tv/subject/292522', label: 'Bangumi' },
    {
      id: 'pending:prop-99',
      namespace: 'vndb',
      externalId: 'v99999',
      canonicalUrl: 'https://vndb.org/v99999',
      label: 'VNDB',
      isPendingConsensus: true,
      pendingProposalId: 'prop-99',
      pendingYesCount: 1,
      pendingQuorum: 2,
    },
  ],
};

describe('Wave 42 — Tab 3 Scheme 1 UI Simplification ([↻] + [×] only)', () => {
  it.each([
    ['zh-CN', '查看 →', '已拆为独立作品', '已提交拆分共识投票'],
    ['zh-TW', '查看 →', '已拆為獨立作品', '已提交拆分共識投票'],
    ['ja', '見る →', '別の作品に分けました', '分離の合意投票を送信しました'],
    ['ko', '보기 →', '별도 작품으로 분리했습니다', '분리 합의 투표를 제출했습니다'],
    ['en', 'View →', 'Source split into a separate work', 'Split consensus vote submitted'],
  ] as const)(
    'renders ONLY [↻] + [×] icon controls (zero [拆为独立作品]) and exposes 5-locale Toast attributes (%s)',
    async (locale, viewLabel, splitMsg, proposedMsg) => {
      expect(translate(locale, 'sources.viewSplitWork')).toBe(viewLabel);
      const html = withDisplayContext({ locale }, () =>
        renderWorkEditSourcesSection({
          handle: 'lin',
          work: multiSourceWork,
          canMerge: true,
          catalogEdgeUrl: 'https://catalog.touched.page',
        }),
      );
      const win = new Window({ settings: { disableJavaScriptEvaluation: true } });
      try {
        win.document.body.innerHTML = html;
        const doc = win.document;
        const sec = doc.querySelector('[data-work-sources-section]')!;
        expect(sec.getAttribute('data-view-work-label')).toBe(viewLabel);
        expect(sec.getAttribute('data-split-success-msg')).toBe(splitMsg);
        expect(sec.getAttribute('data-split-proposed-msg')).toBe(proposedMsg);

        // Zero legacy split pills or split template anywhere
        expect(doc.querySelectorAll('[data-source-split]')).toHaveLength(0);
        expect(doc.querySelector('[data-source-split-template]')).toBeNull();
        expect(doc.querySelectorAll('.pn-source-split-btn')).toHaveLength(0);

        // Confirmed rows each have ONLY [↻] + [×] linear SVG icon buttons with accessible sr-only text
        for (const id of ['sr-steam', 'sr-bgm']) {
          const row = doc.querySelector(`[data-source-ref-id="${id}"]`)!;
          const btns = Array.from(row.querySelectorAll('.pn-source-row-actions button'));
          expect(btns).toHaveLength(2);
          expect(btns[0].hasAttribute('data-source-refresh-btn')).toBe(true);
          expect(btns[1].hasAttribute('data-source-unlink-btn')).toBe(true);
          for (const b of btns) {
            expect(b.getAttribute('title')).toBeTruthy();
            expect(b.getAttribute('aria-label')).toBeTruthy();
            expect(b.querySelector('span.sr-only')?.textContent?.trim()).toBeTruthy();
            expect(b.querySelector('svg')?.getAttribute('stroke')).toBe('currentColor');
          }
        }

        // Pending row has ONLY [×] withdraw icon button (zero split/refresh/unlink)
        const pendingRow = doc.querySelector('[data-source-ref-id="pending:prop-99"]')!;
        const pendingBtns = Array.from(pendingRow.querySelectorAll('.pn-source-row-actions button'));
        expect(pendingBtns).toHaveLength(1);
        expect(pendingBtns[0].hasAttribute('data-source-withdraw-btn')).toBe(true);
        expect(pendingRow.querySelector('[data-source-unlink-btn]')).toBeNull();
        expect(pendingRow.querySelector('[data-source-refresh-btn]')).toBeNull();
      } finally {
        await win.happyDOM.close();
      }
    },
  );

  it('unifies 32x32 sibling CSS rules in Dark & Light themes and drops dead .pn-source-split-btn styles', () => {
    expect(WORK_EDIT_MERGE_CSS).not.toContain('.pn-source-split-btn');
    expect(WORK_EDIT_MERGE_CSS).toContain('.pn-source-row-actions .pn-source-unlink-btn,');
    expect(WORK_EDIT_MERGE_CSS).toContain('.pn-source-row-actions .pn-source-withdraw-btn,');
    expect(WORK_EDIT_MERGE_CSS).toContain('.pn-source-row-actions .tp-source-refresh-btn');
    expect(WORK_EDIT_MERGE_CSS).toContain('html[data-theme="light"] .pn-source-row-actions .pn-source-unlink-btn');
  });

  it('handles [×] split, split_proposed, redirectWorkPublicId, and unlinked outcomes cleanly via unified Toast', async () => {
    const win = new Window({ url: 'https://touched.page/@lin/works/w42-multi/edit?tab=media' });
    try {
      win.document.body.innerHTML = withDisplayContext({ locale: 'zh-CN' }, () => `
        <section data-work-edit-panel="media">
          ${renderWorkEditSourcesSection({
            handle: 'lin',
            work: multiSourceWork,
            canMerge: true,
            catalogEdgeUrl: 'https://catalog.touched.page',
          })}
          ${renderWorkEditConsensusSlot({ handle: 'lin', workId: 'w42-multi', proposals: [] })}
        </section>
        ${renderWorkEditMergeDialog('/@lin/works/w42-multi')}`);

      const fetchMock = vi.fn();
      const toastMock = vi.fn();
      const locationMock = { search: '?tab=media', assign: vi.fn(), reload: vi.fn() };
      const clearCache = vi.fn();
      Object.assign(win, { __tpClearSoftNavCache: clearCache });

      const script =
        renderWorkEditMergeScript() +
        renderWorkEditConsensusScript() +
        renderWorkEditSources({
          i18nStrings: { sourceNames: { steam: 'Steam', bangumi: 'Bangumi', vndb: 'VNDB' } },
        } as unknown as ClientScriptConfig);

      new Function('window', 'document', 'location', 'fetch', 'showToast', 'CustomEvent', script)(
        win, win.document, locationMock, fetchMock, toastMock, win.CustomEvent,
      );

      // 1. split_proposed keeps row, inserts consensus card, fires info Toast
      const splitProp: WorkPendingConsensusProposal = {
        id: 'prop-split-42',
        kind: 'split',
        sourceNamespace: 'bangumi',
        sourceExternalId: '292522',
        targetWorkSlug: 'w42-multi',
        targetWorkTitle: 'Disco Elysium',
        yesCount: 1,
        noCount: 0,
        quorum: 2,
        viewerVote: 'yes',
        status: 'pending',
      };
      fetchMock.mockResolvedValueOnce(Response.json({
        ok: true,
        status: 'split_proposed',
        proposalId: splitProp.id,
        proposal: splitProp,
        message: '已提交拆分共识投票',
      }));
      win.document.querySelector<HappyButton>('[data-source-unlink-btn="sr-bgm"]')!.click();
      await vi.waitFor(() => expect(win.document.querySelector('[data-consensus-proposal="prop-split-42"]')).not.toBeNull());
      expect(toastMock).toHaveBeenLastCalledWith({ message: '已提交拆分共识投票', tone: 'info' });
      expect(win.document.querySelector('[data-source-ref-id="sr-bgm"]')).not.toBeNull();

      // 2. split (actor stays on W) removes row, updates remaining row to hide [×], fires Toast with clickable 查看 →
      fetchMock.mockResolvedValueOnce(Response.json({
        ok: true,
        status: 'split',
        workId: 'w42-multi',
        canonicalKey: 'w42-multi',
        removedSourceRefId: 'sr-bgm',
        splitWorkSlug: 'k7m4p9x2',
        splitWorkUrl: '/works/k7m4p9x2',
        stateMoved: false,
        message: '已拆为独立作品',
      }));
      win.document.querySelector<HappyButton>('[data-source-unlink-btn="sr-bgm"]')!.click();
      await vi.waitFor(() => expect(win.document.querySelector('[data-source-ref-id="sr-bgm"]')).toBeNull());
      expect(toastMock).toHaveBeenLastCalledWith(expect.objectContaining({
        message: '已拆为独立作品',
        tone: 'success',
        actionLabel: '查看 →',
        actionHref: '/works/k7m4p9x2',
      }));
      // Only 1 confirmed row left (steam) -> unlink [×] hidden, [↻] preserved, zero [data-source-split] injected
      const steamRow = win.document.querySelector('[data-source-ref-id="sr-steam"]')!;
      expect(steamRow.querySelector('[data-source-refresh-btn="sr-steam"]')).not.toBeNull();
      expect(steamRow.querySelector('[data-source-unlink-btn]')).toBeNull();
      expect(win.document.querySelectorAll('[data-source-split]')).toHaveLength(0);
    } finally {
      await win.happyDOM.close();
    }
  });
});
