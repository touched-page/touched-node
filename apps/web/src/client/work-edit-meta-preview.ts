export function renderWorkEditMetaPreviewScript(): string {
  return `    (() => {
      const readMetaConfig = (panel) => {
        const host = panel ? panel.querySelector('[data-edit-meta-config]') : null;
        if (!host) return null;
        if (host._tpMetaCfg) return host._tpMetaCfg;
        try {
          const parsed = JSON.parse(host.getAttribute('data-edit-meta-config') || '{}');
          host._tpMetaCfg = parsed;
          return parsed;
        } catch (error) {
          console.warn('[touched.page] Invalid work edit metadata config:', error);
          return null;
        }
      };

      const escMeta = (val) =>
        String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

      const syncMetaPreview = (panel) => {
        if (!panel) return;
        const cfg = readMetaConfig(panel);
        const form = panel.closest ? panel.closest('[data-work-edit-form]') : null;
        const previewEl = (form || document).querySelector('[data-edit-meta-preview]');
        if (!cfg || !previewEl) return;

        const catSel = panel.querySelector('[data-edit-custom-category]');
        const subSel = panel.querySelector('[data-edit-custom-subtype-select]');
        const subCustomIn = panel.querySelector('[data-edit-custom-subtype-input]');
        const creatorIn = panel.querySelector('[data-edit-custom-creator-input]');
        const yearIn = panel.querySelector('[data-edit-custom-year-input]');

        const selectedCat = (catSel?.value || '').trim();
        const isCreate = cfg.mode === 'create';
        const effCat = selectedCat || cfg.baseCategory || (isCreate ? '' : 'other');
        const rawSubSel = (subSel?.value || '').trim();
        const rawSubCustom = (subCustomIn?.value || '').trim();
        const effSubtype =
          rawSubSel === '__custom__'
            ? rawSubCustom
            : rawSubSel || (effCat && effCat === cfg.baseCategory ? cfg.baseSubtype || '' : '');

        const catLabel = effCat ? ((cfg.catLabels && cfg.catLabels[effCat]) || (cfg.catLabels && cfg.catLabels.other) || effCat) : '';
        const subLabel = effSubtype ? ((cfg.subtypeLabels && cfg.subtypeLabels[effSubtype.toLowerCase()]) || effSubtype) : '';
        const catText = catLabel
          ? (subLabel && subLabel !== catLabel ? catLabel + ' · ' + subLabel : catLabel)
          : subLabel;

        const baseCatLabel = cfg.baseCategory
          ? ((cfg.catLabels && cfg.catLabels[cfg.baseCategory]) || (cfg.catLabels && cfg.catLabels.other) || '')
          : '';
        const baseSubLabel = cfg.baseSubtype
          ? ((cfg.subtypeLabels && cfg.subtypeLabels[String(cfg.baseSubtype).toLowerCase()]) || cfg.baseSubtype)
          : '';
        const defaultCatText = baseSubLabel && baseSubLabel !== baseCatLabel ? baseCatLabel + ' · ' + baseSubLabel : baseCatLabel;

        const effCreator = (creatorIn?.value || '').trim() || cfg.baseCreator || '';
        const rawYear = (yearIn?.value || '').trim();
        const validCustomYear = /^\\d{4}$/.test(rawYear) && Number(rawYear) >= 1000 && Number(rawYear) <= 2100 ? rawYear : '';
        const effYear = validCustomYear || (!rawYear ? cfg.baseYear || '' : cfg.baseYear || '');

        const parts = [];
        if (catText) {
          parts.push('<span data-edit-cat-text data-default-cat="' + escMeta(defaultCatText) + '">' + escMeta(catText) + '</span>');
        }
        if (effCreator) {
          parts.push('<span data-edit-creator-text>' + escMeta(effCreator) + '</span>');
        }
        if (effYear) {
          parts.push('<span data-edit-year-text>' + escMeta(effYear) + '</span>');
        }
        previewEl.innerHTML = parts.join(' · ');
        previewEl.hidden = parts.length === 0;
      };

      const getQuickPickFieldCurrentValue = (panel, field) => {
        if (!panel) return '';
        if (field === 'title') return (panel.querySelector('[data-edit-custom-title-input]')?.value || '').trim();
        if (field === 'category') return (panel.querySelector('[data-edit-custom-category]')?.value || '').trim();
        if (field === 'subtype') {
          const sel = panel.querySelector('[data-edit-custom-subtype-select]');
          const customIn = panel.querySelector('[data-edit-custom-subtype-input]');
          const v = (sel?.value || '').trim();
          return v === '__custom__' ? (customIn?.value || '').trim() : v;
        }
        if (field === 'creator') return (panel.querySelector('[data-edit-custom-creator-input]')?.value || '').trim();
        if (field === 'releaseYear') return (panel.querySelector('[data-edit-custom-year-input]')?.value || '').trim();
        if (field === 'backdropUrl') return (panel.querySelector('[data-edit-backdrop-input], input[name="customBackdropUrl"]')?.value || '').trim();
        return '';
      };

      const syncMetaQuickPickActive = (panel) => {
        if (!panel) return;
        const cache = {};
        panel.querySelectorAll('[data-meta-quick-pick-field]').forEach((chip) => {
          const field = chip.getAttribute('data-meta-quick-pick-field') || '';
          const chipVal = (chip.getAttribute('data-meta-quick-pick-value') || '').trim();
          if (!(field in cache)) cache[field] = getQuickPickFieldCurrentValue(panel, field);
          const curVal = cache[field];
          const matched = Boolean(
            curVal && (field === 'subtype' || field === 'category'
              ? curVal.toLowerCase() === chipVal.toLowerCase()
              : curVal === chipVal),
          );
          chip.classList.toggle('is-active', matched);
          chip.setAttribute('aria-pressed', matched ? 'true' : 'false');
        });
      };

      const rebuildSubtypeOptions = (panel, opts = {}) => {
        if (!panel) return;
        const cfg = readMetaConfig(panel);
        const catSel = panel.querySelector('[data-edit-custom-category]');
        const subSel = panel.querySelector('[data-edit-custom-subtype-select]');
        const subCustomIn = panel.querySelector('[data-edit-custom-subtype-input]');
        const subWrap = panel.querySelector('[data-edit-subtype-custom-wrap]');
        if (!cfg || !subSel) return;

        const selectedCat = (catSel?.value || '').trim();
        const isCreate = cfg.mode === 'create';
        const effCat = selectedCat || cfg.baseCategory || (isCreate ? '' : 'other');
        const nextPresets = (effCat && cfg.presets && cfg.presets[effCat]) || [];
        let nextVal = opts.forceValue !== undefined ? opts.forceValue : (subSel.value || '');

        if (opts.onCategoryChange && nextVal && nextVal !== '__custom__' && !nextPresets.includes(nextVal)) {
          if (subCustomIn && !subCustomIn.value.trim()) {
            subCustomIn.value = nextVal;
          }
          subSel.setAttribute('data-promoted-preset', nextVal);
          nextVal = '__custom__';
        } else if (opts.onCategoryChange && nextVal === '__custom__') {
          const promoted = subSel.getAttribute('data-promoted-preset') || '';
          if (promoted && nextPresets.includes(promoted) && (!subCustomIn || subCustomIn.value.trim() === promoted)) {
            if (subCustomIn) subCustomIn.value = '';
            subSel.removeAttribute('data-promoted-preset');
            nextVal = promoted;
          }
        }

        const defaultOpt = subSel.querySelector('[data-subtype-default-opt]');
        const customOpt = subSel.querySelector('[data-subtype-custom-opt]');
        const baseSub = cfg.baseSubtype || '';
        const baseSubLabel = baseSub ? ((cfg.subtypeLabels && cfg.subtypeLabels[baseSub.toLowerCase()]) || baseSub) : '';
        if (defaultOpt) {
          defaultOpt.textContent =
            effCat && effCat === cfg.baseCategory && baseSubLabel
              ? String(cfg.followDefaultPrefix || '').replace('{value}', baseSubLabel)
              : (cfg.followDefaultSimple || '');
        }
        Array.from(subSel.querySelectorAll('[data-subtype-preset-opt]')).forEach((el) => el.remove());

        const doc = subSel.ownerDocument || document;
        const initialSub = cfg.initialSubtype || '';
        const initialIsPreset = Boolean(initialSub && nextPresets.includes(initialSub));
        const initialIsCustom = Boolean(initialSub && !initialIsPreset && !(cfg.presets && Object.values(cfg.presets).some((list) => Array.isArray(list) && list.includes(initialSub))));
        if (defaultOpt) defaultOpt.defaultSelected = !initialSub;
        if (customOpt) customOpt.defaultSelected = initialIsCustom;

        nextPresets.forEach((key) => {
          const opt = doc.createElement('option');
          opt.value = key;
          opt.setAttribute('data-subtype-preset-opt', '');
          opt.textContent = (cfg.subtypeLabels && cfg.subtypeLabels[key]) || key;
          if (initialIsPreset && initialSub === key) opt.defaultSelected = true;
          if (customOpt) subSel.insertBefore(opt, customOpt);
          else subSel.appendChild(opt);
        });

        subSel.value = nextVal === '__custom__' || nextPresets.includes(nextVal) ? nextVal : '';
        if (subWrap) subWrap.hidden = subSel.value !== '__custom__';
        if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(subSel);
      };

      const applyMetaQuickPick = (panel, field, value) => {
        if (!panel || !field) return;
        if (field === 'title') {
          const inp = panel.querySelector('[data-edit-custom-title-input]');
          if (inp) { inp.value = value; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        } else if (field === 'category') {
          const catSel = panel.querySelector('[data-edit-custom-category]');
          if (catSel) {
            catSel.value = value;
            if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(catSel);
            catSel.dispatchEvent(new Event('change', { bubbles: true }));
          }
        } else if (field === 'subtype') {
          const subSel = panel.querySelector('[data-edit-custom-subtype-select]');
          const subCustomIn = panel.querySelector('[data-edit-custom-subtype-input]');
          const subWrap = panel.querySelector('[data-edit-subtype-custom-wrap]');
          if (subSel) {
            subSel.removeAttribute('data-promoted-preset');
            const lowerVal = value.toLowerCase();
            const matchedOpt = Array.from(subSel.options).find(
              (o) => o.value && o.value !== '__custom__' && o.value.toLowerCase() === lowerVal,
            );
            if (matchedOpt) {
              subSel.value = matchedOpt.value;
              if (subCustomIn) subCustomIn.value = '';
              if (subWrap) subWrap.hidden = true;
              if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(subSel);
              subSel.dispatchEvent(new Event('change', { bubbles: true }));
            } else {
              subSel.value = '__custom__';
              if (subWrap) subWrap.hidden = false;
              if (subCustomIn) subCustomIn.value = value;
              if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(subSel);
              subSel.dispatchEvent(new Event('change', { bubbles: true }));
              if (subCustomIn) subCustomIn.dispatchEvent(new Event('input', { bubbles: true }));
            }
          }
        } else if (field === 'creator') {
          const inp = panel.querySelector('[data-edit-custom-creator-input]');
          if (inp) { inp.value = value; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        } else if (field === 'releaseYear') {
          const inp = panel.querySelector('[data-edit-custom-year-input]');
          if (inp) { inp.value = value; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        } else if (field === 'backdropUrl') {
          const inp = panel.querySelector('[data-edit-backdrop-input], input[name="customBackdropUrl"]');
          if (inp) { inp.value = value; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        }
        syncMetaQuickPickActive(panel);
        syncMetaPreview(panel);
      };

      if (typeof window !== 'undefined') {
        window.__tpSyncWorkMetaPreview = (panel) => {
          syncMetaPreview(panel);
          syncMetaQuickPickActive(panel);
        };
      }

      document.addEventListener('change', (e) => {
        const target = e.target;
        if (!target || !target.matches) return;
        const panel = target.closest ? target.closest('[data-work-edit-panel="media"]') : null;
        if (!panel) return;
        if (target.matches('[data-edit-custom-category]')) {
          rebuildSubtypeOptions(panel, { onCategoryChange: true });
          syncMetaPreview(panel);
          syncMetaQuickPickActive(panel);
          return;
        }
        if (target.matches('[data-edit-custom-subtype-select]')) {
          const subWrap = panel.querySelector('[data-edit-subtype-custom-wrap]');
          const subCustomIn = panel.querySelector('[data-edit-custom-subtype-input]');
          const isCustom = target.value === '__custom__';
          if (subWrap) subWrap.hidden = !isCustom;
          target.removeAttribute('data-promoted-preset');
          if (isCustom && subCustomIn && typeof subCustomIn.focus === 'function' && !subCustomIn.value) {
            subCustomIn.focus();
          } else if (!isCustom && subCustomIn && !subCustomIn.defaultValue) {
            subCustomIn.value = '';
          }
          syncMetaPreview(panel);
          syncMetaQuickPickActive(panel);
          return;
        }
        if (target.matches('[data-edit-custom-title-input], [data-edit-custom-subtype-input], [data-edit-custom-creator-input], [data-edit-custom-year-input], [data-edit-backdrop-input], input[name="customBackdropUrl"]')) {
          syncMetaPreview(panel);
          syncMetaQuickPickActive(panel);
        }
      });

      document.addEventListener('input', (e) => {
        const target = e.target;
        if (!target || !target.matches) return;
        const panel = target.closest ? target.closest('[data-work-edit-panel="media"]') : null;
        if (!panel) return;
        if (target.matches('[data-edit-custom-subtype-input], [data-edit-custom-creator-input], [data-edit-custom-year-input]')) {
          const subSel = panel.querySelector('[data-edit-custom-subtype-select]');
          if (subSel && target.matches('[data-edit-custom-subtype-input]')) {
            subSel.removeAttribute('data-promoted-preset');
          }
          syncMetaPreview(panel);
          syncMetaQuickPickActive(panel);
          return;
        }
        if (target.matches('[data-edit-custom-title-input], [data-edit-backdrop-input], input[name="customBackdropUrl"]')) {
          syncMetaQuickPickActive(panel);
        }
      });

      document.addEventListener('click', (e) => {
        const target = e.target;
        if (!target || !target.closest) return;
        const qpChip = target.closest('[data-meta-quick-pick-field]');
        if (qpChip) {
          e.preventDefault();
          const panel = qpChip.closest('[data-work-edit-panel="media"]');
          const field = qpChip.getAttribute('data-meta-quick-pick-field') || '';
          const val = qpChip.getAttribute('data-meta-quick-pick-value') || '';
          applyMetaQuickPick(panel, field, val);
          return;
        }
        const resetSubtypeBtn = target.closest('[data-reset-subtype-btn]');
        if (resetSubtypeBtn) {
          e.preventDefault();
          const panel = resetSubtypeBtn.closest('[data-work-edit-panel="media"]');
          if (!panel) return;
          const subSel = panel.querySelector('[data-edit-custom-subtype-select]');
          const subCustomIn = panel.querySelector('[data-edit-custom-subtype-input]');
          const subWrap = panel.querySelector('[data-edit-subtype-custom-wrap]');
          if (subCustomIn) subCustomIn.value = '';
          if (subWrap) subWrap.hidden = true;
          if (subSel) {
            subSel.removeAttribute('data-promoted-preset');
            subSel.value = '';
            if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(subSel);
            subSel.dispatchEvent(new Event('change', { bubbles: true }));
          }
          syncMetaPreview(panel);
          syncMetaQuickPickActive(panel);
          return;
        }
        const discardBtn = target.closest('[data-confirm-discard]');
        if (discardBtn) {
          queueMicrotask(() => {
            const panel = document.querySelector('[data-work-edit-panel="media"]');
            if (!panel) return;
            const cfg = readMetaConfig(panel);
            const subSel = panel.querySelector('[data-edit-custom-subtype-select]');
            const catSel = panel.querySelector('[data-edit-custom-category]');
            const effCat = (catSel?.value || '').trim() || cfg?.baseCategory || 'other';
            const presets = (cfg?.presets && cfg.presets[effCat]) || [];
            const initSub = cfg?.initialSubtype || '';
            const forceVal = !initSub ? '' : presets.includes(initSub) ? initSub : '__custom__';
            if (subSel) subSel.removeAttribute('data-promoted-preset');
            rebuildSubtypeOptions(panel, { forceValue: forceVal });
            syncMetaPreview(panel);
            syncMetaQuickPickActive(panel);
          });
        }
      });

      if (typeof window !== 'undefined') {
        window.addEventListener('tp:soft-nav:swap', () => {
          const panel = document.querySelector('[data-work-edit-panel="media"]');
          if (panel) {
            syncMetaPreview(panel);
            syncMetaQuickPickActive(panel);
          }
        });
      }
    })();
`;
}
