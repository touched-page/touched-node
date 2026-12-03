import { escapeHtml } from '@touched/widgets';
import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs, isStaticRuntimeConfig } from './runtime-config.js';
export function renderTiermakerShare(config: ClientScriptConfig): ClientScriptParts {
  return {
    setup: '',
    clicks: {
      share: `      const openShare = e.target.closest('[data-open-share-modal]');
      if (openShare) {
        const modal = document.getElementById('np-share-modal');
        const board = document.querySelector('[data-library-view-panel="tiermaker"]');
        if (modal && board) {
          let totalCount = 0;
          [5, 4, 3, 2, 1].forEach((tier) => {
            const rowEl = modal.querySelector('[data-share-tier="' + tier + '"]');
            const liveLabel = board.querySelector('.tm-row[data-tier="' + tier + '"] .tm-tier-name')?.textContent?.trim();
            const labelEl = modal.querySelector('[data-share-tier="' + tier + '"] [data-share-tier-label]');
            if (labelEl && liveLabel) labelEl.textContent = liveLabel;
            const trackEl = modal.querySelector('[data-share-tier="' + tier + '"] [data-share-tier-track]');
            if (trackEl) {
              const items = Array.from(board.querySelectorAll('.tm-row[data-tier="' + tier + '"] .poster-card'))
                .filter((c) => c.style.display !== 'none')
                .map((c) => {
                  const img = c.querySelector('.poster-art-wrap img');
                  if (!img) return null;
                  const cardTitle = c.querySelector('.poster-title a')?.childNodes[0]?.textContent?.trim();
                  const cleanTitle = cardTitle || (img.getAttribute('alt') || '').replace(/\\s*(?:封面|Cover|カバー|표지)$/i, '').replace(/\\s*\\([^)]*\\)\\s*$/, '').trim() || img.getAttribute('alt') || '';
                  return { src: img.getAttribute('src') || '', title: cleanTitle, isNsfw: isPosterNsfw(c, img) };
                })
                .filter(Boolean);
              totalCount += items.length;
              if (rowEl) rowEl.style.display = items.length ? '' : 'none';
              const countEl = modal.querySelector('[data-share-tier="' + tier + '"] [data-share-tier-count]');
              if (countEl) countEl.textContent = String(items.length);
              trackEl.innerHTML = items
                .map((item) => renderPosterShareItem(item.src, item.title, item.isNsfw, 'blur'))
                .join('');
            }
          });
          const totalEl = modal.querySelector('[data-share-total-count]');
          if (totalEl) totalEl.textContent = String(totalCount);
        }
        if (modal) modal.classList.add('is-open');
        return;
      }
      const closeShare = e.target.closest('[data-close-share-modal]');
      if (closeShare || e.target.id === 'np-share-modal') {
        const modal = document.getElementById('np-share-modal');
        if (modal) modal.classList.remove('is-open');
        return;
      }
`,
    },
    submit: '',
    after: `    const isPosterNsfw = (item, img) => item.getAttribute('data-share-item-nsfw') === 'true' || img.getAttribute('data-nsfw-img') === '1';
    const isPosterProxyUrl = (src) => {
      if (typeof URL.canParse === 'function' && !URL.canParse(src, location.href)) return true;
      try {
        return /^\\/api\\/(?:proxy\\/image|image-proxy)\\/?$/i.test(new URL(src, location.href).pathname);
      } catch (error) {
        console.warn('[touched.page] Invalid poster cover URL:', error);
        return true;
      }
    };
    const renderPosterShareItem = (src, title, isNsfw, mode) => {
      const blurred = isNsfw && mode === 'blur';
      const safeTitle = escapeClientHtml(title);
      const imgSrc = src && (!isNsfw || !isPosterProxyUrl(src)) ? ' src="' + escapeClientHtml(src) + '"' : '';
      return '<div class="np-share-item" data-share-item-nsfw="' + String(Boolean(isNsfw)) + '">'
        + '<span class="np-share-item-thumb-wrap' + (blurred ? ' is-poster-nsfw-blur' : '') + '">'
        + '<img referrerpolicy="no-referrer"' + imgSrc + (isNsfw ? ' data-no-proxy="1" data-nsfw-img="1"' : '')
        + ' alt="' + safeTitle + '" title="' + safeTitle + '" class="np-share-thumb" />'
        + (blurred ? '<span class="tp-nsfw-veil" aria-hidden="true"><span class="tp-nsfw-veil-pill"><svg class="tp-nsfw-eye-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><span>NSFW</span></span></span>' : '')
        + '</span><span class="np-share-item-title">' + safeTitle + '</span></div>';
    };
    const syncPosterStudio = () => {
      const studio = document.querySelector('[data-poster-studio]');
      if (!studio) return;
      const nsfwMode = studio.getAttribute('data-poster-nsfw-active') || 'blur';
      let works = [], topics = [], globalLabels = {};
      try { works = JSON.parse(studio.getAttribute('data-poster-works') || '[]'); } catch (error) { console.warn('[touched.page] Poster works parse failed:', error); }
      try { topics = JSON.parse(studio.getAttribute('data-poster-topics') || '[]'); } catch (error) { console.warn('[touched.page] Poster topics parse failed:', error); }
      try { globalLabels = JSON.parse(studio.getAttribute('data-poster-global-labels') || '{}'); } catch (error) { console.warn('[touched.page] Poster labels parse failed:', error); }
      const scopeVal = studio.querySelector('[data-poster-scope]')?.value || '';
      const catVal = studio.querySelector('[data-poster-cat]')?.value || 'all';
      const includePrivate = Boolean(studio.querySelector('[data-poster-include-private]')?.checked);
      const titleInput = studio.querySelector('[data-poster-title-input]');
      const activeTopic = scopeVal ? topics.find((t) => t.id === scopeVal) : null;
      if (titleInput && titleInput.getAttribute('data-title-dirty') !== 'true') {
        const owner = studio.getAttribute('data-poster-owner-name') || '';
        const suffix = activeTopic ? activeTopic.title : (studio.getAttribute('data-poster-default-suffix') || '');
        titleInput.value = owner + ' · ' + suffix;
      }
      const titleEl = studio.querySelector('[data-share-modal-title]');
      if (titleEl && titleInput) titleEl.textContent = titleInput.value;
      let totalVisible = 0;
      [5, 4, 3, 2, 1].forEach((tier) => {
        const key = String(tier);
        const label = (activeTopic && activeTopic.tierLabels && activeTopic.tierLabels[key]) || globalLabels[key] || key;
        const btn = studio.querySelector('[data-poster-tier-toggle="' + tier + '"]');
        const enabled = btn ? btn.classList.contains('is-active') : true;
        const btnLabel = studio.querySelector('[data-poster-tier-btn-label="' + tier + '"]');
        if (btnLabel) btnLabel.textContent = label;
        const matched = works.filter((w) => {
          if (!includePrivate && w.isPrivate) return false;
          if (nsfwMode === 'exclude' && w.isNsfw) return false;
          if (catVal !== 'all' && w.category !== catVal) return false;
          const wTier = activeTopic ? ((w.topics && w.topics[activeTopic.id]) || 0) : w.globalTier;
          return wTier === tier;
        });
        const btnCount = studio.querySelector('[data-poster-tier-btn-count="' + tier + '"]');
        if (btnCount) btnCount.textContent = String(matched.length);
        const rowEl = studio.querySelector('[data-share-tier="' + tier + '"]');
        if (rowEl) {
          rowEl.setAttribute('data-tier-enabled', enabled ? 'true' : 'false');
          rowEl.style.display = enabled && matched.length > 0 ? '' : 'none';
          const rowLabel = rowEl.querySelector('[data-share-tier-label]');
          if (rowLabel) rowLabel.textContent = label;
          const rowCount = rowEl.querySelector('[data-share-tier-count]');
          if (rowCount) rowCount.textContent = String(matched.length);
          const trackEl = rowEl.querySelector('[data-share-tier-track]');
          if (trackEl) {
            trackEl.innerHTML = matched
              .map((item) => renderPosterShareItem(item.coverUrl, item.cleanTitle, item.isNsfw, nsfwMode))
              .join('');
          }
        }
        if (enabled) totalVisible += matched.length;
      });
      const totalLabelEl = studio.querySelector('[data-share-total-label]');
      if (totalLabelEl) {
        const tpl = totalVisible === 1
          ? (totalLabelEl.getAttribute('data-tpl-singular') || totalLabelEl.getAttribute('data-tpl-plural') || '{count}')
          : (totalLabelEl.getAttribute('data-tpl-plural') || '{count}');
        const parts = tpl.split('{count}');
        const countEl = totalLabelEl.querySelector('[data-share-total-count]') || document.createElement('span');
        countEl.setAttribute('data-share-total-count', '');
        countEl.textContent = String(totalVisible);
        totalLabelEl.replaceChildren(
          document.createTextNode(parts[0] || ''),
          countEl,
          document.createTextNode(parts.slice(1).join('{count}')),
        );
      } else {
        const totalEl = studio.querySelector('[data-share-total-count]');
        if (totalEl) totalEl.textContent = String(totalVisible);
      }
    };
    document.addEventListener('change', (e) => {
      if (e.target.matches('[data-poster-scope], [data-poster-cat], [data-poster-include-private]')) syncPosterStudio();
    });
    document.addEventListener('input', (e) => {
      if (e.target.matches('[data-poster-title-input]')) {
        e.target.setAttribute('data-title-dirty', 'true');
        const titleEl = document.querySelector('[data-share-modal-title]');
        if (titleEl) titleEl.textContent = e.target.value;
      }
    });
    document.addEventListener('click', async (e) => {
      const nsfwModeBtn = e.target.closest('[data-poster-nsfw-mode]');
      if (nsfwModeBtn) {
        const studio = nsfwModeBtn.closest('[data-poster-studio]');
        const mode = nsfwModeBtn.getAttribute('data-poster-nsfw-mode');
        if (!studio || !['blur', 'exclude', 'show'].includes(mode)) return;
        studio.setAttribute('data-poster-nsfw-active', mode);
        studio.querySelectorAll('[data-poster-nsfw-mode]').forEach((btn) => {
          const active = btn.getAttribute('data-poster-nsfw-mode') === mode;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        syncPosterStudio();
        return;
      }
      const tierToggle = e.target.closest('[data-poster-tier-toggle]');
      if (tierToggle) {
        const next = !tierToggle.classList.contains('is-active');
        tierToggle.classList.toggle('is-active', next);
        tierToggle.setAttribute('aria-pressed', next ? 'true' : 'false');
        syncPosterStudio();
        return;
      }
      const tierPreset = e.target.closest('[data-poster-tier-preset]');
      if (tierPreset) {
        const mode = tierPreset.getAttribute('data-poster-tier-preset');
        document.querySelectorAll('[data-poster-tier-toggle]').forEach((btn) => {
          const tNum = Number(btn.getAttribute('data-poster-tier-toggle'));
          const on = mode === 'top2' ? (tNum === 5 || tNum === 4) : true;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        syncPosterStudio();
        return;
      }
      if (e.target.closest('[data-tier-batch-save]')) {
        const tiers = {};
        for (const tier of ['ready','5','4','3','2','1','archive']) tiers[tier] = Array.from(document.querySelectorAll('[data-tier-dropzone="' + tier + '"] .poster-card')).filter(c => c.style.display !== 'none').map(card => card.getAttribute('data-work-id'));
        const topicId = document.querySelector('[data-tm-scope-select]')?.value || undefined;
        const status = document.querySelector('[data-tier-save-status]');
        try {
          const response = await fetch(${isStaticRuntimeConfig(config) ? "'/@' + encodeURIComponent(TP_CFG.currentUserHandle || '') + '/tier-batch'" : `'/@${escapeHtml(config.currentUserHandle || '')}/tier-batch'`}, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({tiers, ...(topicId ? { topicId } : {})})});
          if (response.ok) {
            const tmPanel = document.querySelector('[data-library-view-panel="tiermaker"]');
            if (tmPanel) tmPanel.removeAttribute('data-tm-dirty');
            if (typeof window !== 'undefined') window.dispatchEvent(new Event('tp:space-idle'));
            if (!topicId && tmPanel) {
              tmPanel.querySelectorAll('[data-tier-dropzone] .poster-card').forEach((c) => {
                const z = c.closest('[data-tier-dropzone]');
                if (z) c.setAttribute('data-global-tier', z.getAttribute('data-tier-dropzone') || 'ready');
              });
            } else if (topicId && tmPanel) {
              try {
                const topics = JSON.parse(tmPanel.getAttribute('data-study-topics') || document.querySelector('[data-study-topics]')?.getAttribute('data-study-topics') || '[]');
                const tp = topics.find((t) => t.id === topicId);
                if (tp) {
                  const nextItems = [];
                  for (const tKey of ['5','4','3','2','1','ready']) {
                    (tiers[tKey] || []).forEach((wId) => nextItems.push({ workId: wId, topicScore: tKey === 'ready' ? 0 : Number(tKey) }));
                  }
                  tp.items = nextItems;
                  (document.querySelector('.pn-workbench[data-study-topics]') || tmPanel).setAttribute('data-study-topics', JSON.stringify(topics));
                }
              } catch (error) { console.warn('[touched.page] Fallback:', error); }
            }
          }
          if (status) status.textContent = response.ok ? ${cfgJs(config, 'TP_CFG.i18nStrings?.saved || ""', config.i18nStrings.saved)} : ${cfgJs(config, 'TP_CFG.i18nStrings?.saveFailed || ""', config.i18nStrings.saveFailed)};
        } catch (error) { console.warn('[touched.page] Tier batch save failed:', error); if (status) status.textContent = ${cfgJs(config, 'TP_CFG.i18nStrings?.saveFailed || ""', config.i18nStrings.saveFailed)}; }
        return;
      }
      const dlBtn = e.target.closest('[data-download-share-png]');
      if (!dlBtn || dlBtn.disabled) return;
      dlBtn.disabled = true;
      const previousLabel = dlBtn.textContent;
      dlBtn.textContent = ${cfgJs(config, 'TP_CFG.i18nStrings?.generatingPoster || ""', config.i18nStrings.generatingPoster)};
      try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      const board = document.querySelector('[data-library-view-panel="tiermaker"]');
      const modal = document.getElementById('np-share-modal');
      const posterNsfwMode = document.querySelector('[data-poster-studio]')?.getAttribute('data-poster-nsfw-active') || 'blur';
      const getExportTierLabel = (tier, fallback) =>
        board?.querySelector('.tm-row[data-tier="' + tier + '"] .tm-tier-name')?.textContent?.trim() ||
        modal?.querySelector('[data-share-tier="' + tier + '"] [data-share-tier-label]')?.textContent?.trim() ||
        fallback;
      const tierDefs = [
        { tier: 5, label: getExportTierLabel(5, ${cfgJs(config, "TP_CFG.tierNames?.['5'] || ''", config.tierNames['5'])}), color: '#E11D48' },
        { tier: 4, label: getExportTierLabel(4, ${cfgJs(config, "TP_CFG.tierNames?.['4'] || ''", config.tierNames['4'])}), color: '#D97706' },
        { tier: 3, label: getExportTierLabel(3, ${cfgJs(config, "TP_CFG.tierNames?.['3'] || ''", config.tierNames['3'])}), color: '#059669' },
        { tier: 2, label: getExportTierLabel(2, ${cfgJs(config, "TP_CFG.tierNames?.['2'] || ''", config.tierNames['2'])}), color: '#475569' },
        { tier: 1, label: getExportTierLabel(1, ${cfgJs(config, "TP_CFG.tierNames?.['1'] || ''", config.tierNames['1'])}), color: '#9F1239' },
      ];
      const isTierEnabledOnStage = (tier) => {
        const rowEl = modal?.querySelector('[data-share-tier="' + tier + '"]');
        if (!rowEl) return true;
        if (rowEl.getAttribute('data-tier-enabled') === 'false') return false;
        if (rowEl.style.display === 'none') return false;
        return true;
      };
      const rawGroups = [5,4,3,2,1].map(tier => {
        if (!isTierEnabledOnStage(tier)) return [];
        return Array.from(board?.querySelectorAll('[data-tier="' + tier + '"] .poster-card') || []).filter(c => c.style.display !== 'none').map(c => {
          const img = c.querySelector('.poster-art-wrap img');
          if (!img) return null;
          const cardTitle = c.querySelector('.poster-title a')?.childNodes[0]?.textContent?.trim();
          const alt = cardTitle || (img.getAttribute('alt') || img.alt || '');
          return { src: img.src || img.getAttribute('src') || '', alt, isNsfw: isPosterNsfw(c, img) };
        }).filter(Boolean);
      });
      if (!board || !rawGroups.some(group => group.length)) {
        rawGroups.splice(0, 5, ...[5,4,3,2,1].map(tier => {
          if (!isTierEnabledOnStage(tier)) return [];
          return Array.from(document.querySelectorAll('[data-share-tier="' + tier + '"] .np-share-item')).map(item => {
            const img = item.querySelector('img');
            return img ? { src: img.src || img.getAttribute('src') || '', alt: img.getAttribute('alt') || img.alt || '', isNsfw: isPosterNsfw(item, img) } : null;
          }).filter(Boolean);
        }));
      }
      let activeEntries = tierDefs.map((def, idx) => ({
        ...def, items: rawGroups[idx].filter(item => posterNsfwMode !== 'exclude' || !item.isNsfw),
      })).filter(entry => entry.items.length > 0);
      if (!activeEntries.length) activeEntries = [{ ...tierDefs[0], items: [] }];
      const groups = activeEntries.map(entry => entry.items);
      const rows = activeEntries.map(entry => ({ label: entry.label, color: entry.color, y: 0 }));
      const heights = groups.map(group => Math.max(1, Math.ceil(group.length / 4)) * 418 + 74);
      let rowY = 210;
      rows.forEach((row, index) => { row.y = rowY; rowY += heights[index]; });
      canvas.height = rowY + 92;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      const isLightCanvas = document.documentElement.getAttribute('data-theme') === 'light';
      const palette = isLightCanvas
        ? {
            bgStart: '#F8FAFC', bgEnd: '#EEF2F9', ink: '#0F172A', muted: '#64748B',
            watermark: 'rgba(71, 85, 105, 0.78)', rule: 'rgba(15, 23, 42, 0.12)',
            cardBg: '#E2E8F0', cardBorder: 'rgba(15, 23, 42, 0.14)',
            tileStart: '#F1F5F9', tileEnd: '#E2E8F0', tileStroke: 'rgba(15, 23, 42, 0.16)', tileInk: '#0F172A',
          }
        : {
            bgStart: '#09090B', bgEnd: '#131317', ink: '#F4F4F5', muted: '#A1A1AA',
            watermark: 'rgba(161, 161, 170, 0.78)', rule: 'rgba(255, 255, 255, 0.09)',
            cardBg: '#1A1A20', cardBorder: 'rgba(255, 255, 255, 0.14)',
            tileStart: '#17171C', tileEnd: '#121216', tileStroke: 'rgba(255, 255, 255, 0.14)', tileInk: '#F4F4F5',
          };
      const cjkFont = '"PingFang SC", "Hiragino Sans", "Pretendard", "Noto Sans CJK SC", "Inter", sans-serif';
      const gradient = ctx.createLinearGradient(0, 0, 1080, canvas.height);
      gradient.addColorStop(0, palette.bgStart); gradient.addColorStop(1, palette.bgEnd);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1080, canvas.height);
      const customHeaderTitle = document.querySelector('[data-poster-title-input]')?.value?.trim() || document.querySelector('[data-share-modal-title]')?.textContent?.trim();
      const rawOwnerName = (document.querySelector('.np-desktop-name')?.textContent?.trim() || '');
      const headerTitle = customHeaderTitle || (rawOwnerName + ${cfgJs(config, 'TP_CFG.i18nStrings?.tasteBoardSuffix || ""', config.i18nStrings.tasteBoardSuffix)});
      const posterHandle = (
        document.querySelector('[data-poster-studio]')?.getAttribute('data-poster-handle') ||
        document.querySelector('[data-study-handle]')?.getAttribute('data-study-handle') ||
        (location.pathname.match(/^\\/@([^/]+)/)?.[1] || '')
      ).replace(/^@+/, '');
      const watermarkSignature = posterHandle ? 'touched.page/@' + posterHandle : 'touched.page';
      ctx.fillStyle = palette.ink;
      ctx.font = 'bold 42px ' + cjkFont;
      ctx.fillText(headerTitle, 64, 96);
      ctx.fillStyle = palette.muted; ctx.font = '500 24px ' + cjkFont;
      ctx.fillText(watermarkSignature, 64, 142);
      ctx.strokeStyle = palette.rule;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(64, 178); ctx.lineTo(1016, 178); ctx.stroke();
      // Anonymous CORS loading keeps the export canvas untainted; blocked covers get a title tile.
      const nsfwCanvasFilter = 'blur(18px) saturate(0.75) brightness(0.78)';
      const canBlurCover = 'filter' in ctx;
      if (canBlurCover) ctx.filter = nsfwCanvasFilter;
      const canDrawBlurredCover = canBlurCover && ctx.filter === nsfwCanvasFilter;
      if (canBlurCover) ctx.filter = 'none';
      async function loadCover(src, isNsfw) {
        if (!src || (isNsfw && isPosterProxyUrl(src))) return null;
        let resolvedSrc = src || '';
        if (!isNsfw && !resolvedSrc.startsWith('data:') && typeof window.__TOUCHED_EXT_FETCH_IMAGE__ === 'function') {
          try {
            const dataUrl = await window.__TOUCHED_EXT_FETCH_IMAGE__(resolvedSrc);
            if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) resolvedSrc = dataUrl;
          } catch (error) { console.warn('[touched.page] Fallback:', error); }
        }
        const attempt = (url) => new Promise((resolve) => {
          const image = new Image();
          if (!resolvedSrc.startsWith('data:')) {
            image.crossOrigin = 'anonymous';
            image.referrerPolicy = 'no-referrer';
          }
          const timeout = setTimeout(() => resolve(null), 2500);
          image.onload = () => { clearTimeout(timeout); resolve(image); };
          image.onerror = () => { clearTimeout(timeout); resolve(null); };
          image.src = url;
        });
        const direct = await attempt(resolvedSrc);
        if (direct || isNsfw) return direct;
        if (/^https?:/.test(resolvedSrc)) return attempt('/api/proxy/image?url=' + encodeURIComponent(resolvedSrc));
        return null;
      }
      const covers = await Promise.all(groups.map(group => Promise.all(group.map(img => loadCover(img.src, img.isNsfw)))));
      rows.forEach((r, index) => {
        const trimmedLabel = String(r.label || '').trim();
        const isSingleAscii = /^[A-Za-z0-9]$/.test(trimmedLabel);
        ctx.font = (isSingleAscii ? '800 26px ' : 'bold 24px ') + cjkFont;
        const pillW = Math.max(88, Math.ceil(ctx.measureText(r.label).width) + 44);
        ctx.fillStyle = r.color;
        ctx.beginPath(); ctx.roundRect(64, r.y, pillW, 44, 10); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(r.label, 64 + pillW / 2, r.y + 23);
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'start';
        ctx.strokeStyle = palette.rule;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(64 + pillW + 20, r.y + 22); ctx.lineTo(968, r.y + 22); ctx.stroke();
        ctx.fillStyle = palette.muted;
        ctx.font = '600 22px ' + cjkFont;
        ctx.textAlign = 'right';
        ctx.fillText(String(groups[index].length), 1016, r.y + 30);
        ctx.textAlign = 'start';
        groups[index].forEach((img, col) => {
          const x = 64 + (col % 4) * 246, y = r.y + 62 + Math.floor(col / 4) * 418, cover = covers[index][col];
          const blur = img.isNsfw && posterNsfwMode === 'blur';
          ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, 214, 321, 14); ctx.clip();
          ctx.fillStyle = palette.cardBg; ctx.fillRect(x, y, 214, 321);
          if (cover && (!blur || canDrawBlurredCover)) {
            const scale = Math.max(214 / cover.width, 321 / cover.height);
            if (blur) ctx.filter = nsfwCanvasFilter;
            ctx.drawImage(cover, x + (214 - cover.width * scale) / 2, y + (321 - cover.height * scale) / 2, cover.width * scale, cover.height * scale);
            if (blur) ctx.filter = 'none';
          } else {
            const tileGrad = ctx.createLinearGradient(x, y, x, y + 321);
            tileGrad.addColorStop(0, palette.tileStart);
            tileGrad.addColorStop(1, palette.tileEnd);
            ctx.fillStyle = tileGrad;
            ctx.fillRect(x, y, 214, 321);
            ctx.strokeStyle = palette.tileStroke;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 12, y + 12, 190, 297);
            ctx.fillStyle = r.color;
            ctx.fillRect(x + 12, y + 12, 190, 5);
            const cleanAlt = (img.alt || 'TOUCHED').replace(/\\s*(?:封面|Cover|カバー|표지)$/i, '').replace(/\\s*\\([^)]*\\)\\s*$/, '').trim() || 'TOUCHED';
            ctx.fillStyle = palette.tileInk;
            ctx.font = 'bold 26px ' + cjkFont;
            ctx.textAlign = 'center';
            const lines = [];
            let curLine = '';
            for (const ch of Array.from(cleanAlt)) {
              if (ctx.measureText(curLine + ch).width > 164 && curLine) {
                lines.push(curLine);
                curLine = ch;
                if (lines.length === 2) break;
              } else {
                curLine += ch;
              }
            }
            if (curLine && lines.length < 3) lines.push(curLine);
            const startY = y + 148 - ((lines.length - 1) * 18);
            lines.forEach((ln, lIdx) => {
              ctx.fillText(ln, x + 107, startY + lIdx * 34, 170);
            });
            ctx.fillStyle = '#94A3B8';
            ctx.font = '12px monospace';
            ctx.fillText('TOUCHED.PAGE', x + 107, y + 292);
            ctx.textAlign = 'start';
          }
          if (blur) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.roundRect(x + 58, y + 142, 98, 37, 18); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#F8FAFC'; ctx.font = 'bold 18px monospace';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('NSFW', x + 107, y + 160.5);
          }
          ctx.restore();
          ctx.strokeStyle = palette.cardBorder;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(x, y, 214, 321, 14); ctx.stroke();
          const cleanTitle = (img.alt || '').replace(/\\s*(?:封面|Cover|カバー|표지)$/i, '').replace(/\\s*\\([^)]*\\)\\s*$/, '').trim() || img.alt || '';
          ctx.fillStyle = palette.ink;
          ctx.font = '600 24px ' + cjkFont;
          const tokens = cleanTitle.match(/[A-Za-z0-9'’:.-]+|\\s+|./g) || [];
          let line1 = '', line2 = '', idx = 0;
          while (idx < tokens.length) {
            const next = line1 + tokens[idx];
            if (ctx.measureText(next.trim()).width <= 210) {
              line1 = next;
              idx++;
            } else if (!line1.trim()) {
              for (const ch of Array.from(tokens[idx])) {
                if (ctx.measureText(line1 + ch).width <= 210) line1 += ch;
                else break;
              }
              idx++;
              break;
            } else {
              break;
            }
          }
          while (idx < tokens.length && /^\\s+$/.test(tokens[idx])) idx++;
          while (idx < tokens.length) {
            const next = line2 + tokens[idx];
            if (ctx.measureText(next.trim()).width <= 210) {
              line2 = next;
              idx++;
            } else {
              for (const ch of Array.from(tokens[idx])) {
                if (ctx.measureText((line2 + ch).trim()).width <= 190) line2 += ch;
                else break;
              }
              line2 = line2.trimEnd() + '…';
              idx = tokens.length;
              break;
            }
          }
          ctx.fillText(line1.trim(), x + 2, y + 354);
          if (line2.trim()) ctx.fillText(line2.trim(), x + 2, y + 386);
        });
      });
      const footerY = canvas.height - 68;
      ctx.strokeStyle = palette.rule;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(64, footerY); ctx.lineTo(1016, footerY); ctx.stroke();
      ctx.fillStyle = palette.watermark;
      ctx.font = '500 20px ' + cjkFont;
      ctx.textAlign = 'right';
      ctx.fillText(watermarkSignature, 1016, footerY + 40);
      ctx.textAlign = 'start';
      const link = document.createElement('a');
      link.download = 'touched-page-' + (posterHandle || 'tier-wall') + '-tier-wall.png';
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link); link.click(); link.remove();
      dlBtn.textContent = ${cfgJs(config, 'TP_CFG.i18nStrings?.posterExported || ""', config.i18nStrings.posterExported)};
      } catch (error) { console.warn('[touched.page] Poster export failed:', error); dlBtn.textContent = previousLabel; }
      finally { dlBtn.disabled = false; }
    });
`,
  };
}
