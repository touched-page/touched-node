import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { createPersonalNode } from '../src/index.js';

const ORIGIN = 'http://127.0.0.1:4411';
const OWNER_KEY = 'owner-secret-key';

describe('Wave 9 (Personal Node) — Inline Card Hydration & Unrated Review Exclusion', () => {
  it('hydrates inline <touched-work-card> dynamically and excludes unrated (ready) works with notes from public review feeds', async () => {
    const node = await createPersonalNode({
      dataDir: ':memory:',
      handle: 'me',
      ownerKey: OWNER_KEY,
    });
    try {
      const unlockRes = await node.app.request(`${ORIGIN}/unlock`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: ORIGIN },
        body: JSON.stringify({ ownerKey: OWNER_KEY }),
      });
      expect(unlockRes.status).toBeLessThan(400);
      const ownerCookie = unlockRes.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');

      const created = await node.repo.createOrResolveWorkAndMark('me', {
        title: '节点测试作品',
        mediaType: 'book',
        systemList: 'ready',
        statusText: '在读第三章',
        note: 'NODE_UNRATED_DRAFT',
        visibility: 'public',
        justNowLabel: '刚刚',
      });
      expect(created.kind).toBe('ok');
      if (created.kind !== 'ok') throw new Error('Expected ok');
      const wid = created.work.id;

      const art = await node.repo.saveOrPublishArticle('me', {
        title: '节点文章',
        workId: '',
        contentMarkdown: `<touched-work-card work-id="${wid}" rating="5" status="done" note="STALE_NODE_NOTE"></touched-work-card>`,
        originalUrl: '',
        visibility: 'public',
        allowComments: true,
      });
      expect(art.kind).toBe('ok');
      if (art.kind !== 'ok') throw new Error('Expected ok');

      // Item 8: unrated with note excluded from Me tab, /works/:id, RSS, touched.json, but preserved in Library & Work Editor
      for (const path of [`/works/${wid}`, '/@me/rss.xml?scope=reviews', '/@me/rss.xml?scope=all', '/@me/touched.json']) {
        expect(await (await node.app.request(path)).text()).not.toContain('NODE_UNRATED_DRAFT');
      }
      const meWinBefore = new Window();
      meWinBefore.document.write(await (await node.app.request('/@me?tab=me')).text());
      try {
        expect(meWinBefore.document.querySelector('[data-np-tab-panel="me"]')?.innerHTML).not.toContain('NODE_UNRATED_DRAFT');
      } finally {
        await meWinBefore.happyDOM.close();
      }
      expect(await (await node.app.request(`/@me?tab=library&work=${wid}`, { headers: { cookie: ownerCookie } })).text()).toContain('NODE_UNRATED_DRAFT');
      expect(await (await node.app.request(`/@me/works/${wid}/edit`, { headers: { cookie: ownerCookie } })).text()).toContain('NODE_UNRATED_DRAFT');

      // Item 1: ready card omits stale rating/note and raw markdown attribute, shows live status & note
      const readyArtHtml = await (await node.app.request(`/articles/${art.article.id}`)).text();
      const artWinReady = new Window();
      artWinReady.document.write(readyArtHtml);
      try {
        const card = artWinReady.document.querySelector('[data-embedded-work-card]')!;
        expect(card).not.toBeNull();
        expect(card.hasAttribute('data-work-card-raw')).toBe(false);
        expect(card.innerHTML).not.toContain('data-rating=');
        expect(card.querySelector('.rating-score')).toBeNull();
        expect(card.querySelector('.system-list')).toBeNull();
        expect(card.textContent).not.toContain('STALE_NODE_NOTE');
        expect(card.textContent).not.toContain('夯');
        expect(card.textContent).toContain('在读第三章');
        expect(card.textContent).toContain('NODE_UNRATED_DRAFT');
      } finally {
        await artWinReady.happyDOM.close();
      }

      // Rate 3 -> appears across public review feeds & updates inline card to 人上人
      await node.repo.saveWorkEdit('me', wid, {
        body: { activeTab: 'general', rating: '3', placement: 'library', statusText: '二刷完结', note: 'NODE_UNRATED_DRAFT' },
        isJson: true,
      });
      for (const path of [`/works/${wid}`, '/@me/rss.xml?scope=reviews', '/@me/touched.json']) {
        expect(await (await node.app.request(path)).text()).toContain('NODE_UNRATED_DRAFT');
      }
      const meWinAfter = new Window();
      meWinAfter.document.write(await (await node.app.request('/@me?tab=me')).text());
      try {
        expect(meWinAfter.document.querySelector('[data-np-tab-panel="me"]')?.innerHTML).toContain('NODE_UNRATED_DRAFT');
      } finally {
        await meWinAfter.happyDOM.close();
      }
      const ratedArtHtml = await (await node.app.request(`/articles/${art.article.id}`)).text();
      expect(ratedArtHtml).toContain('data-rating="3"');
      expect(ratedArtHtml).toContain('人上人');
      expect(ratedArtHtml).toContain('二刷完结');

      // Private stripped for non-owner visitor
      await node.repo.saveWorkEdit('me', wid, {
        body: { activeTab: 'general', rating: '3', placement: 'library', visibility: 'private', statusText: 'NODE_SECRET_STATUS', note: 'NODE_SECRET_NOTE' },
        isJson: true,
      });
      const visitorArtHtml = await (await node.app.request(`/articles/${art.article.id}`)).text();
      expect(visitorArtHtml).not.toContain('NODE_SECRET_STATUS');
      expect(visitorArtHtml).not.toContain('NODE_SECRET_NOTE');
      expect(visitorArtHtml).not.toContain('data-rating=');
      expect(visitorArtHtml).not.toContain('class="rating-score"');
      expect(visitorArtHtml).toContain('节点测试作品');
    } finally {
      await node.close();
    }
  }, 30_000);
});
