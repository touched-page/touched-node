import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';
import { proxyImageUrl } from '../i18n.js';
import { renderSettingsProfileEvents } from './settings-profile.js';
import { renderLibraryFilterPillsClicks } from './library-filter-pills.js';
import { renderCollectWorkClickHandler } from './collect-work.js';
import { renderCustomSelectA11yEvents, renderCustomSelectClickHandlers } from './custom-select-a11y.js';

export function renderLibraryWorkbenchEvents(config: ClientScriptConfig): string {
  const savedJs = cfgJs(config, 'TP_CFG.i18nStrings?.saved || ""', config.i18nStrings.saved);
  const saveFailedJs = cfgJs(config, 'TP_CFG.i18nStrings?.saveFailed || ""', config.i18nStrings.saveFailed);
  return `${renderSettingsProfileEvents()}${renderCustomSelectA11yEvents()}    const proxyEditImageUrl = ${proxyImageUrl.toString()};
    const refreshWorkEditCoverPreview = (coverIn = document.querySelector('[data-edit-cover-input]')) => {
      const coverPreview = document.getElementById('pn-edit-cover-preview');
      if (!coverIn || !coverPreview) return;
      const effectivePreview = (coverIn.value || '').trim() || coverIn.getAttribute('data-default-value') || coverIn.getAttribute('data-preview-fallback') || '';
      const globalNsfw = document.querySelector('[data-work-edit-form]')?.getAttribute('data-work-is-nsfw') === 'true';
      const customNsfwSel = document.querySelector('[data-edit-custom-nsfw]');
      const isNsfwWork = Boolean(document.querySelector('[data-edit-is-nsfw]')?.checked || globalNsfw || (customNsfwSel && customNsfwSel.value === 'true'));
      for (const attr of ['data-no-proxy', 'data-nsfw-img']) {
        if (isNsfwWork) coverPreview.setAttribute(attr, '1');
        else coverPreview.removeAttribute(attr);
      }
      coverPreview.removeAttribute('data-tp-fallback');
      coverPreview.removeAttribute('data-tp-proxied');
      if (effectivePreview) coverPreview.setAttribute('src', isNsfwWork ? effectivePreview : proxyEditImageUrl(effectivePreview));
      else if (isNsfwWork) coverPreview.removeAttribute('src');
    };
    const syncWorkEditTitlePreview = (inputEl) => {
      const titlePreview = document.querySelector('[data-edit-title-text]');
      if (!inputEl || !titlePreview) return;
      const fallback = inputEl.getAttribute('data-fallback-title') || inputEl.getAttribute('data-default-value') || '';
      titlePreview.textContent = (inputEl.value || '').trim() || fallback;
    };
    const syncWorkEditCategoryPreview = (selectEl) => {
      const catPreview = document.querySelector('[data-edit-cat-text]');
      if (!selectEl || !catPreview) return;
      const val = (selectEl.value || '').trim();
      const optLabel = selectEl.selectedOptions?.[0]?.textContent?.trim() || '';
      catPreview.textContent = val ? (optLabel || val) : (catPreview.getAttribute('data-default-cat') || optLabel);
    };
    const serializeWorkEditControl = (el, useDefault) => {
      if (el.type === 'checkbox' || el.type === 'radio') {
        return [el.name || '', el.type, el.value || '', Boolean(useDefault ? el.defaultChecked : el.checked)];
      }
      if (el.tagName === 'SELECT') {
        if (useDefault) {
          const opts = Array.from(el.options || []);
          const defOpt = opts.find((o) => o.defaultSelected) || opts[0];
          return [el.name || '', 'select', String(defOpt ? defOpt.value : '')];
        }
        return [el.name || '', 'select', String(el.value ?? '')];
      }
      return [el.name || '', el.type || 'text', String((useDefault ? el.defaultValue : el.value) ?? '')];
    };
    const serializeWorkEditPanelState = (panel, useDefault = false) => {
      if (!panel) return '';
      return JSON.stringify(
        Array.from(panel.querySelectorAll('input:not([type="hidden"]), textarea, select'))
          .filter((el) => !el.closest('[data-source-link-input]') && !el.closest('[data-work-alias-composer]'))
          .map((el) => serializeWorkEditControl(el, useDefault)),
      );
    };
    document.querySelectorAll('[data-work-edit-panel]').forEach((p) => {
      if (typeof p._initialPanelSnapshot !== 'string') p._initialPanelSnapshot = serializeWorkEditPanelState(p, false);
    });
    const syncWorkEditDirtyHint = () => {
      const hint = document.querySelector('[data-work-edit-dirty-hint]');
      const activePanel = document.querySelector('[data-work-edit-panel]:not([hidden])');
      const activeDirty = Boolean(activePanel && activePanel.getAttribute('data-panel-dirty') === 'true');
      const anyDirty = Boolean(document.querySelector('[data-work-edit-panel][data-panel-dirty="true"]'));
      if (hint) hint.hidden = !activeDirty;
      const dot = document.querySelector('[data-work-edit-dirty-dot]');
      if (dot) dot.hidden = !anyDirty;
      const saveBtn = document.querySelector('[data-work-edit-save-btn]');
      if (saveBtn) saveBtn.classList.toggle('is-dirty', anyDirty);
    };
    const markWorkEditPanelDirty = (targetEl) => {
      if (!targetEl || !targetEl.closest || targetEl.type === 'hidden' || targetEl.closest('[data-source-link-input]') || targetEl.closest('[data-work-alias-composer]')) return;
      const panel = targetEl.closest('[data-work-edit-panel]');
      if (!panel) return;
      if (panel.closest('[data-work-editor-mode="create"]')) return;
      const tabId = panel.getAttribute('data-work-edit-panel');
      if (tabId === 'curation' && typeof syncCurationPanelDirtyState === 'function' && syncCurationPanelDirtyState(panel)) return;
      if (typeof panel._initialPanelSnapshot !== 'string') {
        panel._initialPanelSnapshot = serializeWorkEditPanelState(panel, true);
      }
      const isDirty = serializeWorkEditPanelState(panel, false) !== panel._initialPanelSnapshot;
      const tabBtn = tabId ? (document.querySelector('[role="tab"][data-work-edit-tab="' + tabId + '"]') || document.querySelector('[data-work-edit-tab="' + tabId + '"]')) : null;
      if (isDirty) {
        panel.setAttribute('data-panel-dirty', 'true');
        if (tabBtn) tabBtn.classList.add('is-dirty');
        const savedToast = document.querySelector('[data-work-edit-saved]');
        if (savedToast) savedToast.hidden = true;
      } else {
        panel.removeAttribute('data-panel-dirty');
        if (tabBtn) tabBtn.classList.remove('is-dirty');
      }
      syncWorkEditDirtyHint();
      if (typeof scheduleLiquidGliderSync === 'function') scheduleLiquidGliderSync();
    };
    const resetWorkEditPanelInputs = (panel) => {
      if (!panel) return;
      panel.removeAttribute('data-panel-dirty');
      const tabId = panel.getAttribute('data-work-edit-panel');
      const tabBtn = tabId ? (document.querySelector('[role="tab"][data-work-edit-tab="' + tabId + '"]') || document.querySelector('[data-work-edit-tab="' + tabId + '"]')) : null;
      if (tabBtn) tabBtn.classList.remove('is-dirty');
      if (typeof scheduleLiquidGliderSync === 'function') scheduleLiquidGliderSync();
      panel.querySelectorAll('input:not([type="hidden"]), textarea, select').forEach((el) => {
        if (el.tagName === 'SELECT') {
          Array.from(el.options).forEach((o) => { o.selected = o.defaultSelected; });
          rebuildCustomSelectMenu(el);
        } else if (el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
        else el.value = el.defaultValue;
      });
      const activeList = panel.querySelector('[data-active-topics-list]');
      if (activeList && Array.isArray(activeList._initialRows) && typeof addWorkEditTopicRow === 'function') {
        activeList.innerHTML = '';
        activeList._initialRows.forEach((r) => addWorkEditTopicRow(r.title, false, r.score, r.note));
        if (typeof syncWorkEditTopicsDom === 'function') syncWorkEditTopicsDom(false);
      }
      const personalTagsWrap = panel.querySelector('[data-personal-tags-active]');
      if (personalTagsWrap && Array.isArray(personalTagsWrap._initialPersonalTags) && typeof addPersonalTagChip === 'function') {
        personalTagsWrap.innerHTML = '';
        personalTagsWrap._initialPersonalTags.forEach((tg) => addPersonalTagChip(tg, false));
        if (typeof syncPersonalTagsDom === 'function') syncPersonalTagsDom(false);
      }
      panel.querySelectorAll('.pn-tier-choice').forEach((lbl) => {
        const rb = lbl.querySelector('input[type="radio"]');
        if (rb) lbl.classList.toggle('is-selected', rb.checked);
      });
      const checkedRating = panel.querySelector('input[name="rating"]:checked');
      if (checkedRating) {
        const tierPreview = document.getElementById('pn-edit-tier-preview');
        const span = checkedRating.closest('.pn-tier-choice')?.querySelector('span');
        if (tierPreview) {
          tierPreview.setAttribute('data-tier', checkedRating.value);
          if (span) tierPreview.textContent = span.textContent || checkedRating.value;
        }
      }
      const checkedPlace = panel.querySelector('input[name="placement"]:checked');
      if (checkedPlace) {
        const placePreview = document.getElementById('pn-edit-placement-preview');
        if (placePreview) placePreview.hidden = checkedPlace.value !== 'inbox';
      }
      const statusIn = panel.querySelector('[data-edit-status-input]');
      if (statusIn) {
        const statusPreview = document.getElementById('pn-edit-status-preview');
        if (statusPreview) {
          const v = (statusIn.value || '').trim();
          statusPreview.textContent = v;
          statusPreview.hidden = !v;
        }
      }
      const coverIn = panel.querySelector('[data-edit-cover-input]');
      if (coverIn) refreshWorkEditCoverPreview(coverIn);
      else if (panel.querySelector('[data-edit-is-nsfw], [data-edit-custom-nsfw]')) refreshWorkEditCoverPreview();
      const titleIn = panel.querySelector('[data-edit-custom-title-input], input[name="sortTitle"]');
      if (titleIn) syncWorkEditTitlePreview(titleIn);
      const catSel = panel.querySelector('[data-edit-custom-category]');
      if (catSel) syncWorkEditCategoryPreview(catSel);
      if (typeof syncReviewNoteCounter === 'function') panel.querySelectorAll('[data-review-note-input]').forEach(syncReviewNoteCounter);
      syncWorkEditDirtyHint();
    };
    const activateWorkEditTab = (targetTab, scopeRoot) => {
      const root = (scopeRoot && scopeRoot.closest ? scopeRoot.closest('[data-work-edit-form]') : null) || document.querySelector('[data-work-edit-form]') || document;
      const isCreate = root !== document && root.getAttribute('data-work-editor-mode') === 'create';
      root.querySelectorAll('[role="tab"][data-work-edit-tab]').forEach((btn) => {
        const active = btn.getAttribute('data-work-edit-tab') === targetTab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      root.querySelectorAll('[data-work-edit-panel]').forEach((panel) => {
        panel.hidden = panel.getAttribute('data-work-edit-panel') !== targetTab;
      });
      const editScroll = root.querySelector('[data-work-edit-scroll]');
      if (editScroll) editScroll.scrollTop = 0;
      const activeTabIn = root.querySelector('[data-work-edit-active-tab]');
      if (activeTabIn) activeTabIn.value = targetTab;
      const switchTabIn = root.querySelector('[data-work-edit-switch-tab]');
      if (switchTabIn) switchTabIn.value = '';
      const savedToast = root.querySelector('[data-work-edit-saved]');
      if (savedToast) savedToast.hidden = true;
      if (!isCreate) {
        syncWorkEditDirtyHint();
        try {
          const nextUrl = new URL(location.href);
          nextUrl.searchParams.set('tab', targetTab);
          nextUrl.searchParams.delete('saved');
          history.replaceState(null, '', nextUrl.href);
        } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      }
    };
    const switchTopicEditMobileTab = (form, targetTab) => {
      if (!form) return;
      const next = targetTab === 'works' ? 'works' : 'basics';
      form.setAttribute('data-topic-mobile-tab', next);
      form.querySelectorAll('[data-topic-edit-tab]').forEach((btn) => {
        const active = btn.getAttribute('data-topic-edit-tab') === next;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    };
    document.addEventListener('keydown', (e) => {
      const topicTab = e.target && e.target.closest ? e.target.closest('[data-topic-edit-tablist] [role="tab"][data-topic-edit-tab]') : null;
      if (topicTab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
        const tablist = topicTab.closest('[data-topic-edit-tablist]') || document;
        const list = Array.from(tablist.querySelectorAll('[role="tab"][data-topic-edit-tab]'));
        const idx = list.indexOf(topicTab);
        if (idx >= 0 && list.length) {
          e.preventDefault();
          const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (idx + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
          list[next].focus(); list[next].click();
        }
        return;
      }
      const tab = e.target && e.target.closest ? e.target.closest('[data-work-edit-tablist] [role="tab"][data-work-edit-tab], .pn-edit-card-bar [role="tab"][data-work-edit-tab]') : null;
      if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      const tablist = tab.closest('[data-work-edit-tablist], .pn-edit-card-bar') || document;
      const list = Array.from(tablist.querySelectorAll('[role="tab"][data-work-edit-tab]'));
      const idx = list.indexOf(tab);
      if (idx < 0 || !list.length) return;
      e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (idx + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
      list[next].focus(); list[next].click();
    });
    document.addEventListener('input', (e) => {
      markWorkEditPanelDirty(e.target);
      if (e.target.matches('[data-edit-custom-title-input], input[name="sortTitle"]')) {
        syncWorkEditTitlePreview(e.target);
      }
      if (e.target.matches('[data-pn-search], [data-pn-filter-tag-input]')) applyLibraryFilters();
      if (e.target.matches('[data-mob-filter-tag-input]')) applyMobileStreamFilters();
      if (e.target.matches('[data-topic-work-search]')) applyTopicStudioFilters();
      if (e.target.matches('[data-edit-status-input]')) {
        const statusPreview = document.getElementById('pn-edit-status-preview');
        if (statusPreview) {
          const val = (e.target.value || '').trim();
          statusPreview.textContent = val;
          statusPreview.hidden = !val;
        }
      }
      if (e.target.matches('[data-edit-cover-input]')) refreshWorkEditCoverPreview(e.target);
    });
    document.addEventListener('change', async (e) => {
      markWorkEditPanelDirty(e.target);
      if (e.target.matches('[data-tm-scope-select], [data-tp-select], .pn-edit-select')) rebuildCustomSelectMenu(e.target);
      if (e.target.matches('[data-topic-edit-form] [data-topic-membership-toggle]')) {
        syncTopicStudioState();
        applyTopicStudioFilters();
        return;
      }
      if (e.target.matches('[data-work-edit-form] input[name="rating"]')) {
        const nextTier = e.target.value || 'ready';
        document.querySelectorAll('.pn-tier-radio-grid .pn-tier-choice').forEach((lbl) => {
          lbl.classList.toggle('is-selected', lbl.getAttribute('data-tier') === nextTier);
        });
        const tierPreview = document.getElementById('pn-edit-tier-preview');
        const labelSpan = e.target.closest('.pn-tier-choice')?.querySelector('span');
        if (tierPreview) {
          tierPreview.setAttribute('data-tier', nextTier);
          if (labelSpan) tierPreview.textContent = labelSpan.textContent || nextTier;
        }
        return;
      }
      if (e.target.matches('[data-work-edit-form] input[name="placement"]')) {
        const nextPlacement = e.target.value || 'library';
        document.querySelectorAll('.pn-placement-grid .pn-tier-choice').forEach((lbl) => {
          lbl.classList.toggle('is-selected', lbl.getAttribute('data-placement') === nextPlacement);
        });
        const placementPreview = document.getElementById('pn-edit-placement-preview');
        if (placementPreview) {
          placementPreview.hidden = nextPlacement !== 'inbox';
        }
        return;
      }
      if (e.target.matches('[data-work-edit-form] input[name="visibility"]')) {
        const nextVis = e.target.value || 'public';
        document.querySelectorAll('.pn-visibility-grid .pn-tier-choice').forEach((lbl) => {
          lbl.classList.toggle('is-selected', lbl.getAttribute('data-visibility') === nextVis);
        });
        const visPreview = document.querySelector('[data-create-vis-preview]');
        if (visPreview) {
          visPreview.textContent = nextVis === 'private'
            ? (visPreview.getAttribute('data-label-private') || 'Private')
            : (visPreview.getAttribute('data-label-public') || 'Public');
        }
        return;
      }
      if (e.target.matches('[data-edit-status-input]')) {
        const statusPreview = document.getElementById('pn-edit-status-preview');
        if (statusPreview) {
          const val = (e.target.value || '').trim();
          statusPreview.textContent = val;
          statusPreview.hidden = !val;
        }
      }
      if (e.target.matches('[data-edit-cover-input]')) refreshWorkEditCoverPreview(e.target);
      if (e.target.matches('[data-edit-is-nsfw], [data-edit-custom-nsfw]')) refreshWorkEditCoverPreview();
      if (e.target.matches('[data-edit-custom-category]')) syncWorkEditCategoryPreview(e.target);
      if (e.target.matches('[data-inline-tier-select]')) {
        const { workId, handle, isOwner } = getWorkbenchMeta();
        if (!workId || !isOwner) return;
        const targetTier = e.target.value;
        const targetLabel = e.target.selectedOptions?.[0]?.textContent || targetTier;
        e.target.setAttribute('data-tier', targetTier);
        const tierBadge = document.getElementById('pn-stage-tier');
        if (tierBadge) {
          tierBadge.textContent = targetLabel;
          tierBadge.setAttribute('data-tier', targetTier);
        }
        const formRating = document.querySelector('#pn-stage-mark-form [name="rating"]');
        if (formRating) formRating.value = targetTier;
        moveSidebarItemToTier(workId, targetTier, targetLabel);
        try {
          const res = await fetch('/@' + encodeURIComponent(handle) + '/tier-move', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ workId, targetTier }),
          });
          if (res.ok && typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          flashPnFeedback(res.ok ? ${savedJs} : ${saveFailedJs});
        } catch (error) {
          console.warn('[touched.page] Tier move failed:', error);
          flashPnFeedback(${saveFailedJs});
        }
      }
    });
`;
}

export function renderLibraryWorkbenchFilters(config: ClientScriptConfig): string {
  const hangZhTw = { '5': '夯', '4': '頂級', '3': '人上人', '2': 'NPC', '1': '拉完了' };
  const hangZhCn = { '5': '夯', '4': '顶级', '3': '人上人', '2': 'NPC', '1': '拉完了' };
  const litZhTw = { '5': '此生難忘', '4': '強力推薦', '3': '推薦', '2': '打發時間', '1': '不推薦' };
  const litJa = { '5': '忘れ難い', '4': '強く推す', '3': 'おすすめ', '2': '暇つぶし', '1': '推せない' };
  const litKo = { '5': '인생작', '4': '강력 추천', '3': '추천', '2': '킬링타임', '1': '비추천' };
  const litEn = { '5': 'Unforgettable', '4': 'Must-Try', '3': 'Recommend', '2': 'Time-Filler', '1': "Don't Rec" };
  const litZhCn = { '5': '此生难忘', '4': '强力推荐', '3': '推荐', '2': '打发时间', '1': '不推荐' };
  const hangPresetJs = cfgJs(
    config,
    `TP_CFG.locale === 'zh-TW' ? ${JSON.stringify(hangZhTw)} : ${JSON.stringify(hangZhCn)}`,
    config.locale === 'zh-TW' ? hangZhTw : hangZhCn,
  );
  const literaryPresetJs = cfgJs(
    config,
    `TP_CFG.locale === 'zh-TW' ? ${JSON.stringify(litZhTw)} : TP_CFG.locale === 'ja' ? ${JSON.stringify(litJa)} : TP_CFG.locale === 'ko' ? ${JSON.stringify(litKo)} : TP_CFG.locale === 'en' ? ${JSON.stringify(litEn)} : ${JSON.stringify(litZhCn)}`,
    config.locale === 'zh-TW' ? litZhTw : config.locale === 'ja' ? litJa : config.locale === 'ko' ? litKo : config.locale === 'en' ? litEn : litZhCn,
  );
  return `${renderCustomSelectClickHandlers()}${renderLibraryFilterPillsClicks()}      const searchClear = e.target.closest('[data-pn-search-clear]');
      if (searchClear) {
        const searchIn = document.querySelector('[data-pn-search]');
        if (searchIn) { searchIn.value = ''; applyLibraryFilters(); }
        return;
      }
      const topicTabBtn = e.target.closest('[data-topic-edit-tab]');
      if (topicTabBtn) {
        e.preventDefault();
        const form = topicTabBtn.closest('[data-topic-edit-form]') || document.querySelector('[data-topic-edit-form]');
        switchTopicEditMobileTab(form, topicTabBtn.getAttribute('data-topic-edit-tab') || 'basics');
        return;
      }
      const topicSaveBtn = e.target.closest('[data-topic-edit-form] button[type="submit"]:not([formnovalidate])');
      if (topicSaveBtn) {
        const form = topicSaveBtn.closest('[data-topic-edit-form]');
        const titleIn = form ? form.querySelector('input[name="title"]') : null;
        if (form && titleIn && !String(titleIn.value || '').trim()) {
          switchTopicEditMobileTab(form, 'basics');
        }
      }
      const topicFilterBtn = e.target.closest('[data-topic-work-filter]');
      if (topicFilterBtn) {
        e.preventDefault();
        document.querySelectorAll('[data-topic-work-filter]').forEach((b) => {
          const active = b === topicFilterBtn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        applyTopicStudioFilters();
        return;
      }
      const tierPresetBtn = e.target.closest('[data-tier-preset]');
      if (tierPresetBtn) {
        e.preventDefault();
        const preset = tierPresetBtn.getAttribute('data-tier-preset') || 'default';
        const form = tierPresetBtn.closest('[data-topic-edit-form]') || document;
        const presets = {
          hang: ${hangPresetJs},
          sd: { '5': 'S', '4': 'A', '3': 'B', '2': 'C', '1': 'D' },
          literary: ${literaryPresetJs},
        };
        ['5', '4', '3', '2', '1'].forEach((k) => {
          const input = form.querySelector('[data-tier-label-input="' + k + '"]');
          if (!input) return;
          if (preset === 'default') {
            input.value = input.getAttribute('data-default-label') || '';
          } else if (presets[preset] && presets[preset][k]) {
            input.value = presets[preset][k];
          }
        });
        return;
      }
      const openWorkMarkBtn = e.target.closest('[data-open-work-mark-dialog]');
      if (openWorkMarkBtn) {
        e.preventDefault();
        openStageDialog(document.getElementById('work-mark-dialog'));
        return;
      }
      const closeWorkMarkBtn = e.target.closest('[data-close-work-mark-dialog]');
      if (closeWorkMarkBtn) {
        e.preventDefault();
        closeStageDialog(document.getElementById('work-mark-dialog'));
        return;
      }
      const openStageEditBtn = e.target.closest('[data-open-stage-edit]');
      if (openStageEditBtn) {
        e.preventDefault();
        openStageDialog(document.getElementById('pn-stage-edit-dialog'));
        return;
      }
      const openStageLogBtn = e.target.closest('[data-open-stage-log]');
      if (openStageLogBtn) {
        e.preventDefault();
        openStageDialog(document.getElementById('pn-stage-log-dialog'));
        return;
      }
      const closeStageDialogBtn = e.target.closest('[data-close-stage-dialog]');
      if (closeStageDialogBtn) {
        e.preventDefault();
        const dlg = closeStageDialogBtn.closest('dialog');
        if (dlg && dlg.id === 'pn-stage-edit-dialog') {
          const addTagIn = dlg.querySelector('[data-add-tag-input]');
          if (addTagIn && addTagIn.value.trim()) commitAddTagInput(addTagIn);
          const statusIn = dlg.querySelector('[data-inline-status-input]');
          if (statusIn) {
            const { workId } = getWorkbenchMeta();
            const activeItem = document.querySelector('[data-pn-work-select="' + workId + '"]');
            const prevStatus = activeItem?.getAttribute('data-pn-status') ?? '';
            const nextStatus = statusIn.value.trim();
            if (nextStatus !== prevStatus) saveInlineMark({ statusText: nextStatus });
          }
        }
        closeStageDialog(dlg);
        return;
      }
      if (e.target.tagName === 'DIALOG' && (e.target.classList.contains('pn-modal-dialog') || e.target.classList.contains('pn-mob-dialog'))) {
        closeStageDialog(e.target);
        return;
      }
${renderCollectWorkClickHandler(config)}      const openTopicTier = e.target.closest('[data-open-topic-tier]');
      if (openTopicTier) {
        e.preventDefault();
        e.stopPropagation();
        const topicId = openTopicTier.getAttribute('data-open-topic-tier') || '';
        const libPanels = document.querySelectorAll('[data-library-view-panel]');
        document.querySelectorAll('[data-library-view-btn]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-library-view-btn') === 'tiermaker'));
        libPanels.forEach((p) => {
          const isMatch = p.getAttribute('data-library-view-panel') === 'tiermaker';
          p.classList.remove('panel-slide-right', 'panel-slide-left', 'is-kcd-entering');
          p.style.display = isMatch ? '' : 'none';
          if (isMatch) {
            void p.offsetWidth;
            p.classList.add('panel-slide-right', 'is-kcd-entering');
          }
        });
        const scopeSel = document.querySelector('[data-tm-scope-select]');
        if (scopeSel) {
          scopeSel.value = topicId;
          rebuildCustomSelectMenu(scopeSel);
          scopeSel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (typeof syncTierExpandButtons === 'function') syncTierExpandButtons();
        return;
      }
      const groupModeBtn = e.target.closest('[data-pn-group-mode]');
      if (groupModeBtn) {
        const mode = groupModeBtn.getAttribute('data-pn-group-mode') || 'list';
        document.querySelectorAll('[data-pn-group-mode]').forEach((b) => {
          const isActive = b.getAttribute('data-pn-group-mode') === mode;
          b.classList.toggle('is-active', isActive);
          b.setAttribute('aria-selected', String(isActive));
        });
        document.querySelectorAll('[data-pn-groups-panel]').forEach((p) => {
          p.style.display = p.getAttribute('data-pn-groups-panel') === mode ? '' : 'none';
        });
        return;
      }
`;
}
