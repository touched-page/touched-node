import { proxyImageUrl } from '../i18n.js';
import { URL_MAX } from '../utils/limits.js';
import { ADULT_WORK_NAMESPACES } from '../utils/nsfw.js';

export function renderWorkEditBackdropPickerScript(): string {
  return `    (() => {
      const proxyBackdropUrl = ${proxyImageUrl.toString()};
      const adultNamespaces = new Set(${JSON.stringify(ADULT_WORK_NAMESPACES)});
      const maxBackdropUrlLen = ${URL_MAX};

      const sanitizeHttpsUrl = (raw) => {
        const trimmed = String(raw ?? '').trim();
        if (!trimmed || trimmed.length > maxBackdropUrlLen || /^data:image\\//i.test(trimmed)) return '';
        if (typeof URL.canParse === 'function' && !URL.canParse(trimmed)) return '';
        try {
          const parsed = new URL(trimmed);
          if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return '';
          return trimmed;
        } catch (error) {
          console.warn('[touched.page] Ignored invalid source backdrop URL:', error);
          return '';
        }
      };

      const getNsfwState = () => {
        const form = document.querySelector('[data-work-edit-form]');
        const globalNsfw = form?.getAttribute('data-work-is-nsfw') === 'true';
        const customSel = document.querySelector('[data-edit-custom-nsfw]');
        const customVal = customSel ? String(customSel.value || '') : '';
        const legacyCheck = Boolean(document.querySelector('[data-edit-is-nsfw]')?.checked);
        const effectiveNsfw = legacyCheck || customVal === 'true' || (globalNsfw && customVal !== 'false');
        const viewerMode = document.documentElement.getAttribute('data-nsfw-mode') || 'blur';
        return {
          globalNsfw,
          effectiveNsfw,
          baseNsfw: globalNsfw || effectiveNsfw,
          blurWhenNsfw: viewerMode !== 'show',
        };
      };

      const isCardSourceNsfw = (card) =>
        card.getAttribute('data-backdrop-source-nsfw') === 'true' ||
        card.getAttribute('data-backdrop-adult-ns') === 'true' ||
        adultNamespaces.has(String(card.getAttribute('data-backdrop-source-ns') || '').toLowerCase());

      const collectNsfwSourceBackdropUrls = () => {
        const urls = new Set();
        document.querySelectorAll('[data-work-sources-list] .pn-edit-source-row').forEach((row) => {
          const url = sanitizeHttpsUrl(row.getAttribute('data-source-backdrop-url'));
          if (!url) return;
          const ns = String(row.getAttribute('data-source-ns') || '').toLowerCase();
          if (row.getAttribute('data-source-nsfw') === 'true' || row.getAttribute('data-source-adult') === 'true' || adultNamespaces.has(ns)) {
            urls.add(url);
          }
        });
        document.querySelectorAll('[data-work-backdrop-picker] [data-backdrop-picker-option]').forEach((card) => {
          const url = sanitizeHttpsUrl(card.getAttribute('data-backdrop-url'));
          if (url && isCardSourceNsfw(card)) urls.add(url);
        });
        return urls;
      };

      const applyCardNsfwState = (card, nsfwState) => {
        const cardNsfw = nsfwState.baseNsfw || isCardSourceNsfw(card);
        const cardBlurred = cardNsfw && nsfwState.blurWhenNsfw;
        const rawUrl = card.getAttribute('data-backdrop-url') || '';
        const thumb = card.querySelector('[data-backdrop-pick-thumb]');
        const img = card.querySelector('img');
        if (thumb) thumb.classList.toggle('is-nsfw-blurred', cardBlurred);
        if (img && rawUrl) {
          if (cardNsfw) {
            img.setAttribute('data-no-proxy', '1');
            img.setAttribute('data-nsfw-img', '1');
          } else {
            img.removeAttribute('data-no-proxy');
            img.removeAttribute('data-nsfw-img');
          }
          const nextSrc = cardNsfw ? rawUrl : proxyBackdropUrl(rawUrl);
          if (img.getAttribute('src') !== nextSrc) {
            img.removeAttribute('data-tp-fallback');
            img.removeAttribute('data-tp-proxied');
            img.setAttribute('src', nextSrc);
          }
        }
      };

      const syncBackdropPickerSelection = (backdropIn = document.querySelector('[data-edit-backdrop-input]')) => {
        if (!backdropIn) return;
        const nsfwState = getNsfwState();
        const picker = document.querySelector('[data-work-backdrop-picker]');
        if (!picker) return;
        const activeUrl = (backdropIn.value || '').trim() || (backdropIn.getAttribute('data-default-value') || '').trim();
        picker.querySelectorAll('[data-backdrop-picker-option]').forEach((card) => {
          const url = card.getAttribute('data-backdrop-url') || '';
          const selected = Boolean(activeUrl && url === activeUrl);
          card.classList.toggle('is-selected', selected);
          card.setAttribute('aria-pressed', selected ? 'true' : 'false');
          applyCardNsfwState(card, nsfwState);
        });
      };

      const rebuildBackdropPickerFromSources = (section = document.querySelector('[data-work-sources-section]')) => {
        if (!section) return;
        const backdropIn = document.querySelector('[data-edit-backdrop-input]');
        const field = backdropIn ? backdropIn.closest('.pn-edit-field') : null;
        if (!backdropIn || !field) return;

        const nsfwState = getNsfwState();
        const rows = Array.from(section.querySelectorAll('[data-work-sources-list] .pn-edit-source-row'));
        const byUrl = new Map();
        rows.forEach((row) => {
          const url = sanitizeHttpsUrl(row.getAttribute('data-source-backdrop-url'));
          if (!url) return;
          const ns = String(row.getAttribute('data-source-ns') || '').toLowerCase() || 'web';
          const adult = row.getAttribute('data-source-adult') === 'true' || adultNamespaces.has(ns);
          const nsfw = adult || row.getAttribute('data-source-nsfw') === 'true';
          const existing = byUrl.get(url);
          if (existing) {
            if (adult) existing.adult = true;
            if (nsfw) existing.nsfw = true;
            return;
          }
          const name = row.getAttribute('data-source-name') || row.querySelector('.pn-edit-source-name')?.textContent?.trim() || ns;
          const badgeSvg = row.querySelector('.pn-source-pill svg');
          byUrl.set(url, {
            url,
            id: row.getAttribute('data-source-ref-id') || '',
            ns,
            name,
            adult,
            nsfw,
            pending: row.getAttribute('data-source-pending') === 'true',
            badgeSvg: badgeSvg ? badgeSvg.cloneNode(true) : null,
          });
        });

        const allItems = Array.from(byUrl.values());
        const items = nsfwState.effectiveNsfw ? allItems : allItems.filter((item) => !item.nsfw);
        const existingPicker = field.querySelector('[data-work-backdrop-picker]');
        const defaultVal = sanitizeHttpsUrl(backdropIn.getAttribute('data-default-value'));
        const hasPendingAlt = items.length === 1 && items[0].pending && items[0].url !== defaultVal;
        if (items.length < 2 && !hasPendingAlt) {
          if (existingPicker) existingPicker.remove();
          return;
        }

        const labelText =
          existingPicker?.getAttribute('data-backdrop-picker-label') ||
          section.getAttribute('data-backdrop-picker-label') ||
          'Source backdrops';
        const ariaTpl =
          existingPicker?.getAttribute('data-backdrop-picker-aria-tpl') ||
          section.getAttribute('data-backdrop-picker-aria-tpl') ||
          'Use {source} backdrop';
        const activeUrl = (backdropIn.value || '').trim() || defaultVal;

        let picker = existingPicker;
        if (!picker) {
          picker = document.createElement('div');
          picker.className = 'pn-cover-picker pn-backdrop-picker';
          picker.setAttribute('data-work-backdrop-picker', '');
          picker.setAttribute('data-backdrop-picker-label', labelText);
          picker.setAttribute('data-backdrop-picker-aria-tpl', ariaTpl);
          picker.setAttribute('role', 'group');
          picker.setAttribute('aria-labelledby', 'pn-backdrop-picker-label');
          const lbl = document.createElement('span');
          lbl.id = 'pn-backdrop-picker-label';
          lbl.className = 'pn-cover-picker-label';
          lbl.textContent = labelText;
          const rowEl = document.createElement('div');
          rowEl.className = 'pn-cover-picker-row';
          rowEl.setAttribute('data-backdrop-picker-row', '');
          picker.append(lbl, rowEl);
          const inputWrap = field.querySelector('.pn-edit-input-with-reset');
          if (inputWrap) inputWrap.insertAdjacentElement('afterend', picker);
          else field.appendChild(picker);
        }

        const rowEl = picker.querySelector('[data-backdrop-picker-row]');
        if (!rowEl) return;
        rowEl.innerHTML = '';
        items.forEach((item) => {
          const selected = Boolean(activeUrl && item.url === activeUrl);
          const cardNsfw = nsfwState.baseNsfw || item.nsfw;
          const cardBlurred = cardNsfw && nsfwState.blurWhenNsfw;

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = selected
            ? 'pn-cover-pick-card pn-backdrop-pick-card is-selected'
            : 'pn-cover-pick-card pn-backdrop-pick-card';
          btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
          btn.setAttribute('data-backdrop-picker-option', '');
          btn.setAttribute('data-backdrop-url', item.url);
          btn.setAttribute('data-backdrop-source-id', item.id);
          btn.setAttribute('data-backdrop-source-ns', item.ns);
          btn.setAttribute('data-backdrop-source-name', item.name);
          btn.setAttribute('data-backdrop-adult-ns', item.adult ? 'true' : 'false');
          btn.setAttribute('data-backdrop-source-nsfw', item.nsfw ? 'true' : 'false');
          if (defaultVal && defaultVal === item.url) btn.setAttribute('data-backdrop-default', 'true');
          const ariaLabel = ariaTpl.replace('{source}', item.name);
          btn.title = ariaLabel;
          btn.setAttribute('aria-label', ariaLabel);

          const thumb = document.createElement('span');
          thumb.className = cardBlurred ? 'pn-cover-pick-thumb is-nsfw-blurred' : 'pn-cover-pick-thumb';
          thumb.setAttribute('data-backdrop-pick-thumb', '');
          const img = document.createElement('img');
          img.setAttribute('referrerpolicy', 'no-referrer');
          img.setAttribute('loading', 'lazy');
          img.alt = '';
          if (cardNsfw) {
            img.setAttribute('data-no-proxy', '1');
            img.setAttribute('data-nsfw-img', '1');
          }
          img.setAttribute('src', cardNsfw ? item.url : proxyBackdropUrl(item.url));
          thumb.appendChild(img);

          const badgeWrap = document.createElement('span');
          badgeWrap.className = 'pn-cover-pick-badge';
          badgeWrap.setAttribute('aria-hidden', 'true');
          if (item.badgeSvg) {
            item.badgeSvg.setAttribute('width', '16');
            item.badgeSvg.setAttribute('height', '16');
            item.badgeSvg.setAttribute('class', 'pn-cover-pick-badge-svg');
            item.badgeSvg.setAttribute('aria-hidden', 'true');
            badgeWrap.appendChild(item.badgeSvg);
          }

          btn.append(thumb, badgeWrap);
          rowEl.appendChild(btn);
        });
      };

      const clearUnprotectedNsfwBackdrop = () => {
        const backdropIn = document.querySelector('[data-edit-backdrop-input]');
        if (!backdropIn) return;
        const nsfwState = getNsfwState();
        if (nsfwState.effectiveNsfw) return;
        const currentVal = (backdropIn.value || '').trim();
        if (!currentVal) return;
        const pickedUrl = backdropIn.getAttribute('data-picked-nsfw-source-url') || '';
        const nsfwUrls = collectNsfwSourceBackdropUrls();
        if (currentVal === pickedUrl || nsfwUrls.has(currentVal)) {
          backdropIn.value = '';
          backdropIn.removeAttribute('data-picked-nsfw-source-url');
        }
      };

      document.addEventListener('click', (e) => {
        const card = e.target && e.target.closest ? e.target.closest('[data-backdrop-picker-option]') : null;
        if (card) {
          e.preventDefault();
          const url = card.getAttribute('data-backdrop-url') || '';
          const backdropIn = document.querySelector('[data-edit-backdrop-input]');
          if (!backdropIn || !url) return;
          const nsfwState = getNsfwState();
          const sourceNsfw = isCardSourceNsfw(card);
          if (sourceNsfw && !nsfwState.effectiveNsfw) return;
          if (sourceNsfw) backdropIn.setAttribute('data-picked-nsfw-source-url', url);
          else backdropIn.removeAttribute('data-picked-nsfw-source-url');
          backdropIn.value = url;
          backdropIn.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }
        const discardBtn = e.target && e.target.closest ? e.target.closest('[data-confirm-discard]') : null;
        if (discardBtn) {
          queueMicrotask(() => {
            const backdropIn = document.querySelector('[data-edit-backdrop-input]');
            if (backdropIn) backdropIn.removeAttribute('data-picked-nsfw-source-url');
            rebuildBackdropPickerFromSources();
            syncBackdropPickerSelection();
          });
        }
      });

      document.addEventListener('change', (e) => {
        if (e.target && e.target.matches && e.target.matches('[data-edit-custom-nsfw], [data-edit-is-nsfw]')) {
          clearUnprotectedNsfwBackdrop();
          rebuildBackdropPickerFromSources();
          syncBackdropPickerSelection();
        }
      }, true);

      document.addEventListener('input', (e) => {
        if (e.target && e.target.matches && e.target.matches('[data-edit-backdrop-input]')) {
          const pickedUrl = e.target.getAttribute('data-picked-nsfw-source-url') || '';
          if (pickedUrl && (e.target.value || '').trim() !== pickedUrl) {
            e.target.removeAttribute('data-picked-nsfw-source-url');
          }
          syncBackdropPickerSelection(e.target);
        }
      });

      document.addEventListener('change', (e) => {
        if (e.target && e.target.matches && e.target.matches('[data-edit-backdrop-input]')) {
          syncBackdropPickerSelection(e.target);
        }
      });

      document.addEventListener('tp:work-sources-changed', (e) => {
        rebuildBackdropPickerFromSources(e.detail && e.detail.section);
      });

      syncBackdropPickerSelection();
    })();
`;
}
