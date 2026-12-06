import type { ClientScriptParts } from './index.js';

/**
 * Shared client helper for namespace-deduplicated circular source pills
 * and the portaled glass Popover that lists multiple bound editions of one site.
 */
export function renderSourcePopoverScript(): ClientScriptParts {
  return {
    setup: `    const TP_SOURCE_EXT_ICON_SVG = '<svg class="tp-source-edition-ext" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';
    const safeSourcePopoverHref = (raw) => {
      const s = String(raw || '').trim();
      if (!s || s.length > 2048 || /[\\s\\u0000-\\u001f\\u007f]/.test(s) || !/^https?:\\/\\//i.test(s)) return '';
      try {
        const u = new URL(s);
        return (u.protocol === 'http:' || u.protocol === 'https:') && !u.username && !u.password ? u.href : '';
      } catch (error) {
        console.warn('[touched.page] Invalid source popover URL skipped:', error);
        return '';
      }
    };
    const renderGroupedSourcePillsClient = (sources, extraClass, srcNamesMap) => {
      const esc = typeof escapeBadgeAttr === 'function'
        ? escapeBadgeAttr
        : (val) => String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const list = Array.isArray(sources) ? sources : [];
      const srcNames = srcNamesMap && typeof srcNamesMap === 'object' ? srcNamesMap : {};
      const groups = new Map();
      for (const raw of list) {
        if (!raw) continue;
        const ns = String(raw.ns || raw.namespace || String(raw.label || '').split(':')[0] || 'web').trim().toLowerCase() || 'web';
        const extId = String(raw.externalId || (String(raw.label || '').includes(':') ? String(raw.label).split(':').slice(1).join(':') : '') || '').trim();
        const href = safeSourcePopoverHref(raw.url || raw.canonicalUrl);
        if (!href) continue;
        const name = String(raw.name || srcNames[ns] || raw.label || ns).trim() || ns;
        const title = String(raw.title || raw.extractedTitle || '').trim() || extId || name;
        const yearNum = Number(raw.year ?? raw.extractedReleaseYear ?? 0);
        const year = Number.isInteger(yearNum) && yearNum >= 1800 && yearNum <= 2200 ? yearNum : undefined;
        const entry = { ns, externalId: extId, label: raw.label || (ns + ':' + extId), url: href, name, badge: raw.badge, iconHtml: raw.iconHtml, verified: raw.verified, pending: Boolean(raw.pending || raw.isPendingConsensus), pendingLabel: String(raw.pendingLabel || ''), title, ...(year ? { year } : {}) };
        const dedupKey = extId + '::' + href;
        const existing = groups.get(ns);
        if (existing) {
          if (!existing.seen.has(dedupKey)) {
            existing.seen.add(dedupKey);
            existing.items.push(entry);
          }
        } else {
          groups.set(ns, { ns, name, badge: raw.badge, iconHtml: raw.iconHtml, verified: raw.verified !== false, items: [entry], seen: new Set([dedupKey]) });
        }
      }
      const clsSuffix = extraClass ? (' ' + esc(extraClass)) : '';
      const out = [];
      groups.forEach((group) => {
        const iconHtml = group.iconHtml || (typeof renderSourceBadgeSvgClient === 'function' ? renderSourceBadgeSvgClient(group.badge) : '');
        const verAttr = group.verified === false ? 'false' : 'true';
        if (group.items.length === 1) {
          const item = group.items[0];
          const baseTooltip = item.externalId ? (group.name + ' · ' + item.externalId) : group.name;
          const tooltip = item.pending && item.pendingLabel ? (baseTooltip + ' (' + item.pendingLabel + ')') : baseTooltip;
          const pendAttr = item.pending ? ' data-source-pending="true"' : '';
          out.push(
            '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only' + clsSuffix + '" data-source-ns="' + esc(group.ns) + '" data-source-namespace="' + esc(group.ns) + '" data-source-id="' + esc(item.externalId) + '" data-source-verified="' + verAttr + '"' + pendAttr + ' title="' + esc(tooltip) + '" aria-label="' + esc(tooltip) + '">' + iconHtml + '<span class="sr-only">' + esc(item.label) + '</span></a>',
          );
          return;
        }
        const allPending = group.items.every((item) => item.pending);
        const firstPendingLabel = group.items.find((item) => item.pendingLabel)?.pendingLabel || '';
        const baseTooltip = group.name + ' (' + group.items.length + ')';
        const tooltip = allPending && firstPendingLabel ? (baseTooltip + ' (' + firstPendingLabel + ')') : baseTooltip;
        const popItems = group.items.map((item) => ({
          title: item.title || item.externalId,
          externalId: item.externalId,
          ...(item.year ? { year: item.year } : {}),
          ...(item.pending ? { pending: true, ...(item.pendingLabel ? { pendingLabel: item.pendingLabel } : {}) } : {}),
          url: item.url,
        }));
        const pendAttr = allPending ? ' data-source-pending="true"' : '';
        out.push(
          '<button type="button" class="pn-source-pill pn-source-icon-only tp-source-group-trigger' + clsSuffix + '" data-source-ns="' + esc(group.ns) + '" data-source-namespace="' + esc(group.ns) + '" data-source-verified="' + verAttr + '"' + pendAttr + ' data-source-group-count="' + group.items.length + '" data-source-group-name="' + esc(group.name) + '" data-source-group-items="' + esc(JSON.stringify(popItems)) + '" aria-haspopup="menu" aria-expanded="false" title="' + esc(tooltip) + '" aria-label="' + esc(tooltip) + '">' + iconHtml + '<span class="sr-only">' + esc(tooltip) + '</span></button>',
        );
      });
      return out.join('');
    };

    let tpSourcePopoverEl = null;
    let tpSourcePopoverTrigger = null;
    const ensureSourcePopoverEl = () => {
      if (tpSourcePopoverEl && tpSourcePopoverEl.isConnected) return tpSourcePopoverEl;
      let el = document.getElementById('tp-source-editions-popover');
      if (!el) {
        el = document.createElement('div');
        el.id = 'tp-source-editions-popover';
        el.className = 'tp-glass-popover tp-source-editions-popover';
        el.setAttribute('role', 'menu');
        el.setAttribute('data-source-editions-popover', '');
        el.hidden = true;
        document.body.appendChild(el);
      }
      tpSourcePopoverEl = el;
      return el;
    };
    const closeSourceEditionsPopover = (restoreFocus) => {
      const prev = tpSourcePopoverTrigger;
      if (tpSourcePopoverEl) {
        tpSourcePopoverEl.hidden = true;
        tpSourcePopoverEl.classList.remove('is-open');
      }
      if (prev) {
        prev.setAttribute('aria-expanded', 'false');
        prev.classList.remove('is-open');
        if (restoreFocus && prev.isConnected && typeof prev.focus === 'function') prev.focus();
      }
      tpSourcePopoverTrigger = null;
    };
    const positionSourceEditionsPopover = (trigger, pop) => {
      if (!trigger || !pop || typeof trigger.getBoundingClientRect !== 'function') return;
      const rect = trigger.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 700;
      const margin = 12;
      const dockReserve = vw <= 768 ? 72 : 16;
      const popW = Math.min(pop.offsetWidth || 264, vw - margin * 2);
      const popH = pop.offsetHeight || 160;
      let left = rect.left + rect.width / 2 - popW / 2;
      left = Math.max(margin, Math.min(vw - popW - margin, left));
      let top = rect.bottom + 8;
      if (top + popH > vh - dockReserve && rect.top - popH - 8 >= margin) {
        top = rect.top - popH - 8;
      } else if (top + popH > vh - dockReserve) {
        top = Math.max(margin, vh - dockReserve - popH);
      }
      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(top) + 'px';
    };
    const openSourceEditionsPopover = (trigger) => {
      const rawJson = trigger.getAttribute('data-source-group-items') || '';
      let items = [];
      try { items = JSON.parse(rawJson); } catch (error) { console.warn('[touched.page] Source editions JSON parse failed:', error); return; }
      const validItems = Array.isArray(items)
        ? items.filter((item) => item && safeSourcePopoverHref(item.url))
        : [];
      if (!validItems.length) return;
      if (typeof closeRegisteredPopovers === 'function') closeRegisteredPopovers('source-editions', false);
      const pop = ensureSourcePopoverEl();
      const groupName = trigger.getAttribute('data-source-group-name') || trigger.getAttribute('data-source-ns') || '';
      const iconSvg = trigger.querySelector('svg');
      const head = document.createElement('div');
      head.className = 'tp-source-popover-head';
      const headLeft = document.createElement('span');
      headLeft.className = 'tp-source-popover-brand';
      if (iconSvg) {
        const clonedSvg = iconSvg.cloneNode(true);
        clonedSvg.setAttribute('width', '18');
        clonedSvg.setAttribute('height', '18');
        clonedSvg.setAttribute('class', 'tp-source-popover-brand-icon');
        headLeft.appendChild(clonedSvg);
      }
      const titleSpan = document.createElement('span');
      titleSpan.className = 'tp-source-popover-title';
      titleSpan.textContent = groupName;
      headLeft.appendChild(titleSpan);
      const countSpan = document.createElement('span');
      countSpan.className = 'tp-source-popover-count';
      countSpan.textContent = String(validItems.length);
      head.append(headLeft, countSpan);

      const listEl = document.createElement('div');
      listEl.className = 'tp-source-popover-list';
      validItems.forEach((item) => {
        const href = safeSourcePopoverHref(item.url);
        if (!href) return;
        const a = document.createElement('a');
        a.className = 'tp-source-edition-row';
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('role', 'menuitem');
        const copy = document.createElement('span');
        copy.className = 'tp-source-edition-copy';
        const mainText = String(item.title || item.externalId || '').trim() || href;
        const titleEl = document.createElement('span');
        titleEl.className = 'tp-source-edition-title';
        titleEl.textContent = mainText;
        copy.appendChild(titleEl);
        const extId = String(item.externalId || '').trim();
        const yearStr = Number(item.year) > 0 ? String(item.year) : '';
        const pendingStr = item.pending && item.pendingLabel ? String(item.pendingLabel) : '';
        const metaParts = [yearStr, extId && extId !== mainText ? extId : '', pendingStr].filter(Boolean);
        if (metaParts.length) {
          const metaEl = document.createElement('span');
          metaEl.className = 'tp-source-edition-meta';
          metaEl.textContent = metaParts.join(' · ');
          copy.appendChild(metaEl);
        }
        a.appendChild(copy);
        a.insertAdjacentHTML('beforeend', TP_SOURCE_EXT_ICON_SVG);
        listEl.appendChild(a);
      });
      pop.replaceChildren(head, listEl);
      pop.hidden = false;
      pop.classList.add('is-open');
      if (tpSourcePopoverTrigger && tpSourcePopoverTrigger !== trigger) {
        tpSourcePopoverTrigger.setAttribute('aria-expanded', 'false');
        tpSourcePopoverTrigger.classList.remove('is-open');
      }
      tpSourcePopoverTrigger = trigger;
      trigger.setAttribute('aria-expanded', 'true');
      trigger.classList.add('is-open');
      positionSourceEditionsPopover(trigger, pop);
    };
    if (typeof registerDismissiblePopover === 'function') {
      registerDismissiblePopover({
        id: 'source-editions',
        isOpen: () => Boolean(tpSourcePopoverEl && !tpSourcePopoverEl.hidden),
        contains: (target) => Boolean(
          (tpSourcePopoverEl && tpSourcePopoverEl.contains(target)) ||
          (tpSourcePopoverTrigger && tpSourcePopoverTrigger.contains(target)),
        ),
        getTrigger: () => tpSourcePopoverTrigger,
        close: (restoreFocus) => closeSourceEditionsPopover(restoreFocus),
      });
    }
    if (typeof window !== 'undefined') {
      window.__tpCloseSourceEditionsPopover = () => closeSourceEditionsPopover(false);
    }
`,
    clicks: {
      sourcePopover: `      const sourceGroupBtn = e.target.closest('[data-source-group-items]');
      if (sourceGroupBtn) {
        e.preventDefault();
        if (tpSourcePopoverTrigger === sourceGroupBtn && tpSourcePopoverEl && !tpSourcePopoverEl.hidden) {
          closeSourceEditionsPopover(true);
        } else {
          openSourceEditionsPopover(sourceGroupBtn);
        }
        return;
      }
      if (e.target.closest('.tp-source-edition-row')) {
        closeSourceEditionsPopover(false);
      }
`,
    },
    after: `    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', (ev) => {
        if (!tpSourcePopoverEl || tpSourcePopoverEl.hidden) return;
        if (ev && ev.target && tpSourcePopoverEl.contains(ev.target)) return;
        closeSourceEditionsPopover(false);
      }, { passive: true, capture: true });
      window.addEventListener('popstate', () => closeSourceEditionsPopover(false));
    }
`,
  };
}
