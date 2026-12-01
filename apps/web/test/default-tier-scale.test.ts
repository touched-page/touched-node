import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { SYSTEM_LISTS, resolveTierLabel } from '../src/single-tenant/render.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/tier-scale-web-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Default 5-Tier Rating Scale (Chinese 夯到拉 & Non-Chinese S–D)', () => {
  it('renders zh-CN and zh-TW 夯到拉 defaults across TierMaker, /works/:id, /settings, and overlap copy', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const expectedByLocale: Array<[string, string[], string]> = [
        ['zh-CN', ['夯', '顶级', '人上人', 'NPC', '拉完了'], '同为「夯」'],
        ['zh-TW', ['夯', '頂級', '人上人', 'NPC', '拉完了'], '同為「夯」'],
      ];

      for (const [locale, expected, overlapNeedle] of expectedByLocale) {
        const cookie = `tp_hl=${locale}`;
        const tmHtml = await (await app.request('/@lin?tab=library&view=tiermaker', { headers: { cookie } })).text();
        const tmParsed = parseDoc(tmHtml);
        try {
          const names = Array.from(tmParsed.doc.querySelectorAll('.tm-row .tm-tier-name')).map(el => el.textContent?.trim());
          expect(names).toEqual(expected);
          expect(tmParsed.doc.querySelector('.tm-row[data-tier="5"] .tm-tier-name')?.getAttribute('data-tier-len')).toBe('1');
          expect(tmParsed.doc.querySelector('.tm-row[data-tier="4"] .tm-tier-name')?.getAttribute('data-tier-len')).toBe('2');
          expect(tmParsed.doc.querySelector('.tm-row[data-tier="3"] .tm-tier-name')?.getAttribute('data-tier-len')).toBe('3');
        } finally {
          tmParsed.close();
        }

        const workHtml = await (await app.request('/works/disco-elysium', { headers: { cookie } })).text();
        const workParsed = parseDoc(workHtml);
        try {
          const pills = [5, 4, 3, 2, 1].map(
            t => workParsed.doc.querySelector(`[data-work-tier-pill="${t}"] > span:first-child`)?.textContent?.trim(),
          );
          expect(pills).toEqual(expected);
        } finally {
          workParsed.close();
        }

        const settingsHtml = await (await app.request('/settings', { headers: { cookie } })).text();
        const settingsParsed = parseDoc(settingsHtml);
        try {
          const badges = Array.from(settingsParsed.doc.querySelectorAll('.badge-tier')).map(el => el.textContent?.trim());
          expect(badges).toEqual(expected);
        } finally {
          settingsParsed.close();
        }

        const otherProfileHtml = await (await app.request('/@haruka', { headers: { cookie } })).text();
        expect(otherProfileHtml).toContain(overlapNeedle);

        const globalEditHtml = await (await app.request('/@lin/topics/global/edit', { headers: { cookie } })).text();
        expect(globalEditHtml).toContain('data-tier-preset="default"');
        expect(globalEditHtml).toContain('data-tier-preset="literary"');
        expect(globalEditHtml).toContain('data-tier-preset="sd"');
      }
    } finally {
      cleanup();
    }
  });

  it('renders en, ja, and ko S / A / B / C / D defaults across TierMaker, /works/:id, /settings, and overlap copy', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const expected = ['S', 'A', 'B', 'C', 'D'];
      const cases: Array<[string, string]> = [
        ['en', 'shared S-tier'],
        ['ja', '共に「S」'],
        ['ko', 'S 등급'],
      ];

      for (const [locale, overlapNeedle] of cases) {
        const cookie = `tp_hl=${locale}`;
        const tmHtml = await (await app.request('/@lin?tab=library&view=tiermaker', { headers: { cookie } })).text();
        const tmParsed = parseDoc(tmHtml);
        try {
          const names = Array.from(tmParsed.doc.querySelectorAll('.tm-row .tm-tier-name'));
          expect(names.map(el => el.textContent?.trim())).toEqual(expected);
          for (const el of names) {
            expect(el.getAttribute('data-tier-len')).toBe('letter');
          }
        } finally {
          tmParsed.close();
        }

        const workHtml = await (await app.request('/works/disco-elysium', { headers: { cookie } })).text();
        const workParsed = parseDoc(workHtml);
        try {
          const pills = [5, 4, 3, 2, 1].map(
            t => workParsed.doc.querySelector(`[data-work-tier-pill="${t}"] > span:first-child`)?.textContent?.trim(),
          );
          expect(pills).toEqual(expected);
        } finally {
          workParsed.close();
        }

        const settingsHtml = await (await app.request('/settings', { headers: { cookie } })).text();
        const settingsParsed = parseDoc(settingsHtml);
        try {
          const badges = Array.from(settingsParsed.doc.querySelectorAll('.badge-tier')).map(el => el.textContent?.trim());
          expect(badges).toEqual(expected);
        } finally {
          settingsParsed.close();
        }

        const otherProfileHtml = await (await app.request('/@haruka', { headers: { cookie } })).text();
        expect(otherProfileHtml).toContain(overlapNeedle);

        const globalEditHtml = await (await app.request('/@lin/topics/global/edit', { headers: { cookie } })).text();
        expect(globalEditHtml).toContain('data-tier-preset="default"');
        expect(globalEditHtml).toContain('data-tier-preset="literary"');
        expect(globalEditHtml).toContain('data-tier-preset="hang"');
      }
    } finally {
      cleanup();
    }
  });

  it('preserves user-customized tierLabels (such as the optional literary preset) without overwriting them', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const literary = { '5': '此生难忘', '4': '强力推荐', '3': '推荐', '2': '打发时间', '1': '不推荐' };
      const saveRes = await app.request('/@lin/topics/global/edit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ tierLabels: literary }),
      });
      expect(saveRes.status).toBe(200);

      const settingsHtml = await (await app.request('/settings')).text();
      const settingsParsed = parseDoc(settingsHtml);
      try {
        const badges = Array.from(settingsParsed.doc.querySelectorAll('.badge-tier')).map(el => el.textContent?.trim());
        expect(badges).toEqual(['此生难忘', '强力推荐', '推荐', '打发时间', '不推荐']);
      } finally {
        settingsParsed.close();
      }

      const tmHtml = await (await app.request('/@lin?tab=library&view=tiermaker')).text();
      const tmParsed = parseDoc(tmHtml);
      try {
        const names = Array.from(tmParsed.doc.querySelectorAll('.tm-row .tm-tier-name')).map(el => el.textContent?.trim());
        expect(names).toEqual(['此生难忘', '强力推荐', '推荐', '打发时间', '不推荐']);
      } finally {
        tmParsed.close();
      }
    } finally {
      cleanup();
    }
  });

  it('uses 夯到拉 defaults for single-tenant SYSTEM_LISTS while honoring custom user tierLabels', () => {
    expect(SYSTEM_LISTS).toEqual({
      ready: '收藏',
      '5': '夯',
      '4': '顶级',
      '3': '人上人',
      '2': 'NPC',
      '1': '拉完了',
      archive: '归档',
    });
    expect(resolveTierLabel('5')).toBe('夯');
    expect(resolveTierLabel('5', { '5': '神中神' })).toBe('神中神');
  });
});
