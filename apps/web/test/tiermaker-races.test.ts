import { expect, it, vi } from 'vitest';
import { Window, type HTMLSelectElement as HappySelect, type HTMLElement as HappyElement } from 'happy-dom';
import { renderTiermakerBoard } from '../src/client/tiermaker-board.js';

  it.each(['newer success', 'scope switch', 'late success topic', 'late success global'])('isolates pending tier moves from %s', async (scenario) => {
    const window = new Window({ url: 'https://example.com/@lin?tab=library&view=tiermaker&topic=topic' });
    const pending: Array<(response: Response) => void> = [];
    const fetcher = vi.fn(() => new Promise<Response>(resolve => pending.push(resolve)));
    try {
      const doc = window.document;
      doc.body.innerHTML = `<section data-library-view-panel="tiermaker" data-is-owner="true">
        <select data-tm-scope-select><option value="">Global</option><option value="topic" selected>Topic</option></select>
        <span data-tier-save-status hidden></span><div class="tm-board">
        ${['5', '4', '3', 'ready'].map(tier => `<div class="tm-row" data-tier-dropzone="${tier}"><span data-tier-count></span><div class="tm-track">${tier === '5' ? '<div class="poster-card" data-work-id="work"><span class="poster-tier-corner" data-tier="5">Five</span></div>' : ''}</div></div>`).join('')}</div></section>`;
      const panel = doc.querySelector('[data-library-view-panel]')!;
      panel.setAttribute('data-study-topics', JSON.stringify([{ id: 'topic', items: [{ workId: 'work', topicScore: 5 }, { workId: 'other', topicScore: 4 }] }]));
      const config = { currentUserHandle: 'lin', countSuffix: 'items', tierNames: { '5': 'Five', '4': 'Four', '3': 'Three' },
        i18nStrings: { saveFailed: 'Save failed' } } as unknown as Parameters<typeof renderTiermakerBoard>[0];
      const script = renderTiermakerBoard(config).after!.split('let draggedCard = null;')[0];
      const api = new Function('window', 'document', 'location', 'history', 'localStorage', 'fetch', script + '\nreturn { moveTierCard, applyTmScope };')(
        window, doc, window.location, window.history, window.localStorage, fetcher);
      const card = doc.querySelector('.poster-card')!;
      const zone = (tier: string) => doc.querySelector(`[data-tier-dropzone="${tier}"]`)!;
      const scope = doc.querySelector('[data-tm-scope-select]') as HappySelect;
      const counts = () => Array.from(doc.querySelectorAll('[data-tier-count]')).map(el => el.textContent);
      const lateSuccess = scenario.startsWith('late success');
      if (scenario === 'late success global') { scope.value = ''; api.applyTmScope(''); }
      api.moveTierCard(card, zone('4'));
      if (scenario === 'newer success' || lateSuccess) {
        api.moveTierCard(card, zone('3'));
        pending[1](new Response(null, { status: lateSuccess ? 500 : 200 }));
        await Promise.resolve();
      } else {
        scope.value = '';
        api.applyTmScope('');
        expect(window.location.search).not.toContain('topic=');
      }
      const beforeCounts = counts();
      const topics = JSON.parse(panel.getAttribute('data-study-topics')!);
      topics[0].items.find((item: any) => item.workId === 'other').topicScore = 2;
      panel.setAttribute('data-study-topics', JSON.stringify(topics));
      if (lateSuccess) {
        expect(card.closest('[data-tier-dropzone]')).toBe(zone('5'));
        expect(counts()).toEqual(['1 items', '0 items', '0 items', '0 items']);
      }
      pending[0](new Response(null, { status: lateSuccess ? 200 : 500 }));
      await Promise.resolve();
      await Promise.resolve();
      expect(card.closest('[data-tier-dropzone]')).toBe(zone(lateSuccess ? '4' : scenario === 'newer success' ? '3' : '5'));
      expect(counts()).toEqual(lateSuccess ? ['0 items', '1 items', '0 items', '0 items'] : beforeCounts);
      if (lateSuccess) {
        expect(card.querySelector('[data-tier]')?.getAttribute('data-tier')).toBe('4');
        expect(card.getAttribute('data-global-tier')).toBe(scenario === 'late success global' ? '4' : '5');
      }
      const items = JSON.parse(panel.getAttribute('data-study-topics')!)[0].items;
      expect(items.find((item: any) => item.workId === 'work').topicScore).toBe(scenario === 'late success topic' ? 4 : scenario === 'newer success' ? 3 : 5);
      expect(items.find((item: any) => item.workId === 'other').topicScore).toBe(2);
      expect((doc.querySelector('[data-tier-save-status]') as HappyElement).hidden).toBe(scenario === 'newer success');
    } finally { await window.happyDOM.close(); }
  });
