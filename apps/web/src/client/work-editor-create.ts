import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderWorkEditorCreateScript(config: ClientScriptConfig): string {
  const w2 = config.i18nStrings.wave2;
  const titleRequiredJs = cfgJs(config, 'TP_CFG.i18nStrings?.wave2?.titleRequired || ""', w2.titleRequired);
  const addWorkFailedJs = cfgJs(config, 'TP_CFG.i18nStrings?.wave2?.addWorkFailed || ""', w2.addWorkFailed);
  const addingJs = cfgJs(config, 'TP_CFG.i18nStrings?.wave2?.adding || ""', w2.adding);
  const createSubmitBtnJs = cfgJs(config, 'TP_CFG.i18nStrings?.wave2?.createSubmitBtn || ""', w2.createSubmitBtn);

  return `    (() => {
      const getCreateForm = () => document.querySelector('[data-add-work-create-form]');
      const escXml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
      const buildCreateEditorialCoverUri = (rawTitle, rawSub) => {
        const chars = Array.from(String(rawTitle || '').trim());
        const shortTitle = chars.length > 18 ? chars.slice(0, 17).join('') + '…' : chars.join('');
        const sub = String(rawSub || 'NEW').trim().toUpperCase().slice(0, 14) || 'NEW';
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">'
          + '<defs><linearGradient id="background" x2="1" y2="1"><stop stop-color="#0f172a"/><stop offset="1" stop-color="#1e293b"/></linearGradient></defs>'
          + '<rect width="600" height="900" fill="url(#background)"/>'
          + '<g fill="none" stroke="#38bdf8">'
          + '<rect x="30" y="30" width="540" height="840" stroke-opacity="0.3"/>'
          + '<path d="M62 170V62H170M430 838H538V730" stroke-opacity="0.55"/>'
          + '<circle cx="300" cy="350" r="155" stroke-opacity="0.24"/>'
          + '<circle cx="300" cy="350" r="112" stroke-opacity="0.14"/>'
          + '<path d="M145 350H455M300 195V505M190 460L410 240" stroke-opacity="0.2"/>'
          + '<path d="M265 620H335" stroke-width="2" stroke-opacity="0.7"/>'
          + '</g>'
          + '<circle cx="410" cy="240" r="5" fill="#38bdf8"/>'
          + '<g text-anchor="middle">'
          + '<text x="300" y="700" fill="#f4f4f5" font-family="Noto Serif SC,Songti SC,serif" font-size="40" letter-spacing="5">' + escXml(shortTitle) + '</text>'
          + '<text x="300" y="753" fill="#38bdf8" font-family="Georgia,serif" font-size="15" letter-spacing="2">' + escXml(sub) + '</text>'
          + '</g></svg>';
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg).replace(/'/g, '%27');
      };

      const syncCreateEditorState = (formArg) => {
        const form = formArg || getCreateForm();
        if (!form) return;
        const titleIn = form.querySelector('[data-add-work-title-input]');
        const mediaSel = form.querySelector('[data-create-media-select]');
        const coverIn = form.querySelector('[data-edit-cover-input]');
        const coverPreview = form.querySelector('#pn-edit-cover-preview');
        const submitBtn = form.querySelector('[data-add-work-submit]');
        const reqDot = form.querySelector('[data-create-req-dot]');
        const missingHint = form.querySelector('[data-create-missing-hint]');
        const titleCheck = form.querySelector('[data-req-item="title"]');
        const mediaCheck = form.querySelector('[data-req-item="mediaType"]');
        const titlePreview = form.querySelector('[data-edit-title-text]');
        const posterWrap = form.querySelector('[data-create-poster-wrap]');
        const nsfwSel = form.querySelector('[data-edit-custom-nsfw]');

        const titleVal = (titleIn?.value || '').trim();
        const mediaVal = (mediaSel?.value || '').trim();
        const hasTitle = Boolean(titleVal);
        const hasMedia = Boolean(mediaVal);
        const ready = hasTitle && hasMedia;
        const noteIn = form.querySelector('[data-review-note-input]');
        const noteOver = Boolean(noteIn && noteIn.getAttribute('aria-invalid') === 'true');

        if (titleCheck) titleCheck.classList.toggle('is-done', hasTitle);
        if (mediaCheck) mediaCheck.classList.toggle('is-done', hasMedia);
        if (reqDot) reqDot.hidden = ready;
        if (submitBtn && submitBtn.getAttribute('data-submitting') !== '1') {
          submitBtn.disabled = !ready || noteOver;
        }
        if (missingHint) {
          if (ready) {
            missingHint.hidden = true;
          } else {
            const prefix = missingHint.getAttribute('data-prefix') || '';
            const sep = missingHint.getAttribute('data-sep') || ', ';
            const parts = [];
            if (!hasTitle) parts.push(missingHint.getAttribute('data-label-title') || '');
            if (!hasMedia) parts.push(missingHint.getAttribute('data-label-type') || '');
            missingHint.textContent = prefix + parts.filter(Boolean).join(sep);
            missingHint.hidden = false;
          }
        }
        const placeholder = titlePreview?.getAttribute('data-placeholder-title') || '';
        const liveTitle = titleVal || placeholder;
        if (titlePreview) {
          titlePreview.textContent = liveTitle;
          titlePreview.classList.toggle('is-placeholder', !hasTitle);
        }
        const liveFallbackUri = buildCreateEditorialCoverUri(liveTitle, mediaVal ? mediaVal.toUpperCase() : 'NEW');
        if (coverIn) coverIn.setAttribute('data-preview-fallback', liveFallbackUri);
        if (coverPreview) {
          coverPreview.setAttribute('alt', liveTitle);
          if (!(coverIn?.value || '').trim()) {
            coverPreview.removeAttribute('data-tp-fallback');
            coverPreview.removeAttribute('data-tp-proxied');
            coverPreview.setAttribute('src', liveFallbackUri);
          }
        }
        if (posterWrap && nsfwSel) {
          const isNsfw = nsfwSel.value === 'true';
          const viewerMode = document.documentElement.getAttribute('data-nsfw-mode') || 'blur';
          posterWrap.classList.toggle('is-source-nsfw-blurred', isNsfw && viewerMode !== 'show');
        }
        const checkedVis = form.querySelector('input[name="visibility"]:checked');
        const visPreview = form.querySelector('[data-create-vis-preview]');
        if (checkedVis && visPreview) {
          visPreview.textContent = checkedVis.value === 'private'
            ? (visPreview.getAttribute('data-label-private') || 'Private')
            : (visPreview.getAttribute('data-label-public') || 'Public');
        }
      };

      const initWorkEditorCreateMount = () => {
        const form = getCreateForm();
        if (!form) return;
        syncCreateEditorState(form);
        const mediaPanel = form.querySelector('[data-work-edit-panel="media"]');
        if (mediaPanel && typeof window.__tpSyncWorkMetaPreview === 'function') {
          window.__tpSyncWorkMetaPreview(mediaPanel);
        }
      };

      if (typeof window !== 'undefined') {
        window.__tpSyncCreateEditor = syncCreateEditorState;
        window.__tpInitWorkEditorCreateMount = initWorkEditorCreateMount;
      }

      document.addEventListener('input', (e) => {
        const form = e.target && e.target.closest ? e.target.closest('[data-add-work-create-form]') : null;
        if (!form) return;
        if (e.target.matches('[data-add-work-title-input]')) {
          syncCreateEditorState(form);
        }
      });

      document.addEventListener('change', (e) => {
        const form = e.target && e.target.closest ? e.target.closest('[data-add-work-create-form]') : null;
        if (!form) return;
        if (e.target.matches('[data-create-media-select], [data-edit-custom-nsfw], input[name="visibility"]')) {
          syncCreateEditorState(form);
        }
      });

      document.addEventListener('submit', (e) => {
        const addWorkForm = e.target && e.target.closest ? e.target.closest('[data-add-work-create-form]') : null;
        if (!addWorkForm) return;
        e.preventDefault();
        const errEl = addWorkForm.querySelector('[data-add-work-error]');
        const submitBtn = addWorkForm.querySelector('[data-add-work-submit]');
        const draftTopicIn = addWorkForm.querySelector('[data-tag-draft-input]');
        if (draftTopicIn && draftTopicIn.value.trim() && typeof commitWorkEditDraftTags === 'function') {
          commitWorkEditDraftTags(draftTopicIn);
        }
        const draftTagIn = addWorkForm.querySelector('[data-personal-tag-input]');
        if (draftTagIn && draftTagIn.value.trim() && typeof commitPersonalTagDraft === 'function') {
          commitPersonalTagDraft(draftTagIn);
        }

        const fd = new FormData(addWorkForm);
        const title = String(fd.get('title') || '').trim();
        const mediaType = String(fd.get('mediaType') || '').trim();
        const subtypeRaw = String(fd.get('subtype') || '').trim();
        const subtypeCustom = String(fd.get('subtypeCustom') || '').trim();
        const rawYear = String(fd.get('releaseYear') || '').trim();
        const parsedYear = /^\\d{4}$/.test(rawYear) ? Number(rawYear) : undefined;
        const note = String(fd.get('note') || '').trim();

        const showErr = (msg, targetTab, focusSelector) => {
          if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
          if (targetTab && typeof activateWorkEditTab === 'function') activateWorkEditTab(targetTab);
          const focusEl = focusSelector ? addWorkForm.querySelector(focusSelector) : null;
          if (focusEl && typeof focusEl.focus === 'function') focusEl.focus();
        };

        if (!title) {
          showErr(${titleRequiredJs}, 'media', '[data-add-work-title-input]');
          return;
        }
        if (!mediaType) {
          showErr(addWorkForm.getAttribute('data-media-required-msg') || ${addWorkFailedJs}, 'media', '[data-create-media-select]');
          return;
        }
        const noteInput = addWorkForm.querySelector('[data-review-note-input]');
        if (noteInput && typeof weightedReviewLength === 'function' && weightedReviewLength(note) > (Number(noteInput.getAttribute('data-review-note-input')) || 2000)) {
          if (typeof syncReviewNoteCounter === 'function') syncReviewNoteCounter(noteInput);
          showErr(noteInput.getAttribute('data-review-note-err') || ${addWorkFailedJs}, 'general', '[data-review-note-input]');
          return;
        }

        const tags = Array.from(addWorkForm.querySelectorAll('[data-personal-tag-chip]'))
          .map((el) => (el.getAttribute('data-personal-tag-chip') || '').trim())
          .filter(Boolean);
        const topicEntries = Array.from(addWorkForm.querySelectorAll('[data-active-topics-list] [data-topic-edit-row]'))
          .map((row) => {
            const key = (row.querySelector('input[name="topicIds"]')?.value || row.getAttribute('data-topic-key') || '').trim();
            const rawScore = (row.querySelector('select')?.value || '').trim();
            const scoreNum = /^[1-5]$/.test(rawScore) ? Number(rawScore) : undefined;
            const rowNote = (row.querySelector('input[type="text"]')?.value || '').trim();
            return key ? { key, ...(scoreNum ? { score: scoreNum } : {}), ...(rowNote ? { note: rowNote } : {}) } : null;
          })
          .filter(Boolean);

        const payload = {
          title,
          mediaType,
          subtype: subtypeRaw,
          ...(subtypeRaw === '__custom__' ? { subtypeCustom } : {}),
          creatorText: String(fd.get('creatorText') || '').trim(),
          ...(parsedYear ? { releaseYear: parsedYear } : {}),
          coverUrl: String(fd.get('coverUrl') || '').trim(),
          backdropUrl: String(fd.get('backdropUrl') || '').trim(),
          sourceUrl: String(fd.get('sourceUrl') || '').trim(),
          originalTitle: String(fd.get('originalTitle') || '').trim(),
          isNsfw: String(fd.get('isNsfw') || '') === 'true',
          rating: String(fd.get('rating') || 'ready').trim(),
          statusText: String(fd.get('statusText') || '').trim(),
          visibility: String(fd.get('visibility') || 'public').trim(),
          note,
          tags,
          topicIds: topicEntries.map((item) => item.key),
          topicEntries,
        };

        if (errEl) errEl.hidden = true;
        if (submitBtn) {
          submitBtn.setAttribute('data-submitting', '1');
          submitBtn.disabled = true;
          submitBtn.textContent = ${addingJs};
        }
        fetch('/works/create', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify(payload),
        })
          .then(async (r) => {
            const data = await r.json().catch((error) => {
              console.warn('[touched.page] Invalid create-work JSON response:', error);
              return {};
            });
            if (!r.ok || !data.ok) throw new Error(data.error || ${addWorkFailedJs});
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            location.href = data.redirectUrl || location.href;
          })
          .catch((error) => {
            console.warn('[touched.page] Create-work failed:', error);
            const msg = (error && error.message) || ${addWorkFailedJs};
            if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
            if (typeof showToast === 'function') showToast({ message: msg, tone: 'error' });
            if (submitBtn) {
              submitBtn.removeAttribute('data-submitting');
              submitBtn.textContent = ${createSubmitBtnJs};
            }
            syncCreateEditorState(addWorkForm);
          });
      });

      if (typeof tpDeferInitToMount === 'undefined') initWorkEditorCreateMount();
    })();
`;
}
