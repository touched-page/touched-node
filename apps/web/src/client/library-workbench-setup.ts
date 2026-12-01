import type { ClientScriptConfig } from './index.js';
import { renderLibraryFilterPillsSetup } from './library-filter-pills.js';
import { buildNsfwCoverPresentation } from '../utils/nsfw.js';

export function renderLibraryWorkbenchSetup(config: ClientScriptConfig): string {
  const stageCollectedLabel = '✓ ' + config.i18nStrings.stageCollectedLabel;
  const stageUncollectedLabel = '+ ' + config.i18nStrings.stageUncollectedLabel;
  const stageVeilHtml = buildNsfwCoverPresentation(true, { modeOverride: 'blur' }).veilHtml;
  return `    function escapeClientHtml(val) { return String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    const getCustomSelectPopover = (wrap) => (wrap && (wrap._tpPopover || wrap.querySelector('.tp-select-popover'))) || null;
    const restoreCustomSelectPopover = (wrap) => {
      const pop = getCustomSelectPopover(wrap);
      if (!pop) return;
      pop.hidden = true;
      pop.classList.remove('is-portaled');
      pop.style.cssText = '';
      if (wrap && pop.parentElement !== wrap) wrap.appendChild(pop);
    };
    const positionCustomSelectPopover = (wrap, pop) => {
      if (!wrap || !pop) return;
      const trig = wrap.querySelector('.tp-select-trigger');
      if (!trig || wrap.closest('dialog') || wrap.closest('.header-dropdown-menu') || !document.body) return;
      wrap._tpPopover = pop;
      pop._tpOwnerWrap = wrap;
      pop._tpOwnerSelect = wrap.previousElementSibling;
      if (pop.parentElement !== document.body) document.body.appendChild(pop);
      pop.classList.add('is-portaled');
      const rect = trig.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 700;
      const bottomReserve = vw <= 768 ? 78 : 16;
      const popW = Math.min(Math.max(Math.ceil(rect.width), 208), Math.min(280, vw - 24));
      const left = Math.max(12, Math.min(rect.left, vw - popW - 12));
      const spaceBelow = Math.max(0, vh - rect.bottom - bottomReserve - 8);
      const spaceAbove = Math.max(0, rect.top - 16);
      const openDown = spaceBelow >= 180 || spaceBelow >= spaceAbove;
      const maxH = Math.max(140, Math.min(vw <= 768 ? Math.round(vh * 0.78) : 440, openDown ? spaceBelow : spaceAbove));
      pop.style.position = 'fixed';
      pop.style.left = Math.round(left) + 'px';
      pop.style.right = 'auto';
      pop.style.width = Math.round(popW) + 'px';
      pop.style.minWidth = Math.round(popW) + 'px';
      pop.style.maxWidth = Math.round(vw - 24) + 'px';
      pop.style.maxHeight = Math.round(maxH) + 'px';
      pop.style.zIndex = '420';
      if (openDown) {
        pop.style.top = Math.round(rect.bottom + 6) + 'px';
        pop.style.bottom = 'auto';
      } else {
        pop.style.top = 'auto';
        pop.style.bottom = Math.round(vh - rect.top + 6) + 'px';
      }
    };
    const closeAllCustomSelects = (exceptWrap) => {
      document.querySelectorAll('.tp-custom-select.is-open').forEach((wrap) => {
        if (wrap === exceptWrap) return;
        wrap.classList.remove('is-open');
        const trig = wrap.querySelector('.tp-select-trigger');
        if (trig) trig.setAttribute('aria-expanded', 'false');
        restoreCustomSelectPopover(wrap);
      });
    };
    function rebuildCustomSelectMenu(select) {
      if (!select) return;
      const wrapper = select.nextElementSibling;
      if (!wrapper || !wrapper.classList.contains('tp-custom-select')) return;
      const labelEl = wrapper.querySelector('.tp-select-label');
      const popover = getCustomSelectPopover(wrapper);
      const selectedOpt = select.options[select.selectedIndex] || select.options[0];
      if (labelEl && selectedOpt) labelEl.textContent = selectedOpt.getAttribute('data-trigger-label') || selectedOpt.textContent || '';
      if (!popover) return;
      let html = '';
      const renderOpt = (opt) => {
        const isSel = opt.value === select.value;
        const isSub = opt.hasAttribute('data-sub-opt');
        return '<button type="button" class="tp-select-option' + (isSel ? ' is-selected' : '') + (isSub ? ' tp-select-option-sub' : '') + '" role="option" aria-selected="' + (isSel ? 'true' : 'false') + '" data-val="' + escapeClientHtml(opt.value) + '"><span>' + escapeClientHtml(opt.textContent || '') + '</span><svg class="tp-select-check" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg></button>';
      };
      Array.from(select.children).forEach((child) => {
        if (child.tagName === 'OPTGROUP') {
          html += '<div class="tp-select-group-label">' + escapeClientHtml(child.getAttribute('label') || '') + '</div>';
          Array.from(child.children).forEach((opt) => {
            if (opt.tagName === 'OPTION') html += renderOpt(opt);
          });
        } else if (child.tagName === 'OPTION') {
          html += renderOpt(child);
        }
      });
      popover.innerHTML = html;
    };
    const initCustomSelects = () => {
      if (typeof window !== 'undefined' && typeof window.happyDOM !== 'undefined') return;
      document.querySelectorAll('[data-theme-select]').forEach((sel) => {
        let mode = document.documentElement.getAttribute('data-theme-mode') || '';
        if (!mode) {
          try { mode = (typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem('tp-theme') : '') || ''; } catch (error) { console.warn('[touched.page] Client fallback:', error); }
        }
        if (!['system', 'dark', 'light'].includes(mode)) {
          mode = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
        }
        sel.value = mode;
      });
      document.querySelectorAll('[data-tm-scope-select], [data-theme-select], [data-tp-select], .pn-edit-select').forEach((select) => {
        if (select.nextElementSibling?.classList.contains('tp-custom-select')) {
          rebuildCustomSelectMenu(select);
          return;
        }
        select.classList.add('sr-only');
        const wrapper = document.createElement('div');
        wrapper.className = 'tp-custom-select';
        if (select.hasAttribute('data-tm-scope-select')) wrapper.classList.add('tp-custom-select-tm');
        if (select.hasAttribute('data-tp-select') || select.classList.contains('pn-edit-select')) wrapper.classList.add('tp-custom-select-form');
        const selectedOpt = select.options[select.selectedIndex] || select.options[0];
        const trigText = selectedOpt ? (selectedOpt.getAttribute('data-trigger-label') || selectedOpt.textContent) : '';
        wrapper.innerHTML = '<button type="button" class="tp-select-trigger" aria-haspopup="listbox" aria-expanded="false"><span class="tp-select-label">' + escapeClientHtml(trigText) + '</span><svg class="tp-select-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg></button><div class="tp-select-popover" role="listbox" hidden></div>';
        select.insertAdjacentElement('afterend', wrapper);
        rebuildCustomSelectMenu(select);
      });
    };
    initCustomSelects();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => closeAllCustomSelects(), { passive: true });
      window.addEventListener('scroll', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('.tp-select-popover')) return;
        closeAllCustomSelects();
      }, { passive: true, capture: true });
    }
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (!img || img.tagName !== 'IMG' || img.getAttribute('data-tp-fallback') === '1') return;
      const src = img.getAttribute('src') || '';
      const noProxy = img.getAttribute('data-no-proxy') === '1' || img.getAttribute('data-nsfw-img') === '1';
      if (!noProxy && !img.getAttribute('data-tp-proxied') && new RegExp('^https?://', 'i').test(src) && !src.includes('/api/proxy/image')) {
        img.setAttribute('data-tp-proxied', '1');
        img.src = '/api/proxy/image?url=' + encodeURIComponent(src);
        return;
      }
      img.setAttribute('data-tp-fallback', '1');
      const rawTitle = (img.getAttribute('alt') || 'TOUCHED.PAGE').replace(/\s*[\(（][^\)）]*[\)）]/g, '').replace(/\s*(?:封面|Cover)$/i, '').trim() || 'TOUCHED';
      const safeTitle = escapeClientHtml(rawTitle.slice(0, 18));
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="600" height="900" fill="url(#g)"/><rect x="36" y="36" width="528" height="828" rx="18" fill="none" stroke="#38bdf8" stroke-opacity="0.28" stroke-width="2"/><text x="300" y="430" text-anchor="middle" fill="#f8fafc" font-family="sans-serif" font-size="44" font-weight="700">' + safeTitle + '</text><text x="300" y="810" text-anchor="middle" fill="#94a3b8" font-family="monospace" font-size="20" letter-spacing="4">TOUCHED.PAGE</text></svg>';
      img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }, true);
${renderLibraryFilterPillsSetup()}    const getWorkbenchMeta = () => {
      const wb = document.querySelector('.pn-workbench');
      const stage = document.querySelector('.pn-stage');
      const isOwner = wb?.getAttribute('data-is-owner') === 'true';
      const handle = wb?.getAttribute('data-study-handle') || ${JSON.stringify(config.currentUserHandle || '')};
      const workId = stage?.getAttribute('data-current-work-id') || document.querySelector('.pn-list-item.is-active')?.getAttribute('data-pn-work-select') || '';
      return { wb, stage, isOwner, handle, workId };
    };
    let pnFeedbackTimer;
    const flashPnFeedback = (text) => {
      const msg = text || ${JSON.stringify(config.i18nStrings.saved)};
      document.querySelectorAll('[data-pn-inline-feedback], [data-pn-save-status]').forEach((el) => {
        el.textContent = msg;
        el.hidden = false;
      });
      clearTimeout(pnFeedbackTimer);
      pnFeedbackTimer = setTimeout(() => {
        document.querySelectorAll('[data-pn-inline-feedback], [data-pn-save-status]').forEach((el) => { el.hidden = true; });
      }, 2200);
    };
    const renderStageTagsDom = (tags, isOwner) => {
      const wrap = document.getElementById('pn-stage-tags');
      const topicTitles = new Set(
        Array.from(document.querySelectorAll('#pn-stage-topics .pn-topic-inline-title')).map((el) => (el.textContent || '').replace(/^[「\s]+|[」\s]+$/g, ''))
      );
      if (wrap) {
        wrap.innerHTML = (tags || []).map((t) => topicTitles.has(t) ? '<span class="sr-only">#' + escapeClientHtml(t) + '</span>' : '<span class="pn-tag-chip"><a href="/pov/' + encodeURIComponent(t) + '" class="badge-mono badge-topic">#' + escapeClientHtml(t) + '</a></span>').join('');
      }
      const dlgWrap = document.getElementById('pn-dialog-tags');
      if (dlgWrap && isOwner) {
        dlgWrap.innerHTML = (tags || []).map((t) => '<span class="pn-tag-chip"><a href="/pov/' + encodeURIComponent(t) + '" class="badge-mono badge-topic">#' + escapeClientHtml(t) + '</a><button type="button" class="pn-tag-remove" data-remove-tag="' + escapeClientHtml(t) + '" aria-label="Remove ' + escapeClientHtml(t) + '">×</button></span>').join('');
      }
    };
    const moveSidebarItemToTier = (workId, targetTier, targetLabel) => {
      const listItem = document.querySelector('[data-pn-groups-panel="list"] [data-pn-work-select="' + workId + '"]');
      document.querySelectorAll('[data-pn-work-select="' + workId + '"]').forEach((item) => {
        if (item.hasAttribute('data-pn-title') || item.closest('[data-pn-groups-panel="list"]')) {
          item.setAttribute('data-pn-tier', targetTier);
          if (targetLabel) item.setAttribute('data-pn-tier-label', targetLabel);
        }
      });
      const targetGroup = document.querySelector('[data-pn-tier-group="' + targetTier + '"] .pn-group-items');
      if (listItem && targetGroup && listItem.parentElement !== targetGroup) {
        targetGroup.appendChild(listItem);
        const details = targetGroup.closest('details.pn-tree-group');
        if (details && targetTier !== 'archive') details.open = true;
      }
      applyLibraryFilters();
    };
    const saveInlineMark = async (overrides) => {
      const { workId, isOwner } = getWorkbenchMeta();
      if (!workId || !isOwner) return;
      const form = document.getElementById('pn-stage-mark-form');
      const activeItem = document.querySelector('[data-pn-groups-panel="list"] [data-pn-work-select="' + workId + '"]') || document.querySelector('[data-pn-work-select="' + workId + '"]');
      let currentTags = [];
      try { currentTags = JSON.parse(activeItem?.getAttribute('data-pn-tags') || '[]'); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      const ratingVal = overrides.rating ?? form?.querySelector('[name="rating"]')?.value ?? activeItem?.getAttribute('data-pn-tier') ?? 'ready';
      const statusVal = overrides.statusText !== undefined ? overrides.statusText : (document.querySelector('[data-inline-status-input]')?.value ?? form?.querySelector('[name="statusText"]')?.value ?? activeItem?.getAttribute('data-pn-status') ?? '');
      const tagsVal = overrides.tags !== undefined ? overrides.tags : currentTags;
      const noteVal = overrides.note !== undefined ? overrides.note : (form?.querySelector('[name="note"]')?.value ?? activeItem?.getAttribute('data-pn-note') ?? '');
      const visibilityVal = overrides.visibility ?? form?.querySelector('[name="visibility"]')?.value ?? 'public';
      const allowCommentsVal = overrides.allowComments !== undefined ? overrides.allowComments : (form?.querySelector('[name="allowComments"]') ? form.querySelector('[name="allowComments"]').checked : true);
      const payload = {
        rating: ratingVal,
        systemList: ratingVal,
        statusText: statusVal,
        tags: tagsVal,
        note: noteVal,
        visibility: visibilityVal,
        allowComments: allowCommentsVal,
        ...(overrides.topicTitle ? { topicTitle: overrides.topicTitle, topicNote: overrides.topicNote || '', topicScore: overrides.topicScore || undefined } : {}),
      };
      document.querySelectorAll('[data-pn-work-select="' + workId + '"]').forEach((item) => {
        if (item.hasAttribute('data-pn-title') || item.closest('[data-pn-groups-panel="list"]')) {
          item.setAttribute('data-pn-status', statusVal);
          item.setAttribute('data-pn-tags', JSON.stringify(tagsVal));
          item.setAttribute('data-pn-note', noteVal);
        }
      });
      if (form) {
        const stIn = form.querySelector('[name="statusText"]'); if (stIn) stIn.value = statusVal;
        const tgIn = form.querySelector('[name="tags"]'); if (tgIn) tgIn.value = tagsVal.join(', ');
        const rtIn = form.querySelector('[name="rating"]'); if (rtIn) rtIn.value = ratingVal;
        const ntIn = form.querySelector('[name="note"]'); if (ntIn) ntIn.value = noteVal;
      }
      const statusEl = document.getElementById('pn-stage-status');
      if (statusEl) {
        statusEl.textContent = statusVal;
        statusEl.hidden = !statusVal;
      }
      const statusMirror = document.querySelector('[data-inline-status-mirror]');
      if (statusMirror) statusMirror.textContent = statusVal;
      const statusInput = document.querySelector('[data-inline-status-input]');
      if (statusInput && statusInput.value !== statusVal) statusInput.value = statusVal;
      try {
        const res = await fetch('/works/' + encodeURIComponent(workId) + '/mark', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify(payload),
        });
        flashPnFeedback(res.ok ? ${JSON.stringify(config.i18nStrings.saved)} : ${JSON.stringify(config.i18nStrings.saveFailed)});
      } catch (error) {
        console.warn('[touched.page] Inline mark save failed:', error);
        flashPnFeedback(${JSON.stringify(config.i18nStrings.saveFailed)});
      }
    };
    const openStageDialog = (dialog) => {
      if (!dialog) return;
      if (typeof dialog.showModal === 'function') {
        try { dialog.showModal(); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      }
      dialog.setAttribute('open', '');
    };
    const closeStageDialog = (dialog) => {
      if (!dialog) return;
      if (typeof dialog.close === 'function') {
        try { dialog.close(); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      }
      dialog.removeAttribute('open');
    };
    const selectWorkOnStage = (pnItem, skipHistory) => {
      if (!pnItem) return;
      const workId = pnItem.getAttribute('data-pn-work-select') || '';
      if (!workId) return;
      const metaEl = pnItem.hasAttribute('data-pn-title') ? pnItem : (document.querySelector('[data-pn-groups-panel="list"] [data-pn-work-select="' + workId + '"]') || pnItem);
      const { stage, isOwner, handle } = getWorkbenchMeta();
      if (stage) {
        stage.setAttribute('data-current-work-id', workId);
        if (!skipHistory) {
          stage.classList.remove('is-stage-switching');
          void stage.offsetWidth;
          stage.classList.add('is-stage-switching');
        }
      }
      document.querySelectorAll('[data-pn-work-select]').forEach((item) => {
        item.classList.toggle('is-active', item.getAttribute('data-pn-work-select') === workId);
      });
      const rawTitle = metaEl.getAttribute('data-pn-title') || '';
      const fullTitle = metaEl.getAttribute('data-pn-full-title') || rawTitle;
      const cover = metaEl.getAttribute('data-pn-cover') || '';
      const backdrop = metaEl.getAttribute('data-pn-backdrop') || cover;
      const hasBackdropAttr = metaEl.getAttribute('data-pn-has-backdrop');
      const hasBackdrop = hasBackdropAttr !== null ? hasBackdropAttr === 'true' : Boolean(backdrop && backdrop !== cover);
      const tier = metaEl.getAttribute('data-pn-tier') || 'ready';
      const tierLabel = metaEl.getAttribute('data-pn-tier-label') || '';
      const status = metaEl.getAttribute('data-pn-status') || '';
      const creator = metaEl.getAttribute('data-pn-creator') || '';
      const cat = metaEl.getAttribute('data-pn-cat') || '';
      const note = metaEl.getAttribute('data-pn-note') || '';
      const updated = metaEl.getAttribute('data-pn-updated') || '';
      const inMyLib = metaEl.getAttribute('data-pn-in-my-lib') === 'true';
      const isNsfw = metaEl.getAttribute('data-pn-nsfw') === 'true';
      const shouldBlur = isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient();
      let tags = [];
      let sources = [];
      try { tags = JSON.parse(metaEl.getAttribute('data-pn-tags') || '[]'); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      try { sources = JSON.parse(metaEl.getAttribute('data-pn-sources') || '[]'); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      const heroEl = document.getElementById('pn-stage-hero');
      if (heroEl) {
        const bgUrl = "url('" + backdrop.replace(/'/g, "\\\\'") + "')";
        heroEl.setAttribute('data-backdrop-mode', hasBackdrop ? 'backdrop' : 'ambient');
        const heroBgEl = heroEl.querySelector('.pn-hero-bg');
        if (heroBgEl) {
          heroBgEl.classList.toggle('is-nsfw-backdrop-blurred', shouldBlur);
          heroBgEl.style.backgroundImage = bgUrl;
        } else heroEl.style.backgroundImage = bgUrl;
      }
      const titleEl = document.getElementById('pn-stage-title');
      if (titleEl) {
        titleEl.innerHTML = escapeClientHtml(rawTitle) + '<span class="sr-only"> ' + escapeClientHtml(fullTitle) + '</span>';
      }
      const linkEl = document.getElementById('pn-stage-worklink');
      if (linkEl) linkEl.setAttribute('href', '/works/' + encodeURIComponent(workId));
      const editLinkEl = document.getElementById('pn-stage-editlink');
      if (editLinkEl) editLinkEl.setAttribute('href', '/@' + encodeURIComponent(handle) + '/works/' + encodeURIComponent(workId) + '/edit');
      const writePostLinkEl = document.getElementById('pn-stage-write-post-link');
      if (writePostLinkEl) writePostLinkEl.setAttribute('href', '/@' + encodeURIComponent(handle) + '/blog/new?workId=' + encodeURIComponent(workId));
      const stageCollectBtn = document.getElementById('pn-stage-collect-btn');
      if (stageCollectBtn) {
        stageCollectBtn.setAttribute('data-pn-collect-work', workId);
        stageCollectBtn.setAttribute('data-collect-title', rawTitle);
        stageCollectBtn.setAttribute('data-collected', inMyLib ? 'true' : 'false');
        stageCollectBtn.textContent = inMyLib ? ${JSON.stringify(stageCollectedLabel)} : ${JSON.stringify(stageUncollectedLabel)};
      }
      const boxartWrap = document.getElementById('pn-stage-boxart-wrap');
      if (boxartWrap) {
        boxartWrap.classList.toggle('tp-nsfw-cover', shouldBlur);
        boxartWrap.classList.toggle('is-nsfw-blurred', shouldBlur);
        boxartWrap.classList.remove('is-nsfw-revealed');
        if (isNsfw) boxartWrap.setAttribute('data-nsfw-cover', shouldBlur ? '1' : '0');
        else boxartWrap.removeAttribute('data-nsfw-cover');
        boxartWrap.querySelectorAll('[data-nsfw-veil], [data-nsfw-reblur-chip]').forEach((el) => el.remove());
        if (shouldBlur) {
          const revealLbl = ${JSON.stringify(config.i18nStrings.nsfw?.veilRevealAria ?? 'Reveal NSFW cover')};
          boxartWrap.setAttribute('role', 'button');
          boxartWrap.setAttribute('tabindex', '0');
          boxartWrap.setAttribute('aria-pressed', 'false');
          boxartWrap.setAttribute('aria-label', revealLbl);
          boxartWrap.setAttribute('data-nsfw-revealed', 'false');
          boxartWrap.setAttribute('title', revealLbl);
          boxartWrap.insertAdjacentHTML('beforeend', ${JSON.stringify(stageVeilHtml)});
        } else {
          boxartWrap.removeAttribute('role');
          boxartWrap.removeAttribute('tabindex');
          boxartWrap.removeAttribute('aria-pressed');
          boxartWrap.removeAttribute('aria-label');
          boxartWrap.removeAttribute('data-nsfw-revealed');
          boxartWrap.removeAttribute('title');
        }
      }
      const boxartEl = document.getElementById('pn-stage-boxart');
      if (boxartEl) {
        boxartEl.removeAttribute('data-tp-proxied');
        boxartEl.removeAttribute('data-tp-fallback');
        for (const attr of ['data-no-proxy', 'data-nsfw-img']) {
          if (isNsfw) boxartEl.setAttribute(attr, '1');
          else boxartEl.removeAttribute(attr);
        }
        boxartEl.setAttribute('src', cover); boxartEl.setAttribute('alt', fullTitle);
      }
      const tierEl = document.getElementById('pn-stage-tier');
      if (tierEl) { tierEl.textContent = tierLabel; tierEl.setAttribute('data-tier', tier); }
      const inlineTierSel = document.querySelector('[data-inline-tier-select]');
      if (inlineTierSel) { inlineTierSel.value = tier; inlineTierSel.setAttribute('data-tier', tier); }
      const statusEl = document.getElementById('pn-stage-status');
      if (statusEl) {
        statusEl.textContent = status;
        statusEl.hidden = !status;
      }
      const stInput = document.querySelector('[data-inline-status-input]');
      if (stInput) stInput.value = status;
      const stMirror = document.querySelector('[data-inline-status-mirror]');
      if (stMirror) stMirror.textContent = status;
      const cleanCat = (cat || '').trim();
      const cleanCreator = (creator || '').trim();
      const cleanUpdated = (updated || '').trim();
      const catEl = document.getElementById('pn-stage-cat');
      if (catEl) { catEl.textContent = cleanCat; catEl.hidden = !cleanCat; }
      const dotCreatorEl = document.getElementById('pn-stage-dot-creator');
      if (dotCreatorEl) { const show = Boolean(cleanCat && cleanCreator); dotCreatorEl.textContent = show ? '·' : ''; dotCreatorEl.hidden = !show; }
      const creatorEl = document.getElementById('pn-stage-creator');
      if (creatorEl) { creatorEl.textContent = cleanCreator; creatorEl.hidden = !cleanCreator; }
      const dotUpdatedEl = document.getElementById('pn-stage-dot-updated');
      if (dotUpdatedEl) { const show = Boolean((cleanCat || cleanCreator) && cleanUpdated); dotUpdatedEl.textContent = show ? '·' : ''; dotUpdatedEl.hidden = !show; }
      const updEl = document.getElementById('pn-stage-updated');
      if (updEl) { updEl.textContent = cleanUpdated; updEl.hidden = !cleanUpdated; }
      renderStageTagsDom(tags, isOwner);
      const sourcesEl = document.getElementById('pn-stage-sources');
      if (sourcesEl) {
        const srcNames = ${JSON.stringify(config.i18nStrings.sourceNames)};
        const srcIcons = {
          steam: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#132E53"/><path fill="#ffffff" d="M15.907 4.386c-2.496 0-4.524 2.029-4.524 4.524v.059l-2.861 4.142c-.063-.002-.125-.006-.188-.006-.709 0-1.367.219-1.912.59L.022 11.037C-.007 11.355 0 14.12 0 14.12l5.048 2.084c.315 1.554 1.696 2.727 3.331 2.727 1.875 0 3.39-1.521 3.39-3.396 0-.054-.004-.107-.004-.159l4.076-2.911h.105c2.494 0 4.524-2.028 4.524-4.525s-2.03-4.527-4.524-4.527zm-8.367 13.824l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012zm8.4-6.288c-1.665 0-3.015-1.35-3.015-3.015 0-1.662 1.35-3.015 3.015-3.015 1.662 0 3.015 1.353 3.015 3.015 0 1.665-1.352 3.015-3.015 3.015zm0-5.28c-1.252 0-2.265 1.014-2.265 2.266 0 1.251 1.012 2.265 2.265 2.265 1.249 0 2.266-1.014 2.266-2.265 0-1.252-1.017-2.266-2.266-2.266z"/></svg>',
          douban: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#00B51D"/><g fill="#FFFFFF" transform="translate(5.8, 5.8) scale(0.85)"><path d="M15.64 15.72l-.912 3.168H9.216l-.984-3.168h7.408zM21.6 3.6v2.4H2.4V3.6h19.2zm-2.184 4.104v7.992H18l-.888 3.192h4.488V21.6H2.4v-2.712h4.608l-.984-3.192H4.584V7.704h14.832zm-2.808 2.4H7.392v3.192h9.216v-3.192z"/></g></svg>',
          bangumi: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#F09199"/><path d="M11.5 6.8L14.6 10h2.8l3.1-3.2" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="10" width="18" height="14" rx="4.2" fill="#FFFFFF"/><rect x="9.5" y="12.4" width="13" height="9.2" rx="2.4" fill="#F09199"/><rect x="12.2" y="14.6" width="1.8" height="3.6" rx="0.9" fill="#FFFFFF"/><rect x="18" y="14.6" width="1.8" height="3.6" rx="0.9" fill="#FFFFFF"/></svg>',
          vndb: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#142841"/><path d="M7.2 11.2L11 21l3.8-9.8M17.2 21V11.2L23.8 21V11.2" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
          erogamescape: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#D97706"/><path d="M14 11H8.8v10H14M8.8 16h4.4M22.8 12.6c-.5-1-1.5-1.6-2.8-1.6h-1.4c-1.4 0-2.5 1-2.5 2.4 0 1.3 1 2.3 2.4 2.5l1.6.2c1.4.2 2.4 1.1 2.4 2.5 0 1.4-1.1 2.4-2.6 2.4h-1.6c-1.3 0-2.3-.6-2.8-1.6" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        };
        const defIcon = '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#334155"/><circle cx="16" cy="16" r="9" fill="none" stroke="#FFFFFF" stroke-width="1.8"/><path d="M7.6 13h16.8M7.6 19h16.8M16 7a14 14 0 0 1 0 18M16 7a14 14 0 0 0 0 18" fill="none" stroke="#FFFFFF" stroke-width="1.6"/></svg>';
        sourcesEl.hidden = sources.length === 0;
        sourcesEl.innerHTML = sources.map((sr) => {
          const ns = String(sr.ns || String(sr.label || '').split(':')[0] || '').toLowerCase();
          const extId = String(sr.label || '').split(':').slice(1).join(':') || '';
          const pName = srcNames[ns] || sr.label || ns;
          const pIcon = srcIcons[ns] || defIcon;
          const tooltip = extId ? (pName + ' · ' + extId) : String(sr.label || pName);
          return '<a href="' + escapeClientHtml(sr.url) + '" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only" data-source-ns="' + escapeClientHtml(ns) + '" data-source-namespace="' + escapeClientHtml(ns) + '" title="' + escapeClientHtml(tooltip) + '" aria-label="' + escapeClientHtml(tooltip) + '">' + pIcon + '<span class="sr-only">' + escapeClientHtml(sr.label) + '</span></a>';
        }).join('');
      }
      if (typeof syncStageReviewNote === 'function') syncStageReviewNote(note); else { const noteEl = document.getElementById('pn-stage-note'); if (noteEl) noteEl.textContent = note; }
      const markForm = document.getElementById('pn-stage-mark-form');
      if (markForm) {
        markForm.setAttribute('action', '/works/' + encodeURIComponent(workId) + '/mark');
        const rtIn = markForm.querySelector('[name="rating"]'); if (rtIn) rtIn.value = tier;
        const stIn = markForm.querySelector('[name="statusText"]'); if (stIn) stIn.value = status;
        const tgIn = markForm.querySelector('[name="tags"]'); if (tgIn) tgIn.value = tags.join(', ');
        const ntIn = markForm.querySelector('[name="note"]'); if (ntIn) ntIn.value = note;
        const tpIn = markForm.querySelector('[name="topicTitle"]'); if (tpIn) tpIn.value = '';
        const tpnIn = markForm.querySelector('[name="topicNote"]'); if (tpnIn) tpnIn.value = '';
        const tpsIn = markForm.querySelector('[name="topicScore"]'); if (tpsIn) tpsIn.value = '';
      }
      const tpl = document.getElementById('pn-detail-' + workId);
      const artDest = document.getElementById('pn-stage-articles');
      const topDest = document.getElementById('pn-stage-topics');
      if (tpl && tpl.content) {
        const artSrc = tpl.content.querySelector('[data-pn-detail-articles]');
        const topSrc = tpl.content.querySelector('[data-pn-detail-topics]');
        if (artSrc && artDest) artDest.innerHTML = artSrc.innerHTML;
        if (topSrc && topDest) topDest.innerHTML = topSrc.innerHTML;
      } else {
        if (artDest) artDest.innerHTML = stage?.getAttribute('data-empty-articles') || '';
        if (topDest) topDest.innerHTML = stage?.getAttribute('data-empty-topics') || '';
      }
      renderStageTagsDom(tags, isOwner);
      if (!skipHistory) {
        try {
          const nextUrl = new URL(location.href);
          nextUrl.searchParams.set('tab', 'library');
          nextUrl.searchParams.set('work', workId);
          history.replaceState(null, '', nextUrl.href);
        } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      }
    };
`;
}
