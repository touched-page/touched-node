import { describe, expect, it, vi } from 'vitest';
import { parseHTML } from 'linkedom';
import { Window } from 'happy-dom';
import {
  createWebApp,
  filterOwnerVisibleSourceRefs,
  filterPublicSourceRefs,
  isVerifiedWorkSourceRef,
  type DemoWork,
} from '../src/index.js';
import { renderWorkPageHtml } from '../src/views/work.view.js';
import { renderWorkEditSourcesSection } from '../src/views/work-edit-sources.js';
import { withDisplayContext, type SupportedLocale } from '../src/i18n.js';

const PENDING_LABELS: Record<SupportedLocale, string> = {
  'zh-CN': '待共识 · 仅自己可见',
  'zh-TW': '待共識 · 僅自己可見',
  en: 'Pending · Only you',
  ja: '合意待ち・自分のみ',
  ko: '합의 대기 · 나만 보기',
};

describe('Wave 32 — Pending Link Source & Personal Overlay Web UI Guards', () => {
  it('enforces defense-in-depth filtering on pending source refs across public & cross-user gates', () => {
    const pendingRef = {
      id: 'pending:sig-1',
      workId: 'w-1',
      namespace: 'qidian' as const,
      label: 'qidian',
      externalId: '1015648531',
      canonicalUrl: 'https://book.qidian.com/info/1015648531/',
      extractedTitle: '道诡异仙',
      isPendingConsensus: true,
      createdByUserId: 'user-b',
    };
    const confirmedRef = {
      id: 'sr-1',
      workId: 'w-1',
      namespace: 'douban' as const,
      label: 'douban',
      externalId: '32001001',
      canonicalUrl: 'https://book.douban.com/subject/32001001/',
      extractedTitle: '道诡异仙',
      createdByUserId: 'user-a',
    };

    expect(isVerifiedWorkSourceRef(confirmedRef)).toBe(true);
    expect(isVerifiedWorkSourceRef(pendingRef)).toBe(false);

    expect(filterPublicSourceRefs([confirmedRef, pendingRef]).map(r => r.id)).toEqual(['sr-1']);
    expect(filterPublicSourceRefs([confirmedRef, pendingRef], { includePending: true }).map(r => r.id)).toEqual([
      'sr-1',
      'pending:sig-1',
    ]);

    expect(filterOwnerVisibleSourceRefs([confirmedRef, pendingRef], null).map(r => r.id)).toEqual(['sr-1']);
    expect(filterOwnerVisibleSourceRefs([confirmedRef, pendingRef], 'user-a').map(r => r.id)).toEqual(['sr-1']);
    expect(filterOwnerVisibleSourceRefs([confirmedRef, pendingRef], 'user-b').map(r => r.id)).toEqual([
      'sr-1',
      'pending:sig-1',
    ]);
  });

  it('renders localized pending badge across all 5 locales on Tab 3 Sources list and Work Detail tooltips while keeping OG tags global', () => {
    const baseWork: DemoWork = {
      id: 'w-test-32',
      primaryTitle: 'Global Book Title',
      titlesI18n: { en: ['Global Book Title'] },
      category: 'book',
      subtype: 'novel',
      releaseYear: 2022,
      creatorText: 'Author A',
      coverUrl: 'https://img1.doubanio.com/view/subject/l/public/s12345.jpg',
      isNsfw: false,
      ratingAverage: '4.5',
      ratingCount: 2,
      sourceRefs: [
        {
          id: 'sr-db',
          workId: 'w-test-32',
          namespace: 'douban',
          label: 'douban',
          externalId: '32001001',
          canonicalUrl: 'https://book.douban.com/subject/32001001/',
          extractedTitle: 'Global Book Title',
        },
        {
          id: 'pending:sig-qd',
          workId: 'w-test-32',
          namespace: 'qidian' as DemoWork['sourceRefs'][number]['namespace'],
          label: 'qidian',
          externalId: '1015648531',
          canonicalUrl: 'https://book.qidian.com/info/1015648531/',
          extractedTitle: 'Qidian Edition',
          extractedCoverUrl: 'https://bookcover.yuewen.com/qdbimg/349573/1015648531/600',
          isPendingConsensus: true,
          createdByUserId: 'user-b',
        },
      ],
      topicTags: [],
      impressions: [],
      articles: [],
    };

    for (const [locale, expectedBadge] of Object.entries(PENDING_LABELS) as Array<[SupportedLocale, string]>) {
      const sourcesHtml = withDisplayContext({ locale, viewer: { handle: 'bob', displayName: 'Bob' } }, () =>
        renderWorkEditSourcesSection({ handle: 'bob', work: baseWork, canMerge: true }),
      );
      const srcDoc = parseHTML(sourcesHtml).document;
      const pendingRow = srcDoc.querySelector('.pn-edit-source-row[data-source-pending="true"]');
      expect(pendingRow).not.toBeNull();
      expect(pendingRow?.querySelector('[data-source-pending-badge="true"]')?.textContent?.trim()).toBe(expectedBadge);
      expect(pendingRow?.querySelector('[data-source-unlink-btn]')).toBeNull();

      const workHtml = renderWorkPageHtml({
        display: { locale, viewer: { handle: 'bob', displayName: 'Bob' } },
        work: baseWork,
        relatedWorks: [],
        impressions: [],
        articles: [],
        alsoLikedStates: [],
        worksMap: { [baseWork.id]: baseWork },
        viewerWorkState: {
          id: 'st-bob',
          workId: baseWork.id,
          workTitle: baseWork.primaryTitle,
          category: 'book',
          systemList: '5',
          rating: 5,
          status: '',
          summaryNote: 'Nice read',
          customTitle: 'Bob Personal Title',
          customCoverUrl: 'https://bookcover.yuewen.com/qdbimg/349573/1015648531/600',
          workUrl: baseWork.sourceRefs[0].canonicalUrl,
          discussUrl: `/works/${baseWork.id}`,
          reconsumeCount: 0,
          updatedAt: '2026-12-05T00:00:00.000Z',
        },
        langParam: 'all',
      });
      const workDoc = parseHTML(workHtml).document;
      expect(workDoc.querySelector('h1')?.textContent).toContain('Bob Personal Title');
      const qdPill = workDoc.querySelector('.emby-action-icons a[data-source-ns="qidian"][data-source-pending="true"]');
      expect(qdPill).not.toBeNull();
      expect(qdPill?.getAttribute('title')).toContain(expectedBadge);
      expect(workDoc.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain('Global Book Title');
      expect(workDoc.querySelector('meta[property="og:image"]')?.getAttribute('content')).not.toContain('yuewen.com');
    }
  });

  it('dynamically inserts pending source row and mounts cover picker on AJAX proposed response in Tab 3', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const work = app.store.state.works.frieren;
    work.isNsfw = false;
    work.coverUrl = 'https://lain.bgm.tv/pic/cover/c/frieren-bgm.jpg';
    work.sourceRefs = [{ ...work.sourceRefs[0], extractedCoverUrl: 'https://lain.bgm.tv/pic/cover/c/frieren-bgm.jpg' }];

    const html = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
    const win = new Window({ url: 'http://localhost/@lin/works/frieren/edit?tab=media' });
    try {
      const fetchMock = vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            status: 'proposed',
            workId: 'frieren',
            canonicalKey: 'frieren',
            verified: true,
            badge: { label: 'QD', bg: '#E11D48', fg: '#FFFFFF' },
            pendingSourceRef: {
              id: 'pending:sig-qd-1',
              workId: 'frieren',
              namespace: 'qidian',
              label: 'qidian',
              externalId: '1015648531',
              canonicalUrl: 'https://book.qidian.com/info/1015648531/',
              extractedTitle: '道诡异仙',
              extractedCoverUrl: 'https://bookcover.yuewen.com/qdbimg/349573/1015648531/600',
              isPendingConsensus: true,
            },
            message: '已提交来源关联投票',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      );
      (win as unknown as { fetch: typeof fetch }).fetch = fetchMock as unknown as typeof fetch;
      win.document.write(html);
      win.document.close();
      await win.happyDOM.waitUntilComplete();

      const input = win.document.querySelector('[data-source-link-input]') as unknown as { value: string };
      const submitBtn = win.document.querySelector('[data-source-link-submit]') as unknown as { click: () => void };
      input.value = 'https://book.qidian.com/info/1015648531/';
      submitBtn.click();
      await new Promise(resolve => setTimeout(resolve, 25));

      const pendingRow = win.document.querySelector('.pn-edit-source-row[data-source-ns="qidian"][data-source-pending="true"]');
      expect(pendingRow).not.toBeNull();
      expect(pendingRow?.querySelector('[data-source-pending-badge="true"]')?.textContent?.trim()).toBe('待共识 · 仅自己可见');
      expect(pendingRow?.querySelector('[data-source-unlink-btn]')).toBeNull();
      const cards = win.document.querySelectorAll('[data-work-cover-picker] [data-cover-picker-option]');
      expect(cards.length).toBe(2);
    } finally {
      await win.happyDOM.close();
    }
  });
});
