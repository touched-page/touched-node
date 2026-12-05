import { normalizeMergeTitle } from '../utils/work-merge-title.js';

export function renderWorkEditMergeScript(): string {
  return `    (() => {
      const normalize = ${normalizeMergeTitle.toString()};
      const storageKey = 'tp-editor-merge-toast-v1';
      const isEditorBase = (value) => typeof value === 'string' && /^\\/@[^/?#]+\\/works\\/[^/?#]+$/.test(value);
      const currentRegion = () => document.querySelector('[data-work-merge]');
      const dialog = () => document.querySelector('[data-merge-dialog]');
      const toast = (opts) => { if (typeof showToast === 'function') showToast(opts); };
      const show = (labels, key, tone = 'success') => toast({ message: labels[key], tone });
      const readLabels = (dlg) => JSON.parse(dlg.getAttribute('data-merge-labels') || '{}');
      let busy = false;
      let session = null;
      let opener = null;

      const post = async (base, action, body) => {
        const response = await fetch(base + '/' + action, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify(body),
        });
        if (response.status === 204) return {};
        const data = await response.json();
        if (!response.ok || !data || data.ok === false) {
          const error = new Error('Editor mutation returned ' + response.status);
          error.code = data?.error;
          error.status = response.status;
          throw error;
        }
        return data;
      };
      const editPath = (base) => {
        const queries = new URLSearchParams(location.search);
        queries.set('tab', 'media');
        for (const name of ['saved', 'sourceStatus', 'sourceMsg']) queries.delete(name);
        return base + '/edit?' + queries;
      };
      const dirty = () => document.querySelector('[data-work-edit-panel][data-panel-dirty="true"]');
      const clearCache = () => window.__tpClearSoftNavCache?.();
      const refreshNotice = (labels, key) => toast({
        message: labels[key], tone: 'error', actionLabel: labels.refresh,
        onAction: () => { if (dirty()) show(labels, 'dirty', 'error'); else location.reload(); },
      });

      const showNotice = (notice, labels) => {
        if (notice.revisionId && isEditorBase(notice.undoBase)) {
          const onAction = async () => {
            if (busy || dirty()) {
              toast({ message: labels.dirty, tone: 'error', actionLabel: labels.undo, onAction });
              return;
            }
            busy = true;
            try {
              await post(notice.undoBase, 'merge-undo', { revisionId: notice.revisionId });
              navigate(notice.undoBase, { key: 'undone' }, labels);
            } catch (error) {
              if (error.status === 404 || error.status === 409) refreshNotice(labels, 'undoStale');
              else {
                console.warn('[touched.page] Merge undo failed:', error);
                toast({ message: labels.failed, tone: 'error', actionLabel: labels.undo, onAction });
              }
            } finally {
              busy = false;
            }
          };
          toast({ message: labels[notice.key], tone: notice.key === 'pending' ? 'info' : 'success', actionLabel: labels.undo, onAction, durationMs: 8000 });
        } else if (notice.workId) {
          toast({ message: labels[notice.key], tone: 'success', actionLabel: labels.openWork, actionHref: '/works/' + encodeURIComponent(notice.workId) });
        } else show(labels, notice.key, notice.key === 'pending' ? 'info' : 'success');
      };
      const navigate = (base, notice, labels) => {
        clearCache();
        try {
          window.sessionStorage.setItem(storageKey, JSON.stringify({ ...notice, base, expires: Date.now() + 30000 }));
        } catch (error) {
          console.warn('[touched.page] Editor notice storage unavailable:', error);
          showNotice(notice, labels);
          return;
        }
        location.assign(editPath(base));
      };
      const consumeNotice = () => {
        const region = currentRegion();
        const dlg = dialog();
        if (!dlg) return;
        try {
          const raw = window.sessionStorage.getItem(storageKey);
          if (!raw) return;
          window.sessionStorage.removeItem(storageKey);
          const notice = JSON.parse(raw);
          if (notice.base === dlg.dataset.base && notice.expires > Date.now()
            && (region || notice.key === 'splitSuccess' || notice.key === 'consensusMerged' || notice.key === 'consensusSplit' || notice.key === 'consensusLinked')) showNotice(notice, readLabels(dlg));
        } catch (error) {
          console.warn('[touched.page] Editor notice read failed:', error);
        }
      };

      const loadRegion = async (region) => {
        if (!region?.hasAttribute('data-merge-unloaded')) return region;
        if (region._mergeLoad) return region._mergeLoad;
        region._mergeLoad = (async () => {
          try {
            const response = await fetch(editPath(region.dataset.base), { cache: 'no-store', headers: { accept: 'text/html' } });
            if (!response.ok) throw new Error('Editor fetch returned ' + response.status);
            const parsedDoc = new window.DOMParser().parseFromString(await response.text(), 'text/html');
            const loaded = parsedDoc.querySelector('[data-work-merge]:not([data-merge-unloaded])');
            if (!loaded || loaded.dataset.base !== region.dataset.base || !region.isConnected) return null;
            region.replaceWith(document.importNode(loaded, true));
            const curSlot = document.querySelector('[data-work-consensus-slot]');
            const loadedSlot = parsedDoc.querySelector('[data-work-consensus-slot]');
            if (curSlot && loadedSlot && loadedSlot.dataset.base === curSlot.dataset.base) {
              curSlot.replaceWith(document.importNode(loadedSlot, true));
            }
            return currentRegion();
          } catch (error) {
            console.warn('[touched.page] Merge options load failed:', error);
            return null;
          } finally {
            region._mergeLoad = null;
          }
        })();
        return region._mergeLoad;
      };

      const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
      };
      const entryButton = (entry, type, side) => {
        const btn = el('button', 'pn-merge-entry pn-merge-entry-button');
        btn.type = 'button';
        btn.setAttribute('data-merge-' + type, entry.id);
        const cover = el('span', 'pn-merge-cover' + (entry.blurred ? ' is-blurred' : ''));
        const img = el('img');
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        if (entry.noProxy) img.setAttribute('data-no-proxy', '1');
        img.src = entry.cover;
        cover.append(img);
        const text = el('span', 'pn-merge-entry-text');
        text.append(el('strong', '', entry.title), el('small', '', entry.meta));
        if (side) btn.append(el('span', 'pn-merge-side', side));
        btn.append(cover, text);
        return btn;
      };
      const search = (dlg) => {
        const query = normalize(dlg.querySelector('[data-merge-search-input]').value);
        const matches = query ? session.entries.filter((entry) => entry.keys.some((key) => key.includes(query))).slice(0, 12) : [];
        dlg.querySelector('[data-merge-results]').replaceChildren(...matches.map((entry) => entryButton(entry, 'pick')));
        dlg.querySelector('[data-merge-no-results]').hidden = !query || matches.length > 0;
      };
      const setStage = (dlg, confirm) => {
        dlg.querySelector('[data-merge-search-stage]').hidden = confirm;
        dlg.querySelector('[data-merge-confirm-stage]').hidden = !confirm;
        dlg.querySelector('[data-merge-heading-search]').hidden = confirm;
        dlg.querySelector('[data-merge-heading-confirm]').hidden = !confirm;
        dlg.setAttribute('aria-labelledby', confirm ? 'pn-merge-confirm-title' : 'pn-merge-title');
      };
      const syncChoices = (dlg) => {
        dlg.querySelectorAll('[data-merge-primary]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mergePrimary === session.primary)));
        dlg.querySelectorAll('[data-merge-review]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mergeReview === session.review)));
        dlg.querySelector('[data-merge-submit]').disabled = session.conflict && !session.review;
      };
      const sharesSameNamespaceDifferentId = (aList, bList) => {
        if (!Array.isArray(aList) || !Array.isArray(bList)) return false;
        for (const a of aList) {
          for (const b of bList) {
            if (a && b && a.ns && a.ns === b.ns && a.id && b.id && a.id !== b.id) return true;
          }
        }
        return false;
      };
      const confirm = (dlg, id) => {
        const other = session.entries.find((entry) => entry.id === id);
        if (!other) return;
        const current = session.current;
        Object.assign(session, {
          other, primary: current.score >= other.score ? current.id : other.id,
          conflict: Boolean(current.review && other.review && current.review !== other.review), review: '',
        });
        setStage(dlg, true);
        const sameNsHint = dlg.querySelector('[data-merge-same-ns-hint]');
        if (sameNsHint) {
          sameNsHint.hidden = !sharesSameNamespaceDifferentId(current.verifiedSources, other.verifiedSources);
        }
        const choices = [entryButton(current, 'primary', 'A'), entryButton(other, 'primary', 'B')];
        dlg.querySelector('[data-merge-choices]').replaceChildren(...choices);
        dlg.querySelector('[data-merge-reviews]').hidden = !session.conflict;
        dlg.querySelector('[data-merge-review-texts]').replaceChildren(...(session.conflict
          ? [current.review, other.review].map((text, i) => {
            const block = el('div');
            block.append(el('strong', 'pn-merge-side', i === 0 ? 'A' : 'B'), el('p', 'pn-merge-review-text', text));
            return block;
          }) : []));
        syncChoices(dlg);
        return choices.find((button) => button.dataset.mergePrimary === session.primary);
      };
      const open = async (trigger) => {
        const dlg = dialog();
        const region = await loadRegion(currentRegion());
        if (!dlg?.isConnected || dlg.open || !trigger.isConnected || trigger.closest('[hidden]')) return;
        if (!region) { show(readLabels(dlg), 'failed', 'error'); return; }
        const { current, entries } = JSON.parse(region.dataset.mergeLibrary || '{}');
        if (!current) return;
        const id = trigger.dataset.mergePick;
        opener = trigger;
        session = { base: region.dataset.base, current, entries, manual: !id };
        const input = dlg.querySelector('[data-merge-search-input]');
        input.value = '';
        search(dlg);
        setStage(dlg, false);
        const focus = id ? confirm(dlg, id) : input;
        if (!focus) return;
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
        focus.focus();
      };
      const close = (dlg) => {
        if (typeof dlg.close === 'function') dlg.close();
        else dlg.removeAttribute('open');
        if (opener?.isConnected) opener.focus();
      };

      const mutate = async (button) => {
        const dlg = dialog();
        const labels = readLabels(dlg);
        if (busy) return;
        if (dirty() && !button.hasAttribute('data-merge-dismiss')) { show(labels, 'dirty', 'error'); return; }
        const base = currentRegion()?.dataset.base;
        if (!isEditorBase(base)) return;
        busy = true;
        button.disabled = true;
        dlg.querySelector('[data-merge-confirm-stage]').inert = true;
        try {
          if (button.hasAttribute('data-merge-dismiss')) {
            const id = button.dataset.mergeDismiss;
            const row = button.closest('[data-merge-suggestion]');
            const suggestions = row.parentElement;
            const next = row.nextElementSibling || row.previousElementSibling;
            row.hidden = true;
            try {
              await post(base, 'merge-dismiss', { otherWorkId: id });
            } catch (error) {
              row.hidden = false;
              throw error;
            }
            row.remove();
            if (!suggestions.querySelector('[data-merge-suggestion]')) {
              const heading = suggestions.closest('[data-work-merge]')?.querySelector('[data-merge-suggestions-label]');
              if (heading) {
                const defaultHeading = heading.getAttribute('data-default-heading');
                if (defaultHeading) {
                  heading.textContent = defaultHeading;
                  heading.removeAttribute('data-merge-suggestions-label');
                  heading.removeAttribute('id');
                } else {
                  heading.remove();
                }
              }
              suggestions.remove();
            }
            (next?.querySelector('[data-merge-dismiss]') || document.querySelector('[data-merge-search]'))?.focus();
            show(labels, 'dismissed');
          } else if (button.hasAttribute('data-source-split')) {
            const sourceRefId = button.dataset.sourceSplit;
            const res = await post(base, 'source-split', { sourceRefId });
            if (res.status === 'split_proposed') {
              clearCache();
              if (res.proposal && typeof window.__tpUpsertConsensusProposal === 'function') {
                window.__tpUpsertConsensusProposal(res.proposal, sourceRefId);
              }
              show(labels, 'splitProposed', 'info');
            } else {
              const workId = res.splitWorkSlug || res.workId;
              const target = res.stateMoved && workId ? base.slice(0, base.lastIndexOf('/') + 1) + encodeURIComponent(workId) : base;
              navigate(target, { key: 'splitSuccess', workId }, labels);
            }
          } else if (session?.other && session.base === base && (!session.conflict || session.review)) {
            const { current, other, primary, review } = session;
            const payload = { otherWorkId: other.id, primaryWorkId: primary };
            if (review) {
              const reviewWork = review === 'a' ? current.id : other.id;
              payload.reviewChoice = review === 'concat' ? 'concat' : reviewWork === primary ? 'primary' : 'secondary';
            }
            const { revisionId, mergedWorkId, workId, pending } = await post(base, 'merge', payload);
            const nextWorkId = mergedWorkId || workId;
            const key = pending ? 'pending' : 'success';
            if (!nextWorkId || typeof nextWorkId !== 'string') { show(labels, 'refreshFailed', 'info'); return; }
            close(dlg);
            const target = base.slice(0, base.lastIndexOf('/') + 1) + encodeURIComponent(nextWorkId);
            navigate(target, { key, undoBase: base, revisionId }, labels);
          }
        } catch (error) {
          if (error.code === 'merge_topic_privacy_conflict' || error.code === 'split_topic_privacy_conflict') {
            show(labels, 'topicPrivacy', 'error');
          } else if (error.code === 'shared_split_forbidden' || error.code === 'work_merge_shared_split') {
            show(labels, 'sharedSplit', 'error');
          } else if (error.status === 404 || error.status === 409) {
            if (dlg.open) close(dlg);
            refreshNotice(labels, 'conflict');
          } else if (['merge_review_too_long', 'work_merge_review_too_long'].includes(error.code)) {
            show(labels, 'reviewTooLong', 'error');
          } else {
            console.warn('[touched.page] Editor merge action failed:', error);
            show(labels, 'failed', 'error');
          }
        } finally {
          busy = false;
          button.disabled = false;
          dlg.querySelector('[data-merge-confirm-stage]').inert = false;
        }
      };

      const syncSplits = (list) => {
        const template = list?.closest('[data-work-sources-section]')?.querySelector('[data-source-split-template]');
        if (!template) return;
        const rows = Array.from(list.querySelectorAll('[data-source-ref-id]'));
        for (const row of rows) {
          const split = row.querySelector('[data-source-split]');
          const unlink = row.querySelector('[data-source-unlink-btn]');
          const refresh = row.querySelector('[data-source-refresh-btn]');
          const wrap = row.querySelector('.pn-source-row-actions');
          if (rows.length < 2) {
            if (wrap && !unlink && !refresh) wrap.remove();
            else split?.remove();
          } else if (!split) {
            const actions = wrap || el('div', 'pn-source-row-actions');
            const newSplit = template.content.firstElementChild.cloneNode(true);
            newSplit.dataset.sourceSplit = row.dataset.sourceRefId;
            actions.prepend(newSplit);
            if (unlink) actions.append(unlink);
            if (!wrap) row.append(actions);
          }
        }
      };
      const initialize = () => {
        consumeNotice();
        const media = document.querySelector('[data-work-edit-panel="media"]');
        if (!media || !currentRegion()) return;
        const list = media.querySelector('[data-work-sources-list]');
        const observer = new window.MutationObserver((changes) => {
          if (changes.some((change) => change.target === media) && !media.hidden) void loadRegion(currentRegion());
          if (changes.some((change) => change.type === 'childList')) syncSplits(list);
        });
        observer.observe(media, { attributes: true, attributeFilter: ['hidden'] });
        if (list) observer.observe(list, { childList: true, subtree: true });
        if (!media.hidden) void loadRegion(currentRegion());
      };
      document.addEventListener('click', (e) => {
        const button = e.target.closest?.('button');
        if (!button) return;
        const dlg = dialog();
        if (!dlg) return;
        if (button.matches('[data-merge-search], [data-merge-suggestion] [data-merge-pick]')) {
          if (!busy) void open(button);
        } else if (button.matches('[data-merge-dismiss], [data-source-split], [data-merge-submit]')) {
          void mutate(button);
        } else if (dlg.contains(button) && session && !busy) {
          if (button.matches('[data-merge-pick]')) confirm(dlg, button.dataset.mergePick)?.focus();
          else if (button.matches('[data-merge-close]')) close(dlg);
          else if (button.matches('[data-merge-back]')) {
            if (session.manual) {
              setStage(dlg, false);
              dlg.querySelector('[data-merge-search-input]').focus();
            } else close(dlg);
          } else if (button.matches('[data-merge-primary]')) {
            session.primary = button.dataset.mergePrimary;
            syncChoices(dlg);
          } else if (button.matches('[data-merge-review]')) {
            session.review = button.dataset.mergeReview;
            syncChoices(dlg);
          }
        }
      });
      document.addEventListener('input', (e) => {
        if (session && e.target.matches?.('[data-merge-search-input]')) search(dialog());
      });
      document.addEventListener('cancel', (e) => {
        if (e.target.matches?.('[data-merge-dialog]')) {
          e.preventDefault();
          if (!busy) close(e.target);
        }
      }, true);
      initialize();
    })();
`;
}
