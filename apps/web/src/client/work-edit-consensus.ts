import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderWorkEditConsensusScript(config?: ClientScriptConfig): string {
  const srcNamesJs = config
    ? cfgJs(config, 'TP_CFG.i18nStrings?.sourceNames || {}', config.i18nStrings.sourceNames)
    : '(window.TP_CFG && window.TP_CFG.i18nStrings && window.TP_CFG.i18nStrings.sourceNames) || {}';
  return `    (() => {
      const storageKey = 'tp-editor-merge-toast-v1';
      const isEditorBase = (value) => typeof value === 'string' && /^\\/@[^/?#]+\\/works\\/[^/?#]+$/.test(value);
      const getSlot = () => document.querySelector('[data-work-consensus-slot]');
      const readLabels = (slot) => {
        try { return JSON.parse(slot?.getAttribute('data-consensus-labels') || '{}'); }
        catch (err) { console.warn('[touched.page] Invalid consensus labels JSON:', err); return {}; }
      };
      const toast = (opts) => { if (typeof showToast === 'function') showToast(opts); };
      const dirty = () => document.querySelector('[data-work-edit-panel][data-panel-dirty="true"]');
      const fmt = (tpl, vars) => String(tpl || '').replace(/\\{(\\w+)\\}/g, (_, k) => String(vars[k] ?? ''));
      const editPath = (base) => {
        const queries = new URLSearchParams(location.search);
        queries.set('tab', 'media');
        for (const name of ['saved', 'sourceStatus', 'sourceMsg']) queries.delete(name);
        return base + '/edit?' + queries;
      };
      const navigateToWork = (base, targetWorkSlug, noticeKey, labels, noticeWorkSlug) => {
        window.__tpClearSoftNavCache?.();
        const nextBase = targetWorkSlug ? base.slice(0, base.lastIndexOf('/') + 1) + encodeURIComponent(targetWorkSlug) : base;
        try {
          window.sessionStorage.setItem(storageKey, JSON.stringify({
            key: noticeKey,
            base: nextBase,
            workId: noticeWorkSlug || targetWorkSlug || undefined,
            expires: Date.now() + 30000,
          }));
        } catch (err) {
          console.warn('[touched.page] Consensus notice storage unavailable:', err);
          toast({ message: labels[noticeKey] || '', tone: 'success' });
          return;
        }
        location.assign(editPath(nextBase));
      };

      const ensureSection = (slot, labels) => {
        let sec = slot.querySelector('[data-work-consensus-section]');
        if (!sec) {
          sec = document.createElement('div');
          sec.className = 'pn-edit-consensus-sec';
          sec.setAttribute('data-work-consensus-section', '');
          const head = document.createElement('div');
          head.className = 'pn-edit-sec-head pn-edit-sources-head';
          const lbl = document.createElement('span');
          lbl.className = 'pn-edit-label';
          lbl.textContent = labels.sectionTitle || '';
          const cnt = document.createElement('span');
          cnt.className = 'badge-mono pn-sources-count';
          cnt.setAttribute('data-consensus-count', '');
          cnt.textContent = '0';
          head.append(lbl, cnt);
          const list = document.createElement('div');
          list.className = 'pn-consensus-list';
          list.setAttribute('data-work-consensus-list', '');
          sec.append(head, list);
          slot.replaceChildren(sec);
        }
        slot.hidden = false;
        return sec;
      };

      const escAttr = (v) => (typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(String(v)) : String(v).replace(/["\\\\]/g, '\\\\$&'));

      const resolveSourceBadgeHtml = (proposal, sourceRefId) => {
        if (sourceRefId) {
          const srcRow = document.querySelector('[data-source-ref-id="' + escAttr(sourceRefId) + '"]');
          const svg = srcRow?.querySelector('.pn-source-pill svg');
          if (svg) return svg.outerHTML;
        }
        const ns = String(proposal.sourceNamespace || '').toLowerCase();
        const byNs = document.querySelector('.pn-edit-source-row[data-source-ns="' + escAttr(ns) + '"] .pn-source-pill svg');
        if (byNs) return byNs.outerHTML;
        if (typeof renderSourceBadgeSvgClient === 'function') {
          return renderSourceBadgeSvgClient({ label: ns.slice(0, 2).toUpperCase() || '?', bg: '#52525B', fg: '#FFFFFF' });
        }
        return '';
      };

      const updateRowState = (row, state, labels) => {
        const kind = row.getAttribute('data-consensus-kind') || state.kind || 'merge';
        const tallyTpl = kind === 'split'
          ? labels.tallySplit
          : (kind === 'link_source' ? (labels.tallyLinkSource || labels.tallyMerge) : labels.tallyMerge);
        const tallyEl = row.querySelector('[data-consensus-tally]');
        if (tallyEl) {
          tallyEl.textContent = fmt(tallyTpl, {
            yes: state.yesCount ?? 0,
            no: state.noCount ?? 0,
            quorum: state.quorum ?? 1,
          });
        }
        const status = state.status === 'disputed' ? 'disputed' : 'pending';
        row.setAttribute('data-consensus-status', status);
        const disputedEl = row.querySelector('[data-consensus-disputed]');
        if (disputedEl) disputedEl.hidden = status !== 'disputed';
        const yesBtn = row.querySelector('[data-consensus-vote="yes"]');
        const noBtn = row.querySelector('[data-consensus-vote="no"]');
        if (yesBtn) yesBtn.setAttribute('aria-pressed', String(state.viewerVote === 'yes'));
        if (noBtn) noBtn.setAttribute('aria-pressed', String(state.viewerVote === 'no'));
      };

      const removeProposalRow = (slot, proposalId) => {
        if (!slot || !proposalId) return;
        const list = slot.querySelector('[data-work-consensus-list]');
        if (!list) return;
        const row = list.querySelector('[data-consensus-proposal="' + escAttr(proposalId) + '"]');
        if (row) row.remove();
        const remaining = list.querySelectorAll('[data-consensus-proposal]').length;
        if (remaining === 0) {
          slot.replaceChildren();
          slot.hidden = true;
          return;
        }
        const cnt = slot.querySelector('[data-consensus-count]');
        if (cnt) cnt.textContent = String(remaining);
      };

      const upsertProposal = (proposal, sourceRefId) => {
        const slot = getSlot();
        if (!slot || !proposal?.id) return;
        if (proposal.kind === 'link_source' && proposal.viewerVote === 'yes') {
          removeProposalRow(slot, proposal.id);
          return;
        }
        const labels = readLabels(slot);
        const sec = ensureSection(slot, labels);
        const list = sec.querySelector('[data-work-consensus-list]');
        if (!list) return;
        let row = list.querySelector('[data-consensus-proposal="' + escAttr(proposal.id) + '"]');
        if (row) {
          updateRowState(row, proposal, labels);
          return;
        }
        const srcNames = ${srcNamesJs};
        const ns = String(proposal.sourceNamespace || '').toLowerCase();
        const srcRow = sourceRefId ? document.querySelector('[data-source-ref-id="' + escAttr(sourceRefId) + '"]') : null;
        const sourceName = srcRow?.getAttribute('data-source-name') || srcNames[ns] || proposal.sourceNamespace || '';
        const linkSourceLabel = proposal.targetWorkTitle ? (sourceName + ' · ' + proposal.targetWorkTitle) : sourceName;
        const summaryText = proposal.kind === 'split'
          ? fmt(labels.splitSummary, { source: sourceName })
          : proposal.kind === 'link_source'
            ? fmt(labels.linkSourceSummary, { source: linkSourceLabel })
            : fmt(labels.mergeSummary, { title: proposal.targetWorkTitle || '' });

        row = document.createElement('div');
        row.className = 'pn-consensus-row';
        row.setAttribute('data-consensus-proposal', proposal.id);
        row.setAttribute('data-consensus-kind', proposal.kind || 'split');
        row.setAttribute('data-consensus-status', proposal.status || 'pending');

        const left = document.createElement('div');
        left.className = 'pn-consensus-row-left';
        const badge = document.createElement('span');
        badge.className = 'pn-source-pill pn-source-icon-only pn-consensus-badge';
        badge.setAttribute('data-source-ns', ns);
        badge.setAttribute('aria-hidden', 'true');
        badge.innerHTML = resolveSourceBadgeHtml(proposal, sourceRefId);

        const meta = document.createElement('div');
        meta.className = 'pn-consensus-meta';
        const titleLine = document.createElement('div');
        titleLine.className = 'pn-consensus-title-line';
        const extHref = proposal.kind === 'link_source' && /^https?:\\/\\//i.test(String(proposal.sourceCanonicalUrl || ''))
          ? String(proposal.sourceCanonicalUrl)
          : '';
        const titleEl = extHref ? document.createElement('a') : document.createElement('strong');
        if (extHref) {
          titleEl.href = extHref;
          titleEl.target = '_blank';
          titleEl.rel = 'noopener noreferrer';
          titleEl.className = 'pn-consensus-title-link';
        } else {
          titleEl.className = 'pn-consensus-title';
        }
        titleEl.textContent = summaryText;
        const disputedPill = document.createElement('span');
        disputedPill.className = 'pn-consensus-disputed-pill';
        disputedPill.setAttribute('data-consensus-disputed', '');
        disputedPill.textContent = labels.disputed || '';
        disputedPill.hidden = proposal.status !== 'disputed';
        titleLine.append(titleEl, disputedPill);

        const tally = document.createElement('span');
        tally.className = 'pn-consensus-tally';
        tally.setAttribute('data-consensus-tally', '');
        meta.append(titleLine, tally);
        left.append(badge, meta);

        const actions = document.createElement('div');
        actions.className = 'pn-consensus-actions';
        actions.setAttribute('role', 'group');
        actions.setAttribute('aria-label', summaryText);
        const mkBtn = (voteVal, labelText) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tp-btn-outline tp-btn-xs pn-consensus-btn';
          btn.setAttribute('data-consensus-vote', voteVal);
          btn.setAttribute('data-proposal-id', proposal.id);
          btn.setAttribute('aria-pressed', String(proposal.viewerVote === voteVal));
          btn.textContent = labelText || voteVal;
          return btn;
        };
        const yesLabel = proposal.kind === 'split' ? (labels.splitAgree || labels.agree) : labels.agree;
        const noLabel = proposal.kind === 'split' ? (labels.splitKeep || labels.oppose) : labels.oppose;
        actions.append(mkBtn('yes', yesLabel), mkBtn('no', noLabel));
        row.append(left, actions);
        list.prepend(row);
        updateRowState(row, proposal, labels);
        const cnt = sec.querySelector('[data-consensus-count]');
        if (cnt) cnt.textContent = String(list.querySelectorAll('[data-consensus-proposal]').length);
      };

      window.__tpUpsertConsensusProposal = upsertProposal;

      let voting = false;
      const submitVote = async (btn) => {
        if (voting) return;
        const slot = btn.closest('[data-work-consensus-slot]');
        const row = btn.closest('[data-consensus-proposal]');
        if (!slot || !row) return;
        const base = slot.getAttribute('data-base') || '';
        if (!isEditorBase(base)) return;
        const labels = readLabels(slot);
        if (dirty()) {
          toast({ message: labels.dirty || '', tone: 'error' });
          return;
        }
        const proposalId = btn.getAttribute('data-proposal-id') || row.getAttribute('data-consensus-proposal') || '';
        const vote = btn.getAttribute('data-consensus-vote');
        if (!proposalId || (vote !== 'yes' && vote !== 'no')) return;

        const pairBtns = Array.from(row.querySelectorAll('[data-consensus-vote]'));
        voting = true;
        pairBtns.forEach((b) => { b.disabled = true; });
        try {
          const res = await fetch(base + '/consensus-vote', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
            body: JSON.stringify({ proposalId, vote }),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid consensus-vote JSON response:', err);
            return null;
          });
          if (!res.ok || !data || data.ok === false) {
            const code = data?.error;
            if (code === 'consensus_ineligible_voter') {
              toast({ message: labels.ineligible || labels.failed, tone: 'error' });
            } else if (code === 'split_topic_privacy_conflict' || code === 'merge_topic_privacy_conflict') {
              toast({ message: labels.topicPrivacy || labels.failed, tone: 'error' });
            } else if (res.status === 404 || res.status === 409) {
              toast({
                message: labels.conflict || labels.failed,
                tone: 'error',
                actionLabel: labels.refresh,
                onAction: () => { if (dirty()) toast({ message: labels.dirty, tone: 'error' }); else location.reload(); },
              });
            } else {
              toast({ message: labels.failed || '', tone: 'error' });
            }
            return;
          }

          window.__tpClearSoftNavCache?.();
          if (data.status === 'merged') {
            navigateToWork(base, data.canonicalWorkSlug || data.workId || '', 'consensusMerged', labels);
            return;
          }
          if (data.status === 'split') {
            const targetSlug = data.redirectWorkPublicId || data.canonicalWorkSlug || '';
            const otherSlug = data.splitWorkSlug || data.workId || '';
            navigateToWork(base, targetSlug, 'consensusSplit', labels, otherSlug);
            return;
          }
          if (data.status === 'linked') {
            navigateToWork(base, data.canonicalWorkSlug || data.workId || '', 'consensusLinked', labels);
            return;
          }
          updateRowState(row, data, labels);
          toast({
            message: data.status === 'disputed' ? (labels.voteDisputed || labels.voteRecorded) : (labels.voteRecorded || ''),
            tone: data.status === 'disputed' ? 'info' : 'success',
          });
        } catch (err) {
          console.warn('[touched.page] Consensus vote failed:', err);
          toast({ message: labels.failed || '', tone: 'error' });
        } finally {
          voting = false;
          pairBtns.forEach((b) => { b.disabled = false; });
        }
      };

      document.addEventListener('click', (e) => {
        const btn = e.target?.closest?.('[data-consensus-vote]');
        if (!btn) return;
        e.preventDefault();
        void submitVote(btn);
      });
    })();
`;
}
