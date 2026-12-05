import {
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
} from '../utils/limits.js';
import { renderClientEmojiAndReviewHelpers } from '../utils/review-inline.js';
import type { ClientScriptParts } from './index.js';

export function renderReviewDisplayScript(): ClientScriptParts {
  return {
    setup: `${renderClientEmojiAndReviewHelpers()}    function weightedReviewLength(str) {
      let weight = 0;
      for (const ch of String(str || '').replace(/\\r\\n?/g, '\\n').trim()) {
        const cp = ch.codePointAt(0);
        if (cp === undefined) continue;
        weight += (cp <= 0x7f || (cp >= 0xff61 && cp <= 0xff9f)) ? 1 : 2;
      }
      return weight;
    }
    function getFirstReviewLineClient(str) {
      const lines = String(str || '').replace(/\\r\\n?/g, '\\n').split('\\n');
      for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        if (trimmed) return trimmed;
      }
      return '';
    }
    function splitReviewQuoteAndBodyClient(raw, maxQuoteWeight) {
      const limit = maxQuoteWeight || ${REVIEW_QUOTE_MAX_WEIGHT};
      const normalized = String(raw || '').replace(/\\r\\n?/g, '\\n').trim();
      if (!normalized) return { quote: '', quoteTruncated: false, body: '', isLongSinglePara: false };
      const lines = normalized.split('\\n');
      let firstIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim().length > 0) { firstIdx = i; break; }
      }
      if (firstIdx === -1) return { quote: '', quoteTruncated: false, body: '', isLongSinglePara: false };
      const firstLine = lines[firstIdx].trim();
      const restBody = lines.slice(firstIdx + 1).join('\\n').trim();
      if (weightedReviewLength(firstLine) <= limit) {
        return { quote: firstLine, quoteTruncated: false, body: restBody, isLongSinglePara: false };
      }
      let w = 0;
      let out = '';
      const prefixLimit = Math.max(1, limit - 2);
      for (const ch of firstLine) {
        const cp = ch.codePointAt(0);
        if (cp === undefined) continue;
        const cw = (cp <= 0x7f || (cp >= 0xff61 && cp <= 0xff9f)) ? 1 : 2;
        if (w + cw > prefixLimit) break;
        w += cw;
        out += ch;
      }
      return {
        quote: out.trimEnd() + '…',
        quoteTruncated: true,
        body: normalized,
        isLongSinglePara: restBody.length === 0,
      };
    }
    function shouldClampStageBodyClient(body) {
      const trimmed = String(body || '').replace(/\\r\\n?/g, '\\n').trim();
      if (!trimmed) return false;
      if (trimmed.split('\\n').length > 4) return true;
      return Array.from(trimmed).length > 240 || weightedReviewLength(trimmed) > 320;
    }
    function shouldClampCardReviewClient(raw, split) {
      if (!split.quote && !split.body) return false;
      if (split.quoteTruncated) return true;
      if (!split.body) return false;
      const normalized = String(raw || '').replace(/\\r\\n?/g, '\\n').trim();
      const totalLines = normalized.split('\\n').length;
      const bodyLines = split.body.split('\\n').length;
      return totalLines > 4 || bodyLines > 4 || weightedReviewLength(normalized) > 220;
    }
    function estimateDiscoverReviewDensityClient(rawNote, hasExpand) {
      const raw = String(rawNote || '').trim();
      const split = splitReviewQuoteAndBodyClient(raw, ${REVIEW_QUOTE_MAX_WEIGHT});
      if (!raw || (!split.quote && !split.body)) {
        return { density: 'rating', estimatedLines: 0, hasBody: false, split };
      }
      const quoteLines = split.quote ? Math.ceil(weightedReviewLength(split.quote) / 60) : 0;
      const bodyLines = split.body
        ? split.body.split(/\\r?\\n/).map((l) => l.trim()).filter(Boolean).reduce((sum, l) => sum + Math.max(1, Math.ceil(weightedReviewLength(l) / 72)), 0)
        : 0;
      const estimatedLines = quoteLines + bodyLines;
      const triggersExpand = hasExpand !== undefined ? Boolean(hasExpand) : shouldClampCardReviewClient(raw, split);
      const density = (triggersExpand || estimatedLines >= 4) ? 'full' : 'compact';
      return { density, estimatedLines, hasBody: Boolean(split.body), split };
    }
    function classifyDiscoverReviewDensityClient(rawNote, hasExpand) {
      return estimateDiscoverReviewDensityClient(rawNote, hasExpand).density;
    }
    function renderReviewParagraphsClient(text) {
      const normalized = String(text || '').replace(/\\r\\n?/g, '\\n').trim();
      if (!normalized) return '';
      return normalized.split(/\\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => '<p class="tp-review-p">' + renderReviewInlineClient(p) + '</p>').join('');
    }
    function syncStageReviewNote(rawNote) {
      const split = splitReviewQuoteAndBodyClient(rawNote, ${REVIEW_QUOTE_MAX_WEIGHT});
      const noteEl = document.getElementById('pn-stage-note');
      if (noteEl) noteEl.innerHTML = renderReviewInlineClient(split.quote);
      const bodyWrap = document.getElementById('pn-stage-note-body-wrap');
      const bodyEl = document.getElementById('pn-stage-note-body');
      if (bodyWrap && bodyEl) {
        const hasBody = Boolean(split.body);
        bodyWrap.hidden = !hasBody;
        bodyWrap.classList.remove('is-expanded');
        bodyWrap.classList.toggle('is-truncated-lead', Boolean(split.quoteTruncated));
        bodyEl.innerHTML = renderReviewParagraphsClient(split.body);
        const clamped = hasBody && (Boolean(split.quoteTruncated) || shouldClampStageBodyClient(split.body));
        bodyEl.classList.toggle('is-clamped', clamped);
        const btn = bodyWrap.querySelector('[data-review-expand-btn]');
        if (btn) {
          btn.hidden = !clamped;
          btn.setAttribute('aria-expanded', 'false');
          btn.textContent = btn.getAttribute('data-expand-label') || '';
        }
      }
    }
    function syncReviewNoteCounter(el) {
      if (!el) return;
      const maxW = Number(el.getAttribute('data-review-note-input')) || ${REVIEW_NOTE_MAX_WEIGHT};
      const quoteMaxW = Number(el.getAttribute('data-review-quote-max')) || ${REVIEW_QUOTE_MAX_WEIGHT};
      const locale = String(el.getAttribute('data-review-note-locale') || document.documentElement.lang || 'zh-CN').toLowerCase();
      const isEn = locale.startsWith('en');
      const weight = weightedReviewLength(el.value || '');
      const firstLineW = weightedReviewLength(getFirstReviewLineClient(el.value || ''));
      const displayMax = isEn ? maxW : Math.floor(maxW / 2);
      const displayCount = isEn ? weight : Math.ceil(weight / 2);
      const over = weight > maxW;
      const quoteOver = !over && firstLineW > quoteMaxW;
      const counter = el.id
        ? document.querySelector('[data-review-char-count][data-for-input="' + el.id + '"]')
        : el.closest('.pn-edit-writing-sec, .tp-field-compact')?.querySelector('[data-review-char-count]');
      if (counter) {
        counter.textContent = displayCount + ' / ' + displayMax;
        counter.classList.toggle('is-over', over);
        counter.classList.toggle('is-quote-over', quoteOver);
      }
      const hintEl = el.id
        ? document.querySelector('[data-review-quote-hint-el][data-for-input="' + el.id + '"]')
        : el.closest('.pn-edit-writing-sec, .tp-field-compact')?.querySelector('[data-review-quote-hint-el]');
      if (hintEl) hintEl.hidden = !quoteOver;
      el.setAttribute('aria-invalid', over ? 'true' : 'false');
      if (typeof el.setCustomValidity === 'function') {
        el.setCustomValidity(over ? (el.getAttribute('data-review-note-err') || 'Too long') : '');
      }
      const form = el.closest('form');
      const saveBtn = form?.querySelector('[data-work-edit-save-btn], [data-add-work-submit], [data-pwa-share-submit]')
        || (form?.id ? document.querySelector('[data-work-edit-save-btn][form="' + form.id + '"]') : null);
      if (saveBtn && !saveBtn.hasAttribute('data-submitting')) {
        const isCreateForm = Boolean(form && form.hasAttribute('data-add-work-create-form'));
        if (isCreateForm && typeof window.__tpSyncCreateEditor === 'function') {
          window.__tpSyncCreateEditor(form);
        } else if (!isCreateForm) {
          saveBtn.disabled = over;
        }
      }
    }
`,
    clicks: {
      reviewExpand: `      const reviewExpandBtn = e.target.closest('[data-review-expand], [data-review-expand-btn]');
      if (reviewExpandBtn) {
        e.preventDefault();
        const wrap = reviewExpandBtn.closest('[data-review-expand-root]');
        const bodyEl = wrap ? wrap.querySelector('[data-review-body]') : null;
        if (wrap && bodyEl) {
          const nextExpanded = reviewExpandBtn.getAttribute('aria-expanded') !== 'true';
          reviewExpandBtn.setAttribute('aria-expanded', String(nextExpanded));
          wrap.classList.toggle('is-expanded', nextExpanded);
          bodyEl.classList.toggle('is-clamped', !nextExpanded);
          reviewExpandBtn.textContent = nextExpanded
            ? (reviewExpandBtn.getAttribute('data-collapse-label') || '')
            : (reviewExpandBtn.getAttribute('data-expand-label') || '');
        }
        return;
      }
`,
    },
    after: `    if (typeof tpDeferInitToMount === 'undefined') document.querySelectorAll('[data-review-note-input]').forEach(syncReviewNoteCounter);
`,
  };
}
