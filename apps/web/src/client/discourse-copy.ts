import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderDiscourseCopyClickHandler(config: ClientScriptConfig): string {
  const copiedLabel = config.i18nStrings.copiedDiscourseMd;
  const copyFailedLabel = config.i18nStrings.copyFailed;
  return `      const copyMdBtn = e.target.closest('[data-copy-discourse-md]');
      if (copyMdBtn) {
        e.preventDefault();
        e.stopPropagation();
        const scopeSpec = copyMdBtn.getAttribute('data-copy-discourse-md') || '';
        const host = copyMdBtn.closest('[data-discourse-export]') || document.querySelector('[data-discourse-export]');
        let payload = null;
        try {
          payload = host ? JSON.parse(host.getAttribute('data-discourse-export') || 'null') : null;
        } catch (error) {
          console.warn('[touched.page] Discourse export parse failed:', error);
        }
        if (payload && Array.isArray(payload.items)) {
          const tierWeight = { '5': 5, '4': 4, '3': 3, '2': 2, '1': 1, ready: 0 };
          const origin = (payload.origin || location.origin || 'https://touched.page').replace(/\\/+$/, '');
          const cleanHandle = String(payload.handle || '').replace(/^@+/, '');
          const globalLabels = payload.globalLabels || {};
          const topics = Array.isArray(payload.topics) ? payload.topics : [];
          let heading = payload.defaultHeading || (payload.ownerName ? payload.ownerName + ' · ' + ${cfgJs(config, "TP_CFG.i18nStrings?.tasteBoardSuffix || ''", config.i18nStrings.tasteBoardSuffix)} : 'touched.page');
          let activeLabels = globalLabels;
          let selectedItems = [];

          const mapGlobalItem = (it) => ({
            workId: it.workId,
            title: it.title,
            tier: it.tier || 'ready',
            label: globalLabels[it.tier] || globalLabels.ready || '',
            note: it.note || '',
          });

          const mapTopicItems = (topicId, catFilter, allowedTiers) => {
            const tp = topics.find((item) => item.id === topicId);
            if (!tp) return [];
            heading = tp.title;
            activeLabels = { ...globalLabels, ...(tp.tierLabels || {}) };
            return payload.items
              .filter((it) => it.topics && Object.prototype.hasOwnProperty.call(it.topics, tp.id))
              .filter((it) => !catFilter || catFilter === 'all' || it.category === catFilter)
              .map((it) => {
                const tEntry = it.topics[tp.id] || {};
                const score = tEntry.score >= 1 && tEntry.score <= 5 ? String(tEntry.score) : (['5', '4', '3', '2', '1'].includes(it.tier) ? it.tier : 'ready');
                return {
                  workId: it.workId,
                  title: it.title,
                  tier: score,
                  label: activeLabels[score] || globalLabels[score] || '',
                  note: tEntry.note || it.note || '',
                };
              })
              .filter((it) => !allowedTiers || allowedTiers.has(it.tier));
          };

          if (scopeSpec === 'poster') {
            const studio = document.querySelector('[data-poster-studio]');
            const scopeVal = studio?.querySelector('[data-poster-scope]')?.value || '';
            const catVal = studio?.querySelector('[data-poster-cat]')?.value || 'all';
            const titleVal = studio?.querySelector('[data-poster-title-input]')?.value?.trim();
            const enabledTiers = new Set(
              Array.from(document.querySelectorAll('[data-poster-tier-toggle].is-active'))
                .map((b) => b.getAttribute('data-poster-tier-toggle') || '')
                .filter(Boolean),
            );
            selectedItems = scopeVal
              ? mapTopicItems(scopeVal, catVal, enabledTiers.size ? enabledTiers : null)
              : payload.items
                  .filter((it) => catVal === 'all' || it.category === catVal)
                  .filter((it) => !enabledTiers.size || enabledTiers.has(it.tier))
                  .map(mapGlobalItem);
            if (titleVal) heading = titleVal;
          } else if (scopeSpec === 'tiermaker') {
            const tmTopic = document.querySelector('[data-tm-scope-select]')?.value || '';
            if (tmTopic && tmTopic !== '__new__') {
              selectedItems = mapTopicItems(tmTopic, 'all', null);
            } else {
              selectedItems = payload.items.filter((it) => ['5', '4', '3', '2', '1'].includes(it.tier)).map(mapGlobalItem);
            }
          } else if (scopeSpec === 'mobile') {
            const mobPop = document.getElementById('pn-mob-lib-filter-popover') || document.querySelector('[data-mob-lib-filter-popover]');
            const activeTopicId = mobPop?.querySelector('[data-mob-filter-topic][aria-pressed="true"]')?.getAttribute('data-mob-filter-topic') || '';
            const selectedTiers = new Set(Array.from(mobPop?.querySelectorAll('[data-mob-filter-tier][aria-pressed="true"]') || []).map((el) => el.getAttribute('data-mob-filter-tier') || '').filter(Boolean));
            const selectedCats = new Set(Array.from(mobPop?.querySelectorAll('[data-mob-filter-cat][aria-pressed="true"]') || []).map((el) => el.getAttribute('data-mob-filter-cat') || '').filter(Boolean));
            if (activeTopicId) {
              selectedItems = mapTopicItems(activeTopicId, 'all', selectedTiers.size ? selectedTiers : null)
                .filter((it) => {
                  if (!selectedCats.size) return true;
                  const orig = payload.items.find((p) => p.workId === it.workId);
                  return Boolean(orig && selectedCats.has(orig.category));
                });
            } else {
              if (selectedTiers.size === 1) {
                const onlyTier = Array.from(selectedTiers)[0];
                heading = globalLabels[onlyTier] || onlyTier;
              }
              selectedItems = payload.items
                .filter((it) => (!selectedCats.size || selectedCats.has(it.category)) && (!selectedTiers.size || selectedTiers.has(it.tier)))
                .map(mapGlobalItem);
            }
          } else if (scopeSpec.startsWith('topic:')) {
            const tId = scopeSpec.slice(6);
            selectedItems = tId === 'global'
              ? payload.items.map(mapGlobalItem)
              : mapTopicItems(tId, 'all', null);
          } else if (scopeSpec.startsWith('tier:')) {
            const tKey = scopeSpec.slice(5);
            heading = globalLabels[tKey] || tKey;
            selectedItems = payload.items.filter((it) => it.tier === tKey).map(mapGlobalItem);
          } else {
            selectedItems = payload.items.map(mapGlobalItem);
          }

          selectedItems.sort((a, b) => (tierWeight[b.tier] ?? -1) - (tierWeight[a.tier] ?? -1));
          const lines = ['### ' + heading, ''];
          selectedItems.forEach((it) => {
            const url = origin + '/works/' + encodeURIComponent(it.workId);
            const badge = it.label ? '**[' + it.label + ']** ' : '';
            const suffix = it.note ? ' — ' + it.note : '';
            lines.push('- ' + badge + '[《' + it.title + '》](' + url + ')' + suffix);
          });
          if (selectedItems.length > 0) lines.push('');
          lines.push('---');
          const sig = cleanHandle ? 'touched.page/@' + cleanHandle : 'touched.page';
          const spaceHref = cleanHandle ? origin + '/@' + encodeURIComponent(cleanHandle) : origin;
          lines.push((payload.attributionPrefix || '整理自') + ' [' + sig + '](' + spaceHref + ')');
          const markdown = lines.join('\\n');

          const markCopied = (ok) => {
            const isMenuItem = copyMdBtn.hasAttribute('data-copy-md-menu-item');
            const prevHtml = copyMdBtn.getAttribute('data-prev-icon-html') || copyMdBtn.innerHTML;
            const prevTitle = copyMdBtn.getAttribute('data-prev-title') || copyMdBtn.getAttribute('title') || '';
            copyMdBtn.setAttribute('data-prev-icon-html', prevHtml);
            copyMdBtn.setAttribute('data-prev-title', prevTitle);
            if (ok) {
              copyMdBtn.classList.add('is-copied');
              copyMdBtn.setAttribute('data-copied', 'true');
              copyMdBtn.setAttribute('data-copied-label', ${cfgJs(config, "TP_CFG.i18nStrings?.copiedDiscourseMd || ''", copiedLabel)});
              copyMdBtn.setAttribute('title', ${cfgJs(config, "TP_CFG.i18nStrings?.copiedDiscourseMd || ''", copiedLabel)});
              copyMdBtn.innerHTML = isMenuItem
                ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg><span>' + escapeClientHtml(${cfgJs(config, "TP_CFG.i18nStrings?.copiedDiscourseMd || ''", copiedLabel)}) + '</span>'
                : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg><span class="sr-only">' + escapeClientHtml(${cfgJs(config, "TP_CFG.i18nStrings?.copiedDiscourseMd || ''", copiedLabel)}) + '</span>';
              if (isMenuItem) {
                clearTimeout(copyMdBtn._closeMenuTimer);
                copyMdBtn._closeMenuTimer = setTimeout(() => {
                  if (typeof closeMobMoreMenus === 'function') closeMobMoreMenus();
                }, 850);
              }
            }
            const statusEl = copyMdBtn.closest('.section-title-row, .tp-poster-topbar, [data-library-view-panel], [data-poster-studio]')?.querySelector('[data-copy-md-status]');
            if (statusEl) {
              statusEl.textContent = ok ? ${cfgJs(config, "TP_CFG.i18nStrings?.copiedDiscourseMd || ''", copiedLabel)} : ${cfgJs(config, "TP_CFG.i18nStrings?.copyFailed || ''", copyFailedLabel)};
            }
            clearTimeout(copyMdBtn._copyResetTimer);
            copyMdBtn._copyResetTimer = setTimeout(() => {
              copyMdBtn.classList.remove('is-copied');
              copyMdBtn.removeAttribute('data-copied');
              copyMdBtn.removeAttribute('data-copied-label');
              copyMdBtn.innerHTML = prevHtml;
              if (prevTitle) copyMdBtn.setAttribute('title', prevTitle);
              if (statusEl && statusEl.textContent === (ok ? ${cfgJs(config, "TP_CFG.i18nStrings?.copiedDiscourseMd || ''", copiedLabel)} : ${cfgJs(config, "TP_CFG.i18nStrings?.copyFailed || ''", copyFailedLabel)})) {
                statusEl.textContent = '';
              }
            }, 2000);
          };

          const fallbackCopy = (text) => {
            try {
              const ta = document.createElement('textarea');
              ta.value = text;
              ta.setAttribute('readonly', '');
              ta.style.position = 'fixed';
              ta.style.opacity = '0';
              document.body.appendChild(ta);
              ta.select();
              const ok = document.execCommand('copy');
              ta.remove();
              return ok;
            } catch (error) {
              console.warn('[touched.page] Clipboard fallback failed:', error);
              return false;
            }
          };

          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(markdown).then(() => markCopied(true)).catch((error) => {
              console.warn('[touched.page] Clipboard API failed, falling back:', error);
              markCopied(fallbackCopy(markdown));
            });
          } else {
            markCopied(fallbackCopy(markdown));
          }
        }
        return;
      }
`;
}
