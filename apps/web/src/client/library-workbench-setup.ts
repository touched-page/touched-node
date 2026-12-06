import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';
import { renderLibraryFilterPillsSetup } from './library-filter-pills.js';
import { buildNsfwCoverPresentation } from '../utils/nsfw.js';

export function renderLibraryWorkbenchSetup(config: ClientScriptConfig): string {
  const stageCollectedLabel = '✓ ' + config.i18nStrings.stageCollectedLabel;
  const stageUncollectedLabel = '+ ' + config.i18nStrings.stageUncollectedLabel;
  const stageVeilHtml = buildNsfwCoverPresentation(true, { modeOverride: 'blur' }).veilHtml;
  const currentHandleJs = cfgJs(config, 'TP_CFG.currentUserHandle || ""', config.currentUserHandle || '');
  const savedJs = cfgJs(config, 'TP_CFG.i18nStrings?.saved || ""', config.i18nStrings.saved);
  const saveFailedJs = cfgJs(config, 'TP_CFG.i18nStrings?.saveFailed || ""', config.i18nStrings.saveFailed);
  const stageCollectedJs = cfgJs(config, '"✓ " + (TP_CFG.i18nStrings?.stageCollectedLabel || "")', stageCollectedLabel);
  const stageUncollectedJs = cfgJs(config, '"+ " + (TP_CFG.i18nStrings?.stageUncollectedLabel || "")', stageUncollectedLabel);
  const revealLblJs = cfgJs(config, "TP_CFG.i18nStrings?.nsfw?.veilRevealAria || 'Reveal NSFW cover'", config.i18nStrings.nsfw?.veilRevealAria ?? 'Reveal NSFW cover');
  const sourceNamesJs = cfgJs(config, 'TP_CFG.i18nStrings?.sourceNames || {}', config.i18nStrings.sourceNames);
  return `    function escapeClientHtml(val) { return String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    const getCustomSelectPopover = (wrap) => (wrap && (wrap._tpPopover || wrap.querySelector('.tp-select-popover'))) || null;
    const restoreCustomSelectPopover = (wrap) => {
      const pop = getCustomSelectPopover(wrap);
      if (!pop) return;
      pop.querySelectorAll('.tp-select-option.is-focused').forEach((el) => el.classList.remove('is-focused'));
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
      const minPopW = wrap.classList.contains('tp-custom-select-compact') ? 136 : 208;
      const maxPopW = Math.max(120, vw - 24);
      const popW = Math.min(Math.max(Math.ceil(rect.width), minPopW), maxPopW);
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
      pop.style.maxWidth = Math.round(maxPopW) + 'px';
      pop.style.maxHeight = Math.round(maxH) + 'px';
      pop.style.zIndex = '420';
      if (openDown) { pop.style.top = Math.round(rect.bottom + 6) + 'px'; pop.style.bottom = 'auto'; }
      else { pop.style.top = 'auto'; pop.style.bottom = Math.round(vh - rect.top + 6) + 'px'; }
      if (pop.scrollHeight > maxH) {
        const ps = getComputedStyle(pop);
        const borderY = (parseFloat(ps.borderTopWidth) || 0) + (parseFloat(ps.borderBottomWidth) || 0);
        let fitH = 0;
        pop.querySelectorAll('.tp-select-option').forEach((opt) => {
          const b = opt.offsetTop + opt.offsetHeight + borderY;
          if (b <= maxH) fitH = b;
        });
        if (fitH >= 110) pop.style.maxHeight = Math.floor(fitH) + 'px';
      }
      const syncScrollMore = () => pop.classList.toggle('has-scroll-more', pop.scrollHeight - pop.scrollTop - pop.clientHeight > 4);
      syncScrollMore();
      if (!pop._tpScrollBound) { pop._tpScrollBound = true; pop.addEventListener('scroll', syncScrollMore, { passive: true }); }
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
      const wrapper = select._tpCustomWrap || select.nextElementSibling;
      if (!wrapper || !wrapper.classList.contains('tp-custom-select')) return;
      select._tpCustomWrap = wrapper;
      wrapper._tpOwnerSelect = select;
      const labelEl = wrapper.querySelector('.tp-select-label');
      const popover = getCustomSelectPopover(wrapper);
      const selectedOpt = select.options[select.selectedIndex] || select.options[0];
      if (labelEl && selectedOpt) labelEl.textContent = selectedOpt.getAttribute('data-trigger-label') || selectedOpt.textContent || '';
      if (!popover) return;
      wrapper._tpPopover = popover;
      popover._tpOwnerWrap = wrapper;
      popover._tpOwnerSelect = select;
      let html = '';
      const renderOpt = (opt) => {
        const isSel = opt.value === select.value;
        const isSub = opt.hasAttribute('data-sub-opt');
        return '<button type="button" class="tp-select-option' + (isSel ? ' is-selected' : '') + (isSub ? ' tp-select-option-sub' : '') + '" role="option" tabindex="-1" aria-selected="' + (isSel ? 'true' : 'false') + '" data-val="' + escapeClientHtml(opt.value) + '"><span>' + escapeClientHtml(opt.textContent || '') + '</span><svg class="tp-select-check" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg></button>';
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
        const existingWrap = select._tpCustomWrap || select.nextElementSibling;
        if (existingWrap?.classList.contains('tp-custom-select')) {
          select._tpCustomWrap = existingWrap;
          existingWrap._tpOwnerSelect = select;
          rebuildCustomSelectMenu(select);
          return;
        }
        select.classList.add('sr-only');
        const wrapper = document.createElement('div');
        wrapper.className = 'tp-custom-select';
        if (select.hasAttribute('data-tm-scope-select')) wrapper.classList.add('tp-custom-select-tm');
        if (select.hasAttribute('data-tp-select') || select.classList.contains('pn-edit-select')) wrapper.classList.add('tp-custom-select-form');
        if (select.classList.contains('pn-alias-locale-select')) wrapper.classList.add('tp-custom-select-compact');
        const selectedOpt = select.options[select.selectedIndex] || select.options[0];
        const trigText = selectedOpt ? (selectedOpt.getAttribute('data-trigger-label') || selectedOpt.textContent) : '';
        wrapper.innerHTML = '<button type="button" class="tp-select-trigger" aria-haspopup="listbox" aria-expanded="false"><span class="tp-select-label">' + escapeClientHtml(trigText) + '</span><svg class="tp-select-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg></button><div class="tp-select-popover" role="listbox" hidden></div>';
        select._tpCustomWrap = wrapper;
        wrapper._tpOwnerSelect = select;
        select.insertAdjacentElement('afterend', wrapper);
        rebuildCustomSelectMenu(select);
      });
    };
    if (typeof tpDeferInitToMount === 'undefined') initCustomSelects();
    if (typeof registerDismissiblePopover === 'function') registerDismissiblePopover({
      id: 'custom-select',
      isOpen: () => Boolean(document.querySelector('.tp-custom-select.is-open')),
      contains: (target) => Boolean(target && target.closest && (target.closest('.tp-custom-select') || target.closest('.tp-select-popover'))),
      close: (restoreFocus) => {
        const openWrap = restoreFocus ? document.querySelector('.tp-custom-select.is-open') : null;
        if (openWrap && typeof closeCustomSelect === 'function') closeCustomSelect(openWrap, true);
        else closeAllCustomSelects();
      },
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('.tp-select-popover')) return;
        closeAllCustomSelects();
      }, { passive: true, capture: true });
    }
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (!img || img.tagName !== 'IMG' || img.getAttribute('data-tp-fallback') === '1' || img.closest('.tp-inline-sticker, .tp-sticker-img-btn')) return;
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
      const handle = wb?.getAttribute('data-study-handle') || ${currentHandleJs};
      const workId = stage?.getAttribute('data-current-work-id') || document.querySelector('.pn-list-item.is-active')?.getAttribute('data-pn-work-select') || '';
      return { wb, stage, isOwner, handle, workId };
    };
    let pnFeedbackTimer;
    const flashPnFeedback = (text) => {
      const msg = text || ${savedJs};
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
      const { handle } = getWorkbenchMeta();
      const filterRoot = document.getElementById('pn-filter-popover') || document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
      const activeFilterTags = new Set(
        Array.from((filterRoot ? filterRoot.querySelectorAll('[data-pn-filter-tag][aria-pressed="true"]') : []))
          .map((el) => el.getAttribute('data-pn-filter-tag') || '')
          .filter(Boolean),
      );
      const tagHref = (t) => '/@' + encodeURIComponent(handle || '') + '?tab=library&tag=' + encodeURIComponent(t);
      const wrap = document.getElementById('pn-stage-tags');
      if (wrap) {
        wrap.innerHTML = (tags || []).map((t) => '<span class="pn-tag-chip"><a href="' + tagHref(t) + '" class="badge-mono badge-topic pn-stage-tag-link' + (activeFilterTags.has(t) ? ' is-active' : '') + '" data-stage-filter-tag="' + escapeClientHtml(t) + '">#' + escapeClientHtml(t) + '</a></span>').join('');
      }
      const dlgWrap = document.getElementById('pn-dialog-tags');
      if (dlgWrap && isOwner) {
        dlgWrap.innerHTML = (tags || []).map((t) => '<span class="pn-tag-chip"><a href="' + tagHref(t) + '" class="badge-mono badge-topic pn-stage-tag-link' + (activeFilterTags.has(t) ? ' is-active' : '') + '" data-stage-filter-tag="' + escapeClientHtml(t) + '">#' + escapeClientHtml(t) + '</a><button type="button" class="pn-tag-remove" data-remove-tag="' + escapeClientHtml(t) + '" aria-label="Remove ' + escapeClientHtml(t) + '">×</button></span>').join('');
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
        if (res.ok && typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
        flashPnFeedback(res.ok ? ${savedJs} : ${saveFailedJs});
      } catch (error) {
        console.warn('[touched.page] Inline mark save failed:', error);
        flashPnFeedback(${saveFailedJs});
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
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('tp:space-idle'));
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
        stageCollectBtn.textContent = inMyLib ? ${stageCollectedJs} : ${stageUncollectedJs};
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
          const revealLbl = ${revealLblJs};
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
      if (boxartWrap && typeof syncCoverLightboxEl === 'function') {
        syncCoverLightboxEl(boxartWrap, { src: cover, alt: fullTitle, isNsfw, blurred: shouldBlur });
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
        if (typeof window.__tpCloseSourceEditionsPopover === 'function') window.__tpCloseSourceEditionsPopover();
        const srcNames = ${sourceNamesJs};
        sourcesEl.hidden = sources.length === 0;
        sourcesEl.innerHTML = typeof renderGroupedSourcePillsClient === 'function'
          ? renderGroupedSourcePillsClient(sources, '', srcNames)
          : '';
      }
      if (typeof window.__tpSyncAppGameLaunchUi === 'function') window.__tpSyncAppGameLaunchUi();
      if (typeof window.__tpSyncStageAudioPreview === 'function') window.__tpSyncStageAudioPreview(metaEl);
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
          history.replaceState(history.state, '', nextUrl.href);
          if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
        } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      }
    };
`;
}
