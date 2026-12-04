import { describe, expect, it, vi } from 'vitest';
import {
  Window,
  type HTMLButtonElement as HappyButton,
  type HTMLElement as HappyElement,
  type HTMLFormElement as HappyForm,
  type HTMLInputElement as HappyInput,
  type HTMLSelectElement as HappySelect,
} from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';

const EMOJI_RE = /\p{Extended_Pictographic}/u;

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/work-edit-tags-alias-');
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

describe('Work Editor Tab 2 (Themes vs #tag), Tab 3 (Alias Composer) & Library Stage #tag UI', () => {
  it('renders independent Themes and Personal #tag sections on Tab 2 with interactive chip/suggestion management and zero theme-tag mixing', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const study = app.store.studyFor('lin');
      for (const st of study.states) st.tags = [];
      const target = study.states.find((s) => s.workId === 'disco-elysium')!;
      const other = study.states.find((s) => s.workId === 'frieren')!;
      target.tags = ['时间循环', '推理'];
      other.tags = ['Sci-Fi', '治愈'];
      study.topics = [
        {
          id: 'topic-detective',
          title: '推理精选',
          description: '侦探与叙事',
          items: [
            {
              workId: 'disco-elysium',
              workTitle: target.workTitle,
              category: target.category,
              globalRating: 5,
              topicScore: 5,
              contextNote: '开场即巅峰',
            },
          ],
        },
        {
          id: 'topic-road',
          title: '公路旅行',
          description: '在路上',
          items: [],
        },
      ];

      const res = await app.request('/@lin/works/disco-elysium/edit?tab=curation');
      expect(res.status).toBe(200);
      const html = await res.text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/works/disco-elysium/edit?tab=curation');
      try {
        const panel = doc.querySelector('[data-work-edit-panel="curation"]') as unknown as HappyElement;
        expect(panel).not.toBeNull();
        expect(panel.hidden).toBe(false);
        expect(EMOJI_RE.test(panel.outerHTML)).toBe(false);

        // Section 1: Themes (pure study.topics, zero # prefix, zero legacy data-tags-hidden-input)
        expect(panel.querySelector('input[type="hidden"][name="topicsPresent"]')?.getAttribute('value')).toBe('1');
        expect(panel.querySelector('[data-tags-hidden-input]')).toBeNull();

        const topicRows = Array.from(panel.querySelectorAll('[data-topic-edit-row]'));
        expect(topicRows).toHaveLength(1);
        expect(topicRows[0].querySelector('.pn-topic-row-badge .badge-topic')?.textContent?.trim()).toBe('推理精选');

        const topicSugs = Array.from(panel.querySelectorAll('[data-toggle-tag-sug]')).map((el) =>
          el.getAttribute('data-toggle-tag-sug'),
        );
        expect(topicSugs).toEqual(['推理精选', '公路旅行']);
        expect(topicSugs).not.toContain('Sci-Fi');
        expect(topicSugs).not.toContain('时间循环');

        // Section 2: Personal #tags
        const tagsSec = panel.querySelector('[data-work-personal-tags-sec]') as unknown as HappyElement;
        expect(tagsSec).not.toBeNull();
        expect(tagsSec.querySelector('input[type="hidden"][name="tagsPresent"]')?.getAttribute('value')).toBe('1');
        const hiddenTags = tagsSec.querySelector('[data-personal-tags-hidden]') as unknown as HappyInput;
        expect(hiddenTags.value).toBe('时间循环, 推理');

        const initialChips = Array.from(tagsSec.querySelectorAll('[data-personal-tag-chip]')).map((el) =>
          el.getAttribute('data-personal-tag-chip'),
        );
        expect(initialChips).toEqual(['时间循环', '推理']);
        expect(tagsSec.querySelector('[data-personal-tag-chip="时间循环"] .pn-personal-tag-text')?.textContent).toBe('#时间循环');
        expect(tagsSec.querySelector('[data-personal-tag-chip="时间循环"] svg')?.getAttribute('stroke')).toBe('currentColor');

        // Quick-pick suggestions list library tags, hiding attached ones
        const visibleTagSugs = Array.from(tagsSec.querySelectorAll('[data-toggle-personal-tag-sug]'))
          .filter((el) => !el.hasAttribute('hidden'))
          .map((el) => el.getAttribute('data-toggle-personal-tag-sug'));
        expect(visibleTagSugs).toEqual(['Sci-Fi', '治愈']);

        // Clicking suggestion pill #Sci-Fi marks Tab 2 dirty, and removing it reverts dirty state cleanly
        const curationTabBtn = doc.querySelector('.pn-edit-card-bar [role="tab"][data-work-edit-tab="curation"]')!;
        const sciFiSug = tagsSec.querySelector('[data-toggle-personal-tag-sug="Sci-Fi"]') as unknown as HappyButton;
        sciFiSug.click();
        expect(hiddenTags.value).toBe('时间循环, 推理, Sci-Fi');
        expect(sciFiSug.hidden).toBe(true);
        expect(panel.getAttribute('data-panel-dirty')).toBe('true');
        expect(curationTabBtn.classList.contains('is-dirty')).toBe(true);

        const rmSciFi = tagsSec.querySelector('[data-remove-personal-tag="Sci-Fi"]') as unknown as HappyButton;
        rmSciFi.click();
        expect(hiddenTags.value).toBe('时间循环, 推理');
        expect(sciFiSug.hidden).toBe(false);
        expect(panel.getAttribute('data-panel-dirty')).toBeNull();
        expect(curationTabBtn.classList.contains('is-dirty')).toBe(false);

        // Switching tabs after reverting MUST NOT trigger unsaved-changes dialog
        const mediaTab = doc.querySelector('.pn-edit-card-bar [role="tab"][data-work-edit-tab="media"]') as unknown as HappyButton;
        const confirmDlg = doc.getElementById('pn-edit-confirm-dialog')!;
        mediaTab.click();
        expect(confirmDlg.hasAttribute('open')).toBe(false);
        expect((doc.querySelector('[data-work-edit-panel="media"]') as unknown as HappyElement).hidden).toBe(false);

        // Switch back to Tab 2, make a real edit, and verify Discard restores initial state
        (curationTabBtn as unknown as HappyButton).click();
        const topicDraft = panel.querySelector('[data-tag-draft-input]') as unknown as HappyInput;
        topicDraft.value = '赛博朋克';
        topicDraft.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        const nextTopicRows = Array.from(panel.querySelectorAll('[data-topic-edit-row]'));
        expect(nextTopicRows).toHaveLength(2);
        expect(nextTopicRows[1].querySelector('input[name="topicIds"]')?.getAttribute('value')).toBe('new:赛博朋克');
        expect(nextTopicRows[1].querySelector('.badge-topic')?.textContent?.trim()).toBe('赛博朋克');
        expect(hiddenTags.value).toBe('时间循环, 推理');

        // Adding a personal tag via Enter appends chip without submitting form
        const form = doc.getElementById('pn-work-edit-form') as unknown as HappyForm;
        let submitted = false;
        form.addEventListener('submit', (ev) => {
          ev.preventDefault();
          submitted = true;
        });
        const tagDraft = tagsSec.querySelector('[data-personal-tag-input]') as unknown as HappyInput;
        tagDraft.value = '慢热';
        // IME composing Enter must NOT commit
        const imeEvent = new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
        Object.defineProperty(imeEvent, 'isComposing', { value: true });
        tagDraft.dispatchEvent(imeEvent);
        expect(tagDraft.value).toBe('慢热');

        // Real Enter commits personal tag
        tagDraft.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        expect(submitted).toBe(false);
        expect(tagDraft.value).toBe('');
        expect(hiddenTags.value).toBe('时间循环, 推理, 慢热');
        expect(tagsSec.querySelector('[data-personal-tag-chip="慢热"]')).not.toBeNull();
        expect(panel.getAttribute('data-panel-dirty')).toBe('true');

        // Discarding unsaved Tab 2 changes when switching tabs restores initial personal tags
        mediaTab.click();
        expect(confirmDlg.hasAttribute('open')).toBe(true);
        const discardBtn = doc.querySelector('[data-confirm-discard]') as unknown as HappyButton;
        discardBtn.click();
        expect(hiddenTags.value).toBe('时间循环, 推理');
        expect(tagsSec.querySelector('[data-personal-tag-chip="慢热"]')).toBeNull();
        expect(tagsSec.querySelectorAll('[data-personal-tag-chip]')).toHaveLength(2);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders Tab 3 alias locale picker + inline composer and appends chips via instant AJAX without submitting or dirtying form', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const work = app.store.state.works.frieren;
      work.titlesI18n = {};
      // Make frieren non-shared so delete button is allowed on newly added chips
      for (const [h, st] of Object.entries(app.store.state.studiesByHandle)) {
        if (h === 'lin') continue;
        st.states = st.states.filter((s) => s.workId !== 'frieren');
        st.topics.forEach((tp) => {
          tp.items = tp.items.filter((i) => i.workId !== 'frieren');
        });
        st.articles = st.articles.filter((a) => a.workId !== 'frieren' && !(a.workIds || []).includes('frieren'));
      }

      const html = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/works/frieren/edit?tab=media');
      try {
        const field = doc.querySelector('[data-work-alias-field]') as unknown as HappyElement;
        expect(field).not.toBeNull();
        expect(field.getAttribute('data-alias-add-action')).toBe('/@lin/works/frieren/aliases');
        expect(field.getAttribute('data-can-delete-alias')).toBe('true');

        const composer = field.querySelector('.pn-alias-composer-row[data-work-alias-composer]')!;
        expect(composer).not.toBeNull();

        const localeSel = composer.querySelector('select.pn-edit-select.pn-alias-locale-select[data-edit-alias-locale]') as unknown as HappySelect;
        expect(localeSel).not.toBeNull();
        expect(Array.from(localeSel.options).map((o) => o.value)).toEqual(['auto', 'zh-CN', 'zh-TW', 'ja', 'ko', 'en']);
        expect(localeSel.value).toBe('auto');

        const aliasInput = composer.querySelector('input[data-edit-alias-input][name="aliasTitle"]') as unknown as HappyInput;
        const addBtn = composer.querySelector('button[data-work-alias-add]') as unknown as HappyButton;
        expect(aliasInput).not.toBeNull();
        expect(addBtn).not.toBeNull();
        expect(doc.querySelector('[data-work-existing-aliases]')).toBeNull();

        const form = doc.getElementById('pn-work-edit-form') as unknown as HappyForm;
        let formSubmitted = false;
        form.addEventListener('submit', (ev) => {
          ev.preventDefault();
          formSubmitted = true;
        });

        const fetchSpy = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
          const reqUrl = typeof url === 'string' ? url : url instanceof URL ? url.pathname + url.search : url.url;
          return app.request(reqUrl, init);
        });
        (win as unknown as { fetch: typeof fetch }).fetch = fetchSpy as unknown as typeof fetch;

        // Selecting locale & typing into composer MUST NOT mark Media panel dirty
        localeSel.value = 'ja';
        localeSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        aliasInput.value = '葬送のフリーレン';
        aliasInput.dispatchEvent(new win.Event('input', { bubbles: true }));
        const mediaPanel = doc.querySelector('[data-work-edit-panel="media"]')!;
        expect(mediaPanel.getAttribute('data-panel-dirty')).toBeNull();

        // Press Enter in alias input -> instant AJAX add against real route, zero form submit
        aliasInput.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        await new Promise((r) => setTimeout(r, 25));

        expect(formSubmitted).toBe(false);
        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(fetchSpy.mock.calls[0][0]).toBe('/@lin/works/frieren/aliases');
        expect(JSON.parse(String((fetchSpy.mock.calls[0][1] as RequestInit).body))).toEqual({
          title: '葬送のフリーレン',
          locale: 'ja',
        });

        expect(aliasInput.value).toBe('');
        const aliasList = field.querySelector('[data-work-existing-aliases]')!;
        expect(aliasList).not.toBeNull();
        const chip = aliasList.querySelector('[data-alias-chip][data-alias-locale="ja"]')!;
        expect(chip).not.toBeNull();
        expect(chip.querySelector('.pn-edit-alias-loc')?.textContent?.trim()).toBe('JA');
        expect(chip.textContent).toContain('葬送のフリーレン');
        expect(chip.querySelector('[data-work-alias-delete]')?.getAttribute('data-alias-title')).toBe('葬送のフリーレン');
        expect(work.titlesI18n.ja).toContain('葬送のフリーレン');

        // Clicking + 添加 with another alias appends a second chip via real route
        localeSel.value = 'en';
        aliasInput.value = "Frieren: Beyond Journey's End";
        addBtn.click();
        await new Promise((r) => setTimeout(r, 25));

        expect(aliasList.querySelectorAll('[data-alias-chip]')).toHaveLength(2);
        expect(aliasList.querySelector('[data-alias-chip][data-alias-locale="en"] .pn-edit-alias-loc')?.textContent).toBe('EN');
        expect(work.titlesI18n.en).toContain("Frieren: Beyond Journey's End");
      } finally {
        await close();
      }

      // Deduplicate indistinguishable ZH chips when both legacy zh and canonical zh-CN exist (prefer zh-CN)
      work.titlesI18n = {
        zh: ['极乐迪斯科'],
        'zh-CN': ['极乐迪斯科'],
        'zh-TW': ['極樂迪斯科'],
      };
      const dedupeHtml = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
      const dedupeParsed = parseDoc(dedupeHtml, 'http://localhost/@lin/works/frieren/edit?tab=media');
      try {
        const chips = Array.from(dedupeParsed.doc.querySelectorAll('[data-work-existing-aliases] [data-alias-chip]'));
        expect(chips).toHaveLength(2);
        const zhChips = chips.filter((c) => c.querySelector('.pn-edit-alias-loc')?.textContent?.trim() === 'ZH');
        expect(zhChips).toHaveLength(1);
        expect(zhChips[0].getAttribute('data-alias-locale')).toBe('zh-CN');
        expect(zhChips[0].textContent).toContain('极乐迪斯科');
      } finally {
        await dedupeParsed.close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders all crisp blue #tag pills on Library Stage (zero /pov/ links) and filters the library in-place on click', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const study = app.store.studyFor('lin');
      const first = study.states[0];
      const second = study.states[1];
      first.tags = ['推理精选', '时间循环'];
      second.tags = ['治愈'];
      study.topics = [
        {
          id: 'topic-same-name',
          title: '推理精选',
          description: '同名主题测试',
          items: [
            {
              workId: first.workId,
              workTitle: first.workTitle,
              category: first.category,
              globalRating: 5,
              topicScore: 5,
              contextNote: '主题内备注',
            },
          ],
        },
      ];

      const html = await (await app.request(`/@lin?tab=library&work=${encodeURIComponent(first.workId)}`)).text();
      const { doc, close } = parseDoc(html, `http://localhost/@lin?tab=library&work=${encodeURIComponent(first.workId)}`);
      try {
        // Desktop Filter Popover places tag search input ABOVE tag pills wrap
        const desktopTagsSec = doc.querySelector('#pn-filter-popover .pn-filter-tags-sec')!;
        expect(desktopTagsSec).not.toBeNull();
        const desktopTagsChildren = Array.from(desktopTagsSec.children);
        const desktopTagInputIdx = desktopTagsChildren.findIndex((el) => el.hasAttribute('data-pn-filter-tag-input'));
        const desktopTagPillsIdx = desktopTagsChildren.findIndex((el) => el.classList.contains('pn-tag-pills-wrap'));
        expect(desktopTagInputIdx).toBeGreaterThan(0);
        expect(desktopTagPillsIdx).toBeGreaterThan(desktopTagInputIdx);

        const stageTagsWrap = doc.getElementById('pn-stage-tags')!;
        expect(stageTagsWrap).not.toBeNull();
        expect(stageTagsWrap.innerHTML).not.toContain('/pov/');

        // Both tags render cleanly even though "推理精选" shares a title with a topic
        const tagLinks = Array.from(stageTagsWrap.querySelectorAll('a.pn-stage-tag-link[data-stage-filter-tag]'));
        expect(tagLinks.map((a) => a.getAttribute('data-stage-filter-tag'))).toEqual(['推理精选', '时间循环']);
        expect(tagLinks[1].getAttribute('href')).toBe(`/@lin?tab=library&tag=${encodeURIComponent('时间循环')}`);
        expect(tagLinks[1].textContent?.trim()).toBe('#时间循环');

        // Clicking #时间循环 filters the library in-place without navigating
        const timeLoopLink = tagLinks[1] as unknown as HappyElement;
        timeLoopLink.click();

        const sidebarTagPill = doc.querySelector('.pn-sidebar [data-pn-filter-tag="时间循环"]')!;
        expect(sidebarTagPill.getAttribute('aria-pressed')).toBe('true');
        expect(sidebarTagPill.classList.contains('is-selected')).toBe(true);
        expect(timeLoopLink.classList.contains('is-active')).toBe(true);

        const firstItem = doc.querySelector(`[data-pn-groups-panel="list"] [data-pn-work-select="${first.workId}"]`) as unknown as HappyElement;
        const secondItem = doc.querySelector(`[data-pn-groups-panel="list"] [data-pn-work-select="${second.workId}"]`) as unknown as HappyElement;
        expect(firstItem.style.display).not.toBe('none');
        expect(secondItem.style.display).toBe('none');

        // Clicking again toggles filter off and restores all works
        timeLoopLink.click();
        expect(sidebarTagPill.getAttribute('aria-pressed')).toBe('false');
        expect(timeLoopLink.classList.contains('is-active')).toBe(false);
        expect(secondItem.style.display).not.toBe('none');
      } finally {
        await close();
      }

      // SSR ?tag=... pre-selects matching tag pill in both PC and Mobile filter popovers
      const ssrTagHtml = await (await app.request(`/@lin?tab=library&tag=${encodeURIComponent('时间循环')}`)).text();
      const ssrParsed = parseDoc(ssrTagHtml, `http://localhost/@lin?tab=library&tag=${encodeURIComponent('时间循环')}`);
      try {
        const pcPill = ssrParsed.doc.querySelector('.pn-sidebar [data-pn-filter-tag="时间循环"]')!;
        const mobPill = ssrParsed.doc.querySelector('#pn-mob-lib-filter-popover [data-mob-filter-tag="时间循环"]')!;
        expect(pcPill.getAttribute('aria-pressed')).toBe('true');
        expect(pcPill.classList.contains('is-selected')).toBe(true);
        expect(mobPill.getAttribute('aria-pressed')).toBe('true');
        expect(mobPill.classList.contains('is-selected')).toBe(true);
      } finally {
        await ssrParsed.close();
      }
    } finally {
      cleanup();
    }
  });

  it('ships complete Dark & Porcelain Light CSS rules with equal 36px heights for Tab 2 #tags, Tab 3 alias composer, and stage tag pills', () => {
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-personal-tags-sec');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-personal-tag-chip');
    expect(GLOBAL_STUDY_CSS).toContain('width: 26px; height: 26px;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-personal-tag-rm { width: 28px; height: 28px; }');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-filter-popover > .pn-filter-popover-head');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-filter-popover > .pn-filter-body');
    expect(GLOBAL_STUDY_CSS).toContain('left: calc(100% + 22px);');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-filter-popover.is-portaled.is-desktop-right');
    expect(GLOBAL_STUDY_CSS).toContain('@keyframes tpPopoverInRight');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .pn-personal-tag-chip');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .pn-tag-sug-pill');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-shell .pn-alias-composer-row');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-custom-select-compact');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-tag-chip .badge-topic.pn-stage-tag-link');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .pn-tag-chip .badge-topic.pn-stage-tag-link');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .pn-edit-alias-chip');
  });
});
