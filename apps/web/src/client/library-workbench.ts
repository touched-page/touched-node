import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';
import { renderLibraryWorkbenchSetup } from './library-workbench-setup.js';
import { renderLibraryWorkbenchEvents, renderLibraryWorkbenchFilters } from './library-workbench-events.js';
import { renderLibraryWorkbenchClicks } from './library-workbench-clicks.js';

export function renderLibraryWorkbench(config: ClientScriptConfig): ClientScriptParts {
  const rankShortJs = cfgJs(config, 'TP_CFG.i18nStrings?.rankShort || ""', config.i18nStrings.rankShort);
  const savedJs = cfgJs(config, 'TP_CFG.i18nStrings?.saved || ""', config.i18nStrings.saved);
  const inThemePrefixJs = cfgJs(config, 'TP_CFG.i18nStrings?.inThemePrefix || ""', config.i18nStrings.inThemePrefix);
  return {
    setup: renderLibraryWorkbenchSetup(config) + `    const initLibraryWorkbenchMount = () => { try {
      if (new URLSearchParams(location.search).get('filter') === 'open') {
        const sidebar = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
        const pop = document.getElementById('pn-filter-popover');
        const toggleBtn = document.querySelector('[data-pn-filter-toggle]');
        if (pop) {
          if (sidebar) sidebar._tpLibPop = pop;
          pop.classList.add('is-open');
          if (toggleBtn) positionDesktopRightFilterPopover(pop, sidebar, toggleBtn);
        }
        if (toggleBtn) {
          toggleBtn.classList.add('is-active');
          toggleBtn.setAttribute('aria-expanded', 'true');
        }
        applyLibraryFilters();
      }
      const initResPill = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail) [data-pn-filter-resonance][aria-pressed="true"]');
      const initTopicPill = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail) [data-pn-filter-topic][aria-pressed="true"]');
      const initTagPill = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail) [data-pn-filter-tag][aria-pressed="true"]');
      const initMobPill = document.querySelector('[data-mob-lib-filter-popover] .pn-filter-pill[aria-pressed="true"]');
      if ((initResPill && initResPill.getAttribute('data-pn-filter-resonance') !== 'all') || initTopicPill || initTagPill || initMobPill) {
        applyLibraryFilters();
        applyMobileStreamFilters();
        const firstVis = document.querySelector('[data-pn-groups-panel="list"] .pn-list-item:not([style*="display: none"]):not([style*="display:none"])') || document.querySelector('.pn-sidebar .pn-list-item:not([style*="display: none"]):not([style*="display:none"])');
        if (firstVis) selectWorkOnStage(firstVis, true);
      }
    } catch (error) { console.warn('[touched.page] Fallback:', error); } };
    if (typeof tpDeferInitToMount === 'undefined') initLibraryWorkbenchMount();
    const syncTopicStudioState = () => {
      const form = document.querySelector('[data-topic-edit-form]');
      if (!form) return;
      const cards = Array.from(form.querySelectorAll('[data-topic-work-card]'));
      const selectedCards = [];
      cards.forEach((card) => {
        const cb = card.querySelector('[data-topic-membership-toggle]');
        const isChecked = Boolean(cb && cb.checked);
        card.classList.toggle('is-selected', isChecked);
        if (isChecked) selectedCards.push(card);
      });
      const countEl = form.querySelector('[data-topic-selected-count]');
      if (countEl) {
        const unit = countEl.getAttribute('data-unit') || '';
        countEl.textContent = unit ? (selectedCards.length + ' ' + unit) : String(selectedCards.length);
      }
      const tabCountEl = form.querySelector('[data-topic-tab-count]');
      if (tabCountEl) {
        tabCountEl.textContent = String(selectedCards.length);
      }
      const collageEl = form.querySelector('[data-topic-collage]');
      if (collageEl) {
        let slotsHtml = '';
        for (let i = 0; i < 4; i++) {
          const sel = selectedCards[i];
          if (sel) {
            const cov = sel.getAttribute('data-work-cover') || '';
            const isNsfw = sel.getAttribute('data-work-nsfw') === 'true';
            const blurCls = isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient() ? ' class="is-nsfw-thumb-blur"' : '';
            const noProxyAttr = isNsfw ? ' data-no-proxy="1" data-nsfw-img="1"' : '';
            const title = sel.querySelector('.pn-topic-work-title')?.textContent || '';
            slotsHtml += '<div class="pn-topic-collage-slot"><img' + blurCls + noProxyAttr + ' referrerpolicy="no-referrer" src="' + escapeClientHtml(cov) + '" alt="' + escapeClientHtml(title) + '" loading="lazy" /></div>';
          } else {
            slotsHtml += '<div class="pn-topic-collage-slot is-empty" aria-hidden="true"></div>';
          }
        }
        collageEl.innerHTML = slotsHtml;
      }
    };
    const applyTopicStudioFilters = () => {
      const form = document.querySelector('[data-topic-edit-form]');
      if (!form) return;
      const searchIn = form.querySelector('[data-topic-work-search]');
      const q = (searchIn ? searchIn.value : '').trim().toLowerCase();
      const activePill = form.querySelector('[data-topic-work-filter].is-active');
      const filterVal = (activePill ? activePill.getAttribute('data-topic-work-filter') || 'all' : 'all').toLowerCase();
      form.querySelectorAll('[data-topic-work-card]').forEach((card) => {
        const title = (card.getAttribute('data-work-title') || '').toLowerCase();
        const cat = (card.getAttribute('data-work-category') || '').toLowerCase();
        const cb = card.querySelector('[data-topic-membership-toggle]');
        const isSel = Boolean(cb && cb.checked);
        const matchSearch = !q || title.includes(q);
        const matchFilter =
          filterVal === 'all' ||
          (filterVal === 'selected' && isSel) ||
          cat === filterVal ||
          (filterVal === 'read' && cat === 'book') ||
          (filterVal === 'sound' && cat === 'audio');
        card.style.display = matchSearch && matchFilter ? '' : 'none';
      });
    };
` + renderLibraryWorkbenchEvents(config) + `    const getWorkEditTags = () => {
      const listEl = document.querySelector('[data-active-topics-list]');
      if (!listEl) return [];
      return Array.from(listEl.querySelectorAll('[data-active-topic-row]')).map((r) => (r.getAttribute('data-active-topic-row') || '').trim()).filter(Boolean).slice(0, 50);
    };
    const syncWorkEditTopicsDom = (markDirty) => {
      const listEl = document.querySelector('[data-active-topics-list]');
      const nextTopics = getWorkEditTags();
      let visSugCount = 0;
      document.querySelectorAll('[data-toggle-tag-sug]').forEach((btn) => {
        const tp = btn.getAttribute('data-toggle-tag-sug') || '';
        const isSel = nextTopics.includes(tp);
        btn.classList.toggle('is-active', isSel);
        btn.hidden = isSel;
        btn.style.display = isSel ? 'none' : '';
        if (!isSel) visSugCount++;
      });
      const sugWrap = document.querySelector('[data-tag-suggestions]');
      if (sugWrap) sugWrap.hidden = visSugCount === 0;
      if (markDirty && listEl) {
        markWorkEditPanelDirty(listEl);
      }
    };
    const addWorkEditTopicRow = (rawTitle, markDirty, initScore, initNote) => {
      const cleanTitle = String(rawTitle || '').trim().replace(/^#+/, '').trim();
      if (!cleanTitle) return;
      const listEl = document.querySelector('[data-active-topics-list]');
      if (!listEl) return;
      const existingRows = Array.from(listEl.querySelectorAll('[data-topic-edit-row]'));
      if (existingRows.some((r) => r.getAttribute('data-active-topic-row') === cleanTitle) || existingRows.length >= 50) return;
      const sugBtn = Array.from(document.querySelectorAll('[data-toggle-tag-sug]')).find((b) => b.getAttribute('data-toggle-tag-sug') === cleanTitle);
      const topicKey = sugBtn?.getAttribute('data-sug-topic-id') || ('new:' + cleanTitle);
      let defTiers = {};
      let customTiers = {};
      try { defTiers = JSON.parse(listEl.getAttribute('data-default-tiers') || '{}'); } catch (error) { console.warn('[touched.page] Fallback:', error); }
      try { customTiers = JSON.parse(sugBtn?.getAttribute('data-sug-tier-labels') || '{}'); } catch (error) { console.warn('[touched.page] Fallback:', error); }
      const optUnrated = listEl.getAttribute('data-opt-unrated') || '';
      const ratingAria = listEl.getAttribute('data-rating-aria') || '';
      const notePh = listEl.getAttribute('data-note-placeholder') || '';
      const remAria = listEl.getAttribute('data-remove-aria') || '×';
      const optsHtml = ['5', '4', '3', '2', '1'].map((r) => {
        const lbl = customTiers[r] || defTiers[r] || r;
        const isSel = String(initScore || '') === r;
        return '<option value="' + r + '"' + (isSel ? ' selected' : '') + '>' + escapeClientHtml(lbl) + '</option>';
      }).join('');
      const rowHtml = '<div class="pn-topic-edit-row" data-topic-edit-row data-active-topic-row="' + escapeClientHtml(cleanTitle) + '" data-topic-key="' + escapeClientHtml(topicKey) + '">' +
        '<div class="pn-topic-row-badge"><input type="hidden" name="topicIds" value="' + escapeClientHtml(topicKey) + '" /><span class="badge-mono badge-topic">' + escapeClientHtml(cleanTitle) + '</span></div>' +
        '<select name="topicScore_' + escapeClientHtml(topicKey) + '" class="pn-edit-select" data-tp-select aria-label="' + escapeClientHtml(cleanTitle + ' ' + ratingAria) + '"><option value="">' + escapeClientHtml(optUnrated) + '</option>' + optsHtml + '</select>' +
        '<input type="text" name="topicNote_' + escapeClientHtml(topicKey) + '" value="' + escapeClientHtml(initNote || '') + '" placeholder="' + escapeClientHtml(notePh) + '" class="pn-edit-input" />' +
        '<button type="button" class="pn-fp-action-btn is-danger pn-topic-remove-btn" data-remove-work-topic="' + escapeClientHtml(cleanTitle) + '" aria-label="' + escapeClientHtml(remAria) + '">×</button>' +
        '</div>';
      listEl.insertAdjacentHTML('beforeend', rowHtml);
      initCustomSelects();
      syncWorkEditTopicsDom(markDirty);
    };
    const initActiveTopicsList = document.querySelector('[data-active-topics-list]');
    if (initActiveTopicsList) {
      initActiveTopicsList._initialRows = Array.from(initActiveTopicsList.querySelectorAll('[data-topic-edit-row]')).map((r) => ({
        title: r.getAttribute('data-active-topic-row') || '',
        score: r.querySelector('select')?.value || '',
        note: r.querySelector('input[type="text"]')?.value || '',
      }));
    }
    const commitWorkEditDraftTags = (draftIn) => {
      if (!draftIn) return;
      const incoming = (draftIn.value || '').split(/[,，]/).map((s) => s.trim().replace(/^#+/, '').trim()).filter(Boolean);
      draftIn.value = '';
      if (!incoming.length) return;
      incoming.forEach((tg) => addWorkEditTopicRow(tg, true));
    };
    const PERSONAL_TAG_CLOSE_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    const getPersonalTags = () => {
      const activeWrap = document.querySelector('[data-personal-tags-active]');
      if (activeWrap) {
        return Array.from(activeWrap.querySelectorAll('[data-personal-tag-chip]')).map((el) => (el.getAttribute('data-personal-tag-chip') || '').trim()).filter(Boolean).slice(0, 50);
      }
      const hiddenIn = document.querySelector('[data-personal-tags-hidden]');
      if (!hiddenIn) return [];
      return Array.from(new Set((hiddenIn.value || '').split(/[,，]/).map((s) => s.trim().replace(/^#+/, '').trim()).filter(Boolean))).slice(0, 50);
    };
    const syncPersonalTagsDom = (markDirty) => {
      const activeWrap = document.querySelector('[data-personal-tags-active]');
      const nextTags = getPersonalTags();
      const hiddenIn = document.querySelector('[data-personal-tags-hidden]');
      if (hiddenIn) hiddenIn.value = nextTags.join(', ');
      if (activeWrap) activeWrap.hidden = nextTags.length === 0;
      let visSugCount = 0;
      document.querySelectorAll('[data-toggle-personal-tag-sug]').forEach((btn) => {
        const tg = btn.getAttribute('data-toggle-personal-tag-sug') || '';
        const isSel = nextTags.includes(tg);
        btn.classList.toggle('is-active', isSel);
        btn.hidden = isSel;
        btn.style.display = isSel ? 'none' : '';
        if (!isSel) visSugCount++;
      });
      const sugWrap = document.querySelector('[data-personal-tag-suggestions]');
      if (sugWrap) sugWrap.hidden = visSugCount === 0;
      if (markDirty && activeWrap) markWorkEditPanelDirty(activeWrap);
    };
    const addPersonalTagChip = (rawTag, markDirty) => {
      const cleanTag = String(rawTag || '').trim().replace(/^#+/, '').trim().slice(0, 40);
      if (!cleanTag) return;
      const activeWrap = document.querySelector('[data-personal-tags-active]');
      if (!activeWrap) return;
      const existing = getPersonalTags();
      if (existing.includes(cleanTag) || existing.length >= 50) return;
      const ariaTpl = activeWrap.getAttribute('data-remove-aria-tpl') || 'Remove {tag}';
      const removeAria = ariaTpl.replace('{tag}', cleanTag);
      activeWrap.insertAdjacentHTML(
        'beforeend',
        '<span class="pn-personal-tag-chip" data-personal-tag-chip="' + escapeClientHtml(cleanTag) + '"><span class="pn-personal-tag-text">#' + escapeClientHtml(cleanTag) + '</span><button type="button" class="pn-personal-tag-rm" data-remove-personal-tag="' + escapeClientHtml(cleanTag) + '" title="' + escapeClientHtml(removeAria) + '" aria-label="' + escapeClientHtml(removeAria) + '">' + PERSONAL_TAG_CLOSE_SVG + '</button></span>',
      );
      const dl = document.getElementById('pn-edit-personal-tags-datalist');
      if (dl && !Array.from(dl.options).some((o) => o.value === cleanTag)) {
        const opt = document.createElement('option');
        opt.value = cleanTag;
        dl.appendChild(opt);
      }
      syncPersonalTagsDom(markDirty);
    };
    const removePersonalTagChip = (tagVal, markDirty) => {
      const activeWrap = document.querySelector('[data-personal-tags-active]');
      if (!activeWrap || !tagVal) return;
      const chip = Array.from(activeWrap.querySelectorAll('[data-personal-tag-chip]')).find((el) => el.getAttribute('data-personal-tag-chip') === tagVal);
      if (chip) {
        chip.remove();
        syncPersonalTagsDom(markDirty);
      }
    };
    const commitPersonalTagDraft = (draftIn) => {
      if (!draftIn) return;
      const incoming = (draftIn.value || '').split(/[,，]/).map((s) => s.trim().replace(/^#+/, '').trim()).filter(Boolean);
      draftIn.value = '';
      if (!incoming.length) return;
      incoming.forEach((tg) => addPersonalTagChip(tg, true));
    };
    const initPersonalTagsWrap = document.querySelector('[data-personal-tags-active]');
    if (initPersonalTagsWrap) {
      initPersonalTagsWrap._initialPersonalTags = getPersonalTags();
    }
    const serializeWorkEditCurationState = (panel) => {
      const p = panel || document.querySelector('[data-work-edit-panel="curation"]');
      if (!p) return '';
      const topics = Array.from(p.querySelectorAll('[data-active-topics-list] [data-topic-edit-row]'))
        .map((r) => ({
          title: (r.getAttribute('data-active-topic-row') || '').trim(),
          score: (r.querySelector('select')?.value || '').trim(),
          note: (r.querySelector('input[type="text"]')?.value || '').trim(),
        }))
        .sort((a, b) => a.title.localeCompare(b.title));
      const tags = [...getPersonalTags()].sort();
      const topicDraft = (p.querySelector('[data-tag-draft-input]')?.value || '').trim();
      const tagDraft = (p.querySelector('[data-personal-tag-input]')?.value || '').trim();
      return JSON.stringify({ topics, tags, topicDraft, tagDraft });
    };
    const syncCurationPanelDirtyState = (panel) => {
      const p = panel || document.querySelector('[data-work-edit-panel="curation"]');
      if (!p || typeof p._initialCurationSnapshot !== 'string') return false;
      const isDirty = serializeWorkEditCurationState(p) !== p._initialCurationSnapshot;
      const tabBtn = document.querySelector('[role="tab"][data-work-edit-tab="curation"]') || document.querySelector('[data-work-edit-tab="curation"]');
      if (isDirty) {
        p.setAttribute('data-panel-dirty', 'true');
        if (tabBtn) tabBtn.classList.add('is-dirty');
        const savedToast = document.querySelector('[data-work-edit-saved]');
        if (savedToast) savedToast.hidden = true;
      } else {
        p.removeAttribute('data-panel-dirty');
        if (tabBtn) tabBtn.classList.remove('is-dirty');
      }
      syncWorkEditDirtyHint();
      if (typeof scheduleLiquidGliderSync === 'function') scheduleLiquidGliderSync();
      return true;
    };
    const initCurationPanel = document.querySelector('[data-work-edit-panel="curation"]');
    if (initCurationPanel) {
      initCurationPanel._initialCurationSnapshot = serializeWorkEditCurationState(initCurationPanel);
    }
    const commitAddTagInput = (inputEl) => {
      if (!inputEl) return;
      const rawTag = (inputEl.value || '').trim().replace(/^#+/, '').trim();
      if (!rawTag) return;
      const { workId, isOwner } = getWorkbenchMeta();
      if (!workId || !isOwner) return;
      const activeItem = document.querySelector('[data-pn-work-select="' + workId + '"]');
      let tags = [];
      try { tags = JSON.parse(activeItem?.getAttribute('data-pn-tags') || '[]'); } catch (error) { console.warn('[touched.page] Fallback:', error); }
      if (!tags.includes(rawTag) && tags.length < 50) {
        const nextTags = [...tags, rawTag];
        const dl = document.getElementById('pn-all-tags-list');
        if (dl && !Array.from(dl.options).some((o) => o.value === rawTag)) {
          const opt = document.createElement('option');
          opt.value = rawTag;
          dl.appendChild(opt);
        }
        inputEl.value = '';
        renderStageTagsDom(nextTags, isOwner);
        saveInlineMark({ tags: nextTags });
      } else {
        inputEl.value = '';
      }
    };
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === 's') {
        const editForm = document.querySelector('[data-work-edit-form]');
        if (editForm) {
          e.preventDefault();
          if (editForm.getAttribute('data-work-editor-mode') === 'create' && editForm.querySelector('[data-add-work-submit]')?.disabled) return;
          const draftIn = editForm.querySelector('[data-tag-draft-input]');
          if (draftIn && draftIn.value.trim()) commitWorkEditDraftTags(draftIn);
          const pTagIn = editForm.querySelector('[data-personal-tag-input]');
          if (pTagIn && pTagIn.value.trim()) commitPersonalTagDraft(pTagIn);
          if (typeof editForm.requestSubmit === 'function') editForm.requestSubmit();
          else editForm.submit();
          return;
        }
      }
      if (e.target && e.target.matches && e.target.matches('[data-tag-draft-input]') && !e.isComposing && e.keyCode !== 229 && (e.key === 'Enter' || e.key === ',' || e.key === '，')) {
        e.preventDefault();
        commitWorkEditDraftTags(e.target);
        return;
      }
      if (e.target && e.target.matches && e.target.matches('[data-personal-tag-input]') && !e.isComposing && e.keyCode !== 229 && (e.key === 'Enter' || e.key === ',' || e.key === '，')) {
        e.preventDefault();
        commitPersonalTagDraft(e.target);
        return;
      }
      if (e.target.matches('[data-inline-status-input]') && e.key === 'Enter') {
        e.preventDefault();
        e.target.blur();
        return;
      }
      if (e.target.matches('[data-add-tag-input]') && e.key === 'Enter') {
        e.preventDefault();
        commitAddTagInput(e.target);
      }
    });
    document.addEventListener('focusout', (e) => {
      if (e.target.matches('[data-inline-status-input]')) {
        const { workId, isOwner } = getWorkbenchMeta();
        if (!workId || !isOwner) return;
        const activeItem = document.querySelector('[data-pn-work-select="' + workId + '"]');
        const prevStatus = activeItem?.getAttribute('data-pn-status') ?? '';
        const nextStatus = (e.target.value || '').trim();
        if (nextStatus !== prevStatus) {
          saveInlineMark({ statusText: nextStatus });
        }
      }
    });
    document.addEventListener('submit', async (e) => {
      const workEditForm = e.target.closest('[data-work-edit-form]');
      if (workEditForm) {
        const draftIn = workEditForm.querySelector('[data-tag-draft-input]');
        if (draftIn && draftIn.value.trim()) commitWorkEditDraftTags(draftIn);
        const pTagIn = workEditForm.querySelector('[data-personal-tag-input]');
        if (pTagIn && pTagIn.value.trim()) commitPersonalTagDraft(pTagIn);
      }
      const newTopicForm = e.target.closest('[data-pn-new-topic-form]');
      if (newTopicForm) {
        e.preventDefault();
        const { handle, isOwner } = getWorkbenchMeta();
        const input = newTopicForm.querySelector('[name="title"]');
        const title = (input?.value || '').trim();
        if (!title || !isOwner) return;
        try {
          const res = await fetch('/@' + encodeURIComponent(handle) + '/topics', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-requested-with': 'fetch' },
            body: JSON.stringify({ title }),
          });
          if (res.ok) {
            const data = await res.json().catch(() => null);
            const topic = data?.topic || { id: 'topic-' + Date.now(), title, items: [] };
            if (input) input.value = '';
            const tree = document.querySelector('[data-pn-topics-tree]');
            if (tree) {
              tree.insertAdjacentHTML('beforeend', '<div data-pn-topic-group="' + escapeClientHtml(topic.id) + '"><details class="pn-tree-group" open><summary class="pn-group-title"><span class="pn-tree-sign" aria-hidden="true"></span><span class="pn-group-name">' + escapeClientHtml(topic.title) + '</span><span class="pn-group-count" data-pn-group-count>(0)</span><span class="pn-group-actions"><span class="pn-topic-rank-link" data-open-topic-tier="' + escapeClientHtml(topic.id) + '" title="' + escapeClientHtml(${rankShortJs}) + '"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg></span></span></summary><div class="pn-group-items"></div></details></div>');
            }
            const scopeSel = document.querySelector('[data-tm-scope-select]');
            if (scopeSel && !scopeSel.querySelector('option[value="' + topic.id + '"]')) {
              const opt = document.createElement('option');
              opt.value = topic.id;
              opt.textContent = topic.title + ' (0)';
              scopeSel.appendChild(opt);
              rebuildCustomSelectMenu(scopeSel);
            }
            document.querySelectorAll('[data-study-topics]').forEach((holder) => {
              try {
                const topics = JSON.parse(holder.getAttribute('data-study-topics') || '[]');
                topics.push({ id: topic.id, title: topic.title, items: [] });
                holder.setAttribute('data-study-topics', JSON.stringify(topics));
              } catch (error) { console.warn('[touched.page] Fallback:', error); }
            });
            flashPnFeedback(${savedJs});
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          }
        } catch (error) { console.warn('[touched.page] Fallback:', error); }
        return;
      }
      const markForm = e.target.closest('#pn-stage-mark-form');
      if (!markForm) return;
      e.preventDefault();
      const { workId, isOwner } = getWorkbenchMeta();
      if (!workId || !isOwner) return;
      const rating = markForm.querySelector('[name="rating"]')?.value || 'ready';
      const ratingLabel = markForm.querySelector('[name="rating"]')?.selectedOptions?.[0]?.textContent || rating;
      const statusText = (markForm.querySelector('[name="statusText"]')?.value || '').trim();
      const rawTags = markForm.querySelector('[name="tags"]')?.value || '';
      const tags = Array.from(new Set(rawTags.split(/[,，]/).map((t) => t.trim().replace(/^#+/, '')).filter(Boolean))).slice(0, 50);
      const topicTitle = (markForm.querySelector('[name="topicTitle"]')?.value || '').trim();
      const topicNote = (markForm.querySelector('[name="topicNote"]')?.value || '').trim();
      const topicScoreRaw = markForm.querySelector('[name="topicScore"]')?.value || '';
      const topicScore = topicScoreRaw ? Number(topicScoreRaw) : undefined;
      const visibility = markForm.querySelector('[name="visibility"]')?.value || 'public';
      const allowComments = markForm.querySelector('[name="allowComments"]') ? markForm.querySelector('[name="allowComments"]').checked : true;
      const note = (markForm.querySelector('[name="note"]')?.value || '').trim();
      const tierBadge = document.getElementById('pn-stage-tier');
      if (tierBadge) { tierBadge.textContent = ratingLabel; tierBadge.setAttribute('data-tier', rating); }
      const inlineTier = document.querySelector('[data-inline-tier-select]');
      if (inlineTier) { inlineTier.value = rating; inlineTier.setAttribute('data-tier', rating); }
      if (typeof syncStageReviewNote === 'function') syncStageReviewNote(note); else { const noteEl = document.getElementById('pn-stage-note'); if (noteEl) noteEl.textContent = note; }
      renderStageTagsDom(tags, isOwner);
      moveSidebarItemToTier(workId, rating, ratingLabel);
      if (topicTitle) {
        const topicsWrap = document.getElementById('pn-stage-topics');
        const scoreLabel = topicScoreRaw ? markForm.querySelector('[name="topicScore"]')?.selectedOptions?.[0]?.textContent : '';
        if (topicsWrap) {
          const cardHtml = '<div class="pn-topic-note-row"><button type="button" class="pn-topic-inline-link"><span class="pn-topic-inline-prefix">' + escapeClientHtml(${inThemePrefixJs}) + '</span><strong class="pn-topic-inline-title">「' + escapeClientHtml(topicTitle) + '」</strong>' + (scoreLabel ? '<span class="pn-topic-inline-tier" data-tier="' + escapeClientHtml(topicScoreRaw) + '" data-topic-score="' + escapeClientHtml(topicScoreRaw) + '">' + escapeClientHtml(scoreLabel) + '</span>' : '') + '</button>' + (topicNote ? '<span class="pn-topic-inline-sep">—</span><span class="pn-topic-inline-note">' + escapeClientHtml(topicNote) + '</span>' : '') + '</div>';
          if (topicsWrap.querySelector('.pn-topic-note-row')) topicsWrap.insertAdjacentHTML('afterbegin', cardHtml);
          else topicsWrap.innerHTML = cardHtml;
        }
      }
      renderStageTagsDom(tags, isOwner);
      await saveInlineMark({ rating, statusText, tags, note, visibility, allowComments, topicTitle, topicNote, topicScore });
      closeStageDialog(document.getElementById('pn-stage-log-dialog'));
    });

`,
    clicks: {
      filters: renderLibraryWorkbenchFilters(config),
      ...renderLibraryWorkbenchClicks(config),
    },
    after: '',
  };
}
