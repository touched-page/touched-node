import { proxyImageUrl } from '../i18n.js';
import { URL_MAX } from '../utils/limits.js';
import { ADULT_WORK_NAMESPACES } from '../utils/nsfw.js';

export function renderWorkEditCoverPickerScript(): string {
  return `    (() => {
      const proxyCoverUrl = ${proxyImageUrl.toString()};
      const adultNamespaces = new Set(${JSON.stringify(ADULT_WORK_NAMESPACES)});
      const maxCoverUrlLen = ${URL_MAX};

      const sanitizeHttpsUrl = (raw) => {
        const trimmed = String(raw ?? '').trim();
        if (!trimmed || trimmed.length > maxCoverUrlLen || /^data:image\\//i.test(trimmed)) return '';
        if (typeof URL.canParse === 'function' && !URL.canParse(trimmed)) return '';
        try {
          const parsed = new URL(trimmed);
          if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return '';
          return trimmed;
        } catch (error) {
          console.warn('[touched.page] Ignored invalid source cover URL:', error);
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
        card.getAttribute('data-cover-source-nsfw') === 'true' ||
        card.getAttribute('data-cover-adult-ns') === 'true' ||
        adultNamespaces.has(String(card.getAttribute('data-cover-source-ns') || '').toLowerCase());

      const collectNsfwSourceCoverUrls = () => {
        const urls = new Set();
        document.querySelectorAll('[data-work-sources-list] .pn-edit-source-row').forEach((row) => {
          const url = sanitizeHttpsUrl(row.getAttribute('data-source-cover-url'));
          if (!url) return;
          const ns = String(row.getAttribute('data-source-ns') || '').toLowerCase();
          if (row.getAttribute('data-source-nsfw') === 'true' || row.getAttribute('data-source-adult') === 'true' || adultNamespaces.has(ns)) {
            urls.add(url);
          }
        });
        document.querySelectorAll('[data-work-cover-picker] [data-cover-picker-option]').forEach((card) => {
          const url = sanitizeHttpsUrl(card.getAttribute('data-cover-url'));
          if (url && isCardSourceNsfw(card)) urls.add(url);
        });
        return urls;
      };

      const applyCardNsfwState = (card, nsfwState) => {
        const cardNsfw = nsfwState.baseNsfw || isCardSourceNsfw(card);
        const cardBlurred = cardNsfw && nsfwState.blurWhenNsfw;
        const rawUrl = card.getAttribute('data-cover-url') || '';
        const thumb = card.querySelector('[data-cover-pick-thumb]');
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
          const nextSrc = cardNsfw ? rawUrl : proxyCoverUrl(rawUrl);
          if (img.getAttribute('src') !== nextSrc) {
            img.removeAttribute('data-tp-fallback');
            img.removeAttribute('data-tp-proxied');
            img.setAttribute('src', nextSrc);
          }
        }
      };

      const syncPreviewNsfwProtection = (coverIn, nsfwState = getNsfwState()) => {
        if (!coverIn) return;
        const coverPreview = document.getElementById('pn-edit-cover-preview');
        if (!coverPreview) return;
        const posterWrap = coverPreview.closest('.pn-edit-poster-wrap');
        const activeUrl = (coverIn.value || '').trim() || (coverIn.getAttribute('data-default-value') || '').trim();
        const nsfwUrls = collectNsfwSourceCoverUrls();
        const sourceNsfw = Boolean(activeUrl && nsfwUrls.has(activeUrl));
        const mustAvoidProxy = nsfwState.baseNsfw || sourceNsfw;
        if (mustAvoidProxy && activeUrl) {
          coverPreview.setAttribute('data-no-proxy', '1');
          coverPreview.setAttribute('data-nsfw-img', '1');
          if (coverPreview.getAttribute('src') !== activeUrl) {
            coverPreview.removeAttribute('data-tp-fallback');
            coverPreview.removeAttribute('data-tp-proxied');
            coverPreview.setAttribute('src', activeUrl);
          }
        }
        if (posterWrap && !posterWrap.hasAttribute('data-nsfw-cover')) {
          const shouldBlurPreview = (nsfwState.effectiveNsfw || sourceNsfw) && nsfwState.blurWhenNsfw;
          posterWrap.classList.toggle('is-source-nsfw-blurred', Boolean(shouldBlurPreview));
        }
      };

      const syncCoverPickerSelection = (coverIn = document.querySelector('[data-edit-cover-input]')) => {
        if (!coverIn) return;
        const nsfwState = getNsfwState();
        const picker = document.querySelector('[data-work-cover-picker]');
        if (picker) {
          const activeUrl = (coverIn.value || '').trim() || (coverIn.getAttribute('data-default-value') || '').trim();
          picker.querySelectorAll('[data-cover-picker-option]').forEach((card) => {
            const url = card.getAttribute('data-cover-url') || '';
            const selected = Boolean(activeUrl && url === activeUrl);
            card.classList.toggle('is-selected', selected);
            card.setAttribute('aria-pressed', selected ? 'true' : 'false');
            applyCardNsfwState(card, nsfwState);
          });
        }
        syncPreviewNsfwProtection(coverIn, nsfwState);
      };

      const rebuildCoverPickerFromSources = (section = document.querySelector('[data-work-sources-section]')) => {
        if (!section) return;
        const coverIn = document.querySelector('[data-edit-cover-input]');
        const field = coverIn ? coverIn.closest('.pn-edit-field') : null;
        if (!coverIn || !field) return;

        const nsfwState = getNsfwState();
        const rows = Array.from(section.querySelectorAll('[data-work-sources-list] .pn-edit-source-row'));
        const byUrl = new Map();
        rows.forEach((row) => {
          const url = sanitizeHttpsUrl(row.getAttribute('data-source-cover-url'));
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
        const existingPicker = field.querySelector('[data-work-cover-picker]');
        const defaultVal = sanitizeHttpsUrl(coverIn.getAttribute('data-default-value'));
        const hasPendingAlt = items.length === 1 && items[0].pending && items[0].url !== defaultVal;
        if (items.length < 2 && !hasPendingAlt) {
          if (existingPicker) existingPicker.remove();
          syncPreviewNsfwProtection(coverIn, nsfwState);
          return;
        }

        const labelText =
          existingPicker?.getAttribute('data-cover-picker-label') ||
          section.getAttribute('data-cover-picker-label') ||
          'Source covers';
        const ariaTpl =
          existingPicker?.getAttribute('data-cover-picker-aria-tpl') ||
          section.getAttribute('data-cover-picker-aria-tpl') ||
          'Use {source} cover';
        const activeUrl = (coverIn.value || '').trim() || defaultVal;

        let picker = existingPicker;
        if (!picker) {
          picker = document.createElement('div');
          picker.className = 'pn-cover-picker';
          picker.setAttribute('data-work-cover-picker', '');
          picker.setAttribute('data-cover-picker-label', labelText);
          picker.setAttribute('data-cover-picker-aria-tpl', ariaTpl);
          picker.setAttribute('role', 'group');
          picker.setAttribute('aria-labelledby', 'pn-cover-picker-label');
          const lbl = document.createElement('span');
          lbl.id = 'pn-cover-picker-label';
          lbl.className = 'pn-cover-picker-label';
          lbl.textContent = labelText;
          const rowEl = document.createElement('div');
          rowEl.className = 'pn-cover-picker-row';
          rowEl.setAttribute('data-cover-picker-row', '');
          picker.append(lbl, rowEl);
          const inputWrap = field.querySelector('.pn-edit-input-with-reset');
          if (inputWrap) inputWrap.insertAdjacentElement('afterend', picker);
          else field.appendChild(picker);
        }

        const rowEl = picker.querySelector('[data-cover-picker-row]');
        if (!rowEl) return;
        rowEl.innerHTML = '';
        items.forEach((item) => {
          const selected = Boolean(activeUrl && item.url === activeUrl);
          const cardNsfw = nsfwState.baseNsfw || item.nsfw;
          const cardBlurred = cardNsfw && nsfwState.blurWhenNsfw;

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = selected ? 'pn-cover-pick-card is-selected' : 'pn-cover-pick-card';
          btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
          btn.setAttribute('data-cover-picker-option', '');
          btn.setAttribute('data-cover-url', item.url);
          btn.setAttribute('data-cover-source-id', item.id);
          btn.setAttribute('data-cover-source-ns', item.ns);
          btn.setAttribute('data-cover-source-name', item.name);
          btn.setAttribute('data-cover-adult-ns', item.adult ? 'true' : 'false');
          btn.setAttribute('data-cover-source-nsfw', item.nsfw ? 'true' : 'false');
          if (defaultVal && defaultVal === item.url) btn.setAttribute('data-cover-default', 'true');
          const ariaLabel = ariaTpl.replace('{source}', item.name);
          btn.title = ariaLabel;
          btn.setAttribute('aria-label', ariaLabel);

          const thumb = document.createElement('span');
          thumb.className = cardBlurred ? 'pn-cover-pick-thumb is-nsfw-blurred' : 'pn-cover-pick-thumb';
          thumb.setAttribute('data-cover-pick-thumb', '');
          const img = document.createElement('img');
          img.setAttribute('referrerpolicy', 'no-referrer');
          img.setAttribute('loading', 'lazy');
          img.alt = '';
          if (cardNsfw) {
            img.setAttribute('data-no-proxy', '1');
            img.setAttribute('data-nsfw-img', '1');
          }
          img.setAttribute('src', cardNsfw ? item.url : proxyCoverUrl(item.url));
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

        syncPreviewNsfwProtection(coverIn, nsfwState);
      };

      const clearUnprotectedNsfwCoverBeforePreview = () => {
        const coverIn = document.querySelector('[data-edit-cover-input]');
        if (!coverIn) return;
        const nsfwState = getNsfwState();
        if (nsfwState.effectiveNsfw) return;
        const currentVal = (coverIn.value || '').trim();
        if (!currentVal) return;
        const pickedUrl = coverIn.getAttribute('data-picked-nsfw-source-url') || '';
        const nsfwUrls = collectNsfwSourceCoverUrls();
        if (currentVal === pickedUrl || nsfwUrls.has(currentVal)) {
          coverIn.value = '';
          coverIn.removeAttribute('data-picked-nsfw-source-url');
        }
      };

      document.addEventListener('click', (e) => {
        const card = e.target && e.target.closest ? e.target.closest('[data-cover-picker-option]') : null;
        if (card) {
          e.preventDefault();
          const url = card.getAttribute('data-cover-url') || '';
          const coverIn = document.querySelector('[data-edit-cover-input]');
          if (!coverIn || !url) return;
          const nsfwState = getNsfwState();
          const sourceNsfw = isCardSourceNsfw(card);
          if (sourceNsfw && !nsfwState.effectiveNsfw) return;
          if (sourceNsfw) coverIn.setAttribute('data-picked-nsfw-source-url', url);
          else coverIn.removeAttribute('data-picked-nsfw-source-url');
          coverIn.value = url;
          coverIn.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }
        const discardBtn = e.target && e.target.closest ? e.target.closest('[data-confirm-discard]') : null;
        if (discardBtn) {
          queueMicrotask(() => {
            const coverIn = document.querySelector('[data-edit-cover-input]');
            if (coverIn) coverIn.removeAttribute('data-picked-nsfw-source-url');
            rebuildCoverPickerFromSources();
            syncCoverPickerSelection();
          });
        }
      });

      document.addEventListener('change', (e) => {
        if (e.target && e.target.matches && e.target.matches('[data-edit-custom-nsfw], [data-edit-is-nsfw]')) {
          clearUnprotectedNsfwCoverBeforePreview();
          rebuildCoverPickerFromSources();
          syncCoverPickerSelection();
        }
      }, true);

      document.addEventListener('input', (e) => {
        if (e.target && e.target.matches && e.target.matches('[data-edit-cover-input]')) {
          const pickedUrl = e.target.getAttribute('data-picked-nsfw-source-url') || '';
          if (pickedUrl && (e.target.value || '').trim() !== pickedUrl) {
            e.target.removeAttribute('data-picked-nsfw-source-url');
          }
          syncCoverPickerSelection(e.target);
        }
      });

      document.addEventListener('change', (e) => {
        if (e.target && e.target.matches && e.target.matches('[data-edit-cover-input]')) {
          syncCoverPickerSelection(e.target);
        }
      });

      document.addEventListener('tp:work-sources-changed', (e) => {
        rebuildCoverPickerFromSources(e.detail && e.detail.section);
      });

      syncCoverPickerSelection();
    })();
`;
}
