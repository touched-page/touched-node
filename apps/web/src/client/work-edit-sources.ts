import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';
import { ADULT_WORK_NAMESPACES } from '../utils/nsfw.js';
import { renderWorkEditAliasesScript } from './work-edit-aliases.js';
import { renderWorkEditBackdropPickerScript } from './work-edit-backdrop-picker.js';
import { renderWorkEditCoverPickerScript } from './work-edit-cover-picker.js';
import { renderWorkEditSourceRefreshScript } from './work-edit-source-refresh.js';

export function renderWorkEditSources(config: ClientScriptConfig): string {
  const srcNamesJs = cfgJs(config, 'TP_CFG.i18nStrings?.sourceNames || {}', config.i18nStrings.sourceNames);
  return `    (() => {
      const adultSourceNs = new Set(${JSON.stringify(ADULT_WORK_NAMESPACES)});
      const unlinkIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      const refreshIcon = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
      const extArrowIcon = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';
      const esc = (val) => String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const safeHref = (val) => (/^https?:\\/\\//i.test(String(val ?? '').trim()) ? String(val).trim() : '#');

      const setFeedback = (section, tone, message) => {
        const el = section.querySelector('[data-source-feedback]');
        if (!el) return;
        if (!message) {
          el.hidden = true;
          el.textContent = '';
          el.removeAttribute('data-tone');
          return;
        }
        el.setAttribute('data-tone', tone);
        el.textContent = message;
        el.hidden = false;
      };

      const buildUnlinkBtnHtml = (section, sourceRefId) => {
        const handle = section.getAttribute('data-handle') || '';
        const workId = section.getAttribute('data-work-id') || '';
        const unlinkLabel = section.getAttribute('data-unlink-label') || 'Unlink';
        const unlinkAction = '/@' + encodeURIComponent(handle) + '/works/' + encodeURIComponent(workId) + '/sources/' + encodeURIComponent(sourceRefId) + '/delete';
        return '<button type="submit" formaction="' + esc(unlinkAction) + '" formnovalidate class="pn-fp-action-btn is-danger pn-source-unlink-btn" data-source-unlink-btn="' + esc(sourceRefId) + '" title="' + esc(unlinkLabel) + '" aria-label="' + esc(unlinkLabel) + '">' + unlinkIcon + '<span class="sr-only">' + esc(unlinkLabel) + '</span></button>';
      };

      const buildWithdrawBtnHtml = (section, sourceRefId, proposalId) => {
        const handle = section.getAttribute('data-handle') || '';
        const workId = section.getAttribute('data-work-id') || '';
        const withdrawLabel = section.getAttribute('data-withdraw-label') || 'Withdraw pending source';
        const unlinkAction = '/@' + encodeURIComponent(handle) + '/works/' + encodeURIComponent(workId) + '/sources/' + encodeURIComponent(sourceRefId) + '/delete';
        return '<button type="submit" formaction="' + esc(unlinkAction) + '" formnovalidate class="pn-fp-action-btn is-danger pn-source-withdraw-btn" data-source-withdraw-btn="' + esc(proposalId) + '" data-source-withdraw-ref="' + esc(sourceRefId) + '" title="' + esc(withdrawLabel) + '" aria-label="' + esc(withdrawLabel) + '">' + unlinkIcon + '<span class="sr-only">' + esc(withdrawLabel) + '</span></button>';
      };

      const buildRefreshBtnHtml = (section, sourceRefId, sourceUrl) => {
        const label = section.getAttribute('data-refresh-label') || 'Refresh source metadata';
        return '<button type="button" class="pn-fp-action-btn tp-source-refresh-btn" data-source-refresh-btn="' + esc(sourceRefId) + '" data-source-url="' + esc(sourceUrl) + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + refreshIcon + '<span class="sr-only">' + esc(label) + '</span></button>';
      };

      const buildSourceRowHtml = (section, sr, canUnlink, meta) => {
        const srcNames = ${srcNamesJs};
        const ns = String(sr.namespace || '').toLowerCase();
        const pName = srcNames[ns] || sr.label || sr.namespace || '';
        const icon = typeof renderSourceBadgeSvgClient === 'function' ? renderSourceBadgeSvgClient(meta && meta.badge) : '';
        const isVerified = meta && typeof meta.verified === 'boolean' ? meta.verified : Boolean(srcNames[ns]);
        const isPending = Boolean(sr.isPendingConsensus || (meta && meta.pending));
        const personalBadgeLabel = section.getAttribute('data-personal-link-badge') || 'Personal link';
        const personalBadgeHint = section.getAttribute('data-personal-link-hint') || '';
        const pendingBadgeFallback = section.getAttribute('data-pending-consensus-badge') || personalBadgeLabel;
        const pendingProgressTpl = section.getAttribute('data-pending-progress-tpl') || '';
        const pendingBadgeHint = section.getAttribute('data-pending-consensus-hint') || '';
        const yesCount = typeof (meta && meta.yesCount) === 'number' ? meta.yesCount : sr.pendingYesCount;
        const quorum = typeof (meta && meta.quorum) === 'number' ? meta.quorum : sr.pendingQuorum;
        const pendingBadgeLabel =
          pendingProgressTpl && typeof yesCount === 'number' && typeof quorum === 'number' && quorum > 0
            ? pendingProgressTpl.replace('{yes}', String(yesCount)).replace('{quorum}', String(quorum))
            : pendingBadgeFallback;
        const rawId = String(sr.id || '');
        const withdrawProposalId = isPending
          ? String((meta && meta.proposalId) || sr.pendingProposalId || (rawId.startsWith('pending:') ? rawId.slice(8) : ''))
          : '';
        const statusBadgeHtml = isPending
          ? '<span class="pn-source-personal-badge pn-source-pending-badge" data-source-pending-badge="true" title="' + esc(pendingBadgeHint) + '">' + esc(pendingBadgeLabel) + '</span>'
          : isVerified
            ? ''
            : '<span class="pn-source-personal-badge" data-source-unverified="true" title="' + esc(personalBadgeHint) + '">' + esc(personalBadgeLabel) + '</span>';
        const fullRef = (sr.namespace || '') + ':' + (sr.externalId || '');
        const baseTooltip = (sr.label || pName) + ' · ' + (sr.externalId || '');
        const tooltip = isPending ? (baseTooltip + ' (' + pendingBadgeLabel + ')') : baseTooltip;
        const href = safeHref(sr.canonicalUrl);
        const rawCover = String(sr.extractedCoverUrl || '').trim();
        const coverAttr = /^https:\\/\\//i.test(rawCover) ? ' data-source-cover-url="' + esc(rawCover) + '"' : '';
        const rawBackdrop = String(sr.extractedBackdropUrl || '').trim();
        const backdropAttr = /^https:\\/\\//i.test(rawBackdrop) ? ' data-source-backdrop-url="' + esc(rawBackdrop) + '"' : '';
        const adultNs = adultSourceNs.has(ns);
        const sourceNsfw = adultNs || sr.isNsfw === true;
        const rowCanUnlink = canUnlink && !isPending;
        const canRefresh = isVerified && !isPending && Boolean((section.getAttribute('data-catalog-edge-url') || '').trim()) && href !== '#';
        const withdrawBtnHtml = isPending && withdrawProposalId ? buildWithdrawBtnHtml(section, sr.id, withdrawProposalId) : '';
        const actionsHtml = canRefresh || rowCanUnlink || withdrawBtnHtml
          ? '<div class="pn-source-row-actions">' + (canRefresh ? buildRefreshBtnHtml(section, sr.id, href) : '') + (rowCanUnlink ? buildUnlinkBtnHtml(section, sr.id) : '') + withdrawBtnHtml + '</div>'
          : '';
        const titleAttr = sr.extractedTitle ? ' data-source-title="' + esc(sr.extractedTitle) + '"' : '';
        const yearAttr = Number(sr.extractedReleaseYear) > 0 ? ' data-source-year="' + esc(sr.extractedReleaseYear) + '"' : '';
        const proposalAttr = withdrawProposalId ? ' data-pending-proposal-id="' + esc(withdrawProposalId) + '"' : '';
        const pillHtml = '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only" data-source-ns="' + esc(ns) + '" data-source-namespace="' + esc(sr.namespace || '') + '" data-source-verified="' + (isVerified ? 'true' : 'false') + '"' + (isPending ? ' data-source-pending="true"' : '') + ' title="' + esc(tooltip) + '" aria-label="' + esc(tooltip) + '">' + icon + '<span class="sr-only">' + esc(fullRef) + '</span></a>';
        return '<div class="pn-edit-source-row" data-source-ref-id="' + esc(sr.id) + '" data-source-verified="' + (isVerified ? 'true' : 'false') + '" data-source-pending="' + (isPending ? 'true' : 'false') + '"' + proposalAttr + ' data-source-ns="' + esc(ns) + '" data-source-ext-id="' + esc(sr.externalId || '') + '" data-source-url="' + esc(href) + '"' + titleAttr + yearAttr + ' data-source-name="' + esc(pName) + '" data-source-adult="' + (adultNs ? 'true' : 'false') + '" data-source-nsfw="' + (sourceNsfw ? 'true' : 'false') + '"' + coverAttr + backdropAttr + '>' +
          '<div class="pn-edit-source-row-left">' +
            pillHtml +
            '<div class="pn-edit-source-meta">' +
              '<strong class="pn-edit-source-name">' + esc(pName) + '</strong>' + statusBadgeHtml +
              '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="tp-link-muted pn-source-id-link">' + esc(fullRef) + ' ' + extArrowIcon + '</a>' +
            '</div>' +
          '</div>' +
          actionsHtml +
        '</div>';
      };

      const syncSourcesUi = (section) => {
        const listEl = section.querySelector('[data-work-sources-list]');
        if (!listEl) return;
        const rows = Array.from(listEl.querySelectorAll('.pn-edit-source-row'));
        const countEl = section.querySelector('[data-sources-count]');
        if (countEl) countEl.textContent = String(rows.length);

        const confirmedCount = rows.filter((r) => r.getAttribute('data-source-pending') !== 'true').length;
        const canUnlink = confirmedCount > 1;
        rows.forEach((row) => {
          const isPendingRow = row.getAttribute('data-source-pending') === 'true';
          const existingBtn = row.querySelector('[data-source-unlink-btn]');
          if (canUnlink && !isPendingRow && !existingBtn) {
            const refId = row.getAttribute('data-source-ref-id') || '';
            if (refId) {
              const wrap = row.querySelector('.pn-source-row-actions');
              if (wrap) wrap.insertAdjacentHTML('beforeend', buildUnlinkBtnHtml(section, refId));
              else row.insertAdjacentHTML('beforeend', '<div class="pn-source-row-actions">' + buildUnlinkBtnHtml(section, refId) + '</div>');
            }
          } else if ((!canUnlink || isPendingRow) && existingBtn) {
            const wrap = existingBtn.closest('.pn-source-row-actions');
            existingBtn.remove();
            if (wrap && wrap.children.length === 0) wrap.remove();
          }
        });

        const sidebarWrap = document.querySelector('[data-edit-sidebar-sources]');
        if (sidebarWrap) {
          if (typeof window.__tpCloseSourceEditionsPopover === 'function') window.__tpCloseSourceEditionsPopover();
          const addBtn = sidebarWrap.querySelector('.pn-sidebar-source-add-btn');
          sidebarWrap.querySelectorAll('.pn-source-pill').forEach((pill) => pill.remove());
          const pendingLbl = section.getAttribute('data-pending-consensus-badge') || '';
          const srcEntries = rows.map((row) => {
            const pill = row.querySelector('.pn-source-pill');
            const link = row.querySelector('.pn-source-id-link');
            const ns = row.getAttribute('data-source-ns') || pill?.getAttribute('data-source-ns') || 'web';
            const extId = row.getAttribute('data-source-ext-id') || '';
            const url = row.getAttribute('data-source-url') || pill?.getAttribute('href') || link?.getAttribute('href') || '';
            const name = row.getAttribute('data-source-name') || ns;
            const title = row.getAttribute('data-source-title') || '';
            const year = Number(row.getAttribute('data-source-year') || '0') || undefined;
            const pending = row.getAttribute('data-source-pending') === 'true';
            const iconSvg = pill?.querySelector('svg');
            return { ns, externalId: extId, label: ns + ':' + extId, url, name, title, year, verified: row.getAttribute('data-source-verified') !== 'false', ...(pending ? { pending: true, pendingLabel: pendingLbl } : {}), iconHtml: iconSvg ? iconSvg.outerHTML : '' };
          });
          const groupedHtml = typeof renderGroupedSourcePillsClient === 'function' ? renderGroupedSourcePillsClient(srcEntries, '') : '';
          if (groupedHtml) {
            if (addBtn) addBtn.insertAdjacentHTML('beforebegin', groupedHtml);
            else sidebarWrap.insertAdjacentHTML('beforeend', groupedHtml);
          }
        }
        if (typeof CustomEvent === 'function') {
          document.dispatchEvent(new CustomEvent('tp:work-sources-changed', { detail: { section } }));
        }
      };

      const submitLinkSource = async (section) => {
        const input = section.querySelector('[data-source-link-input]');
        const submitBtn = section.querySelector('[data-source-link-submit]');
        if (!input || !submitBtn || submitBtn.disabled) return;
        const sourceInput = (input.value || '').trim();
        if (!sourceInput) {
          setFeedback(section, 'error', section.getAttribute('data-empty-msg') || '');
          input.focus();
          return;
        }
        const actionUrl = submitBtn.getAttribute('formaction') || section.getAttribute('data-link-action') || '';
        if (!actionUrl) return;

        submitBtn.disabled = true;
        submitBtn.textContent = section.getAttribute('data-linking-label') || submitBtn.textContent;
        try {
          const res = await fetch(actionUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-requested-with': 'fetch' },
            body: JSON.stringify({ sourceInput }),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid source link JSON response:', err);
            return null;
          });
          if (!res.ok || !data || !data.ok) {
            setFeedback(section, 'error', (data && (data.error || data.message)) || section.getAttribute('data-error-msg') || '');
            return;
          }
          const tone = data.status === 'proposed' ? 'info' : 'success';
          setFeedback(section, tone, data.message || '');
          input.value = '';
          const isOwnPendingLink = Boolean(data.proposal && data.proposal.kind === 'link_source' && data.proposal.viewerVote === 'yes');
          if (data.status === 'proposed' && data.proposal && !isOwnPendingLink && typeof window.__tpUpsertConsensusProposal === 'function') {
            window.__tpUpsertConsensusProposal(data.proposal);
          }

          const handle = section.getAttribute('data-handle') || '';
          const currentWorkId = section.getAttribute('data-work-id') || '';
          if (data.status === 'merged' && data.canonicalKey && data.canonicalKey !== currentWorkId) {
            if (typeof window !== 'undefined' && typeof window.happyDOM === 'undefined') {
              const curParams = new URLSearchParams(location.search);
              const fromPage = curParams.get('from') || 'library';
              location.assign(
                '/@' + encodeURIComponent(handle) +
                '/works/' + encodeURIComponent(data.canonicalKey) +
                '/edit?tab=media&from=' + encodeURIComponent(fromPage) +
                '&sourceStatus=merged&sourceMsg=' + encodeURIComponent(data.message || ''),
              );
              return;
            }
          }

          const insertedRef = data.sourceRef && (data.status === 'linked' || data.status === 'merged')
            ? data.sourceRef
            : (data.status === 'proposed' && data.pendingSourceRef ? data.pendingSourceRef : null);
          if (insertedRef) {
            const listEl = section.querySelector('[data-work-sources-list]');
            if (listEl) {
              const refNs = String(insertedRef.namespace || '').toLowerCase();
              const refExt = String(insertedRef.externalId || '');
              const exists = Array.from(listEl.querySelectorAll('[data-source-ref-id]')).some((el) =>
                el.getAttribute('data-source-ref-id') === insertedRef.id ||
                (refNs && refExt && el.getAttribute('data-source-ns') === refNs && el.getAttribute('data-source-ext-id') === refExt),
              );
              if (!exists) {
                listEl.insertAdjacentHTML('beforeend', buildSourceRowHtml(section, insertedRef, true, {
                  verified: data.verified,
                  badge: data.badge,
                  pending: Boolean(insertedRef.isPendingConsensus),
                  proposalId: data.proposalId || (data.proposal && data.proposal.id) || '',
                  yesCount: data.consensus && data.consensus.yesCount,
                  quorum: data.consensus && data.consensus.quorum,
                }));
              }
            }
            syncSourcesUi(section);
          }
        } catch (error) {
          console.warn('[touched.page] Source link request failed:', error);
          setFeedback(section, 'error', section.getAttribute('data-error-msg') || '');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = section.getAttribute('data-link-btn-label') || submitBtn.textContent;
        }
      };

      const sourceToastKey = 'tp-editor-source-toast-v1';
      const hasToastFn = () => typeof showToast === 'function' || (typeof window !== 'undefined' && typeof window.tpShowToast === 'function');
      const emitToast = (opts) => {
        if (typeof showToast === 'function') showToast(opts);
        else if (typeof window !== 'undefined' && typeof window.tpShowToast === 'function') window.tpShowToast(opts);
      };
      const consumeSourceToast = () => {
        try {
          const raw = window.sessionStorage.getItem(sourceToastKey);
          if (!raw) return;
          window.sessionStorage.removeItem(sourceToastKey);
          const item = JSON.parse(raw);
          if (!item || !item.message || (item.expires && item.expires <= Date.now())) return;
          const opts = { message: item.message, tone: item.tone || 'success' };
          if (item.actionLabel && item.actionHref) {
            opts.actionLabel = item.actionLabel;
            opts.actionHref = item.actionHref;
            opts.durationMs = 6500;
          }
          emitToast(opts);
        } catch (err) {
          console.warn('[touched.page] Source toast consume failed:', err);
        }
      };

      const resolveUnlinkErrorMsg = (section, data) => {
        const code = data && data.error;
        if (code === 'shared_split_forbidden') return section.getAttribute('data-ineligible-msg') || (data && data.message) || section.getAttribute('data-error-msg') || '';
        if (code === 'split_topic_privacy_conflict') return section.getAttribute('data-topic-privacy-msg') || (data && data.message) || section.getAttribute('data-error-msg') || '';
        if (code === 'merge_requires_ownership' || code === 'own_work_required') return section.getAttribute('data-must-own-msg') || (data && data.message) || section.getAttribute('data-error-msg') || '';
        return (data && (data.message || data.error)) || section.getAttribute('data-error-msg') || '';
      };

      const submitUnlinkSource = async (btn) => {
        const section = btn.closest('[data-work-sources-section]');
        if (!section || btn.disabled) return;
        const unlinkUrl = btn.getAttribute('formaction') || '';
        const sourceRefId = btn.getAttribute('data-source-unlink-btn') || '';
        if (!unlinkUrl || !sourceRefId) return;

        btn.disabled = true;
        try {
          const res = await fetch(unlinkUrl, {
            method: 'POST',
            headers: { 'accept': 'application/json', 'x-requested-with': 'fetch' },
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid source unlink JSON response:', err);
            return null;
          });
          if (!res.ok || !data || !data.ok) {
            btn.disabled = false;
            const errMsg = resolveUnlinkErrorMsg(section, data);
            setFeedback(section, 'error', errMsg);
            if (errMsg) emitToast({ message: errMsg, tone: 'error' });
            return;
          }
          if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          if (data.status === 'split_proposed') {
            btn.disabled = false;
            if (data.proposal && typeof window.__tpUpsertConsensusProposal === 'function') {
              window.__tpUpsertConsensusProposal(data.proposal, sourceRefId);
            }
            const proposedMsg = section.getAttribute('data-split-proposed-msg') || data.message || '';
            if (hasToastFn() && proposedMsg) {
              setFeedback(section, '', '');
              emitToast({ message: proposedMsg, tone: 'info' });
            } else {
              setFeedback(section, 'info', proposedMsg);
            }
            return;
          }
          if (data.status === 'split') {
            const handle = section.getAttribute('data-handle') || '';
            const currentWorkId = section.getAttribute('data-work-id') || '';
            const otherSlug = data.splitWorkSlug || data.splitWorkPublicId || '';
            const otherHref = data.splitWorkUrl || (otherSlug ? '/works/' + encodeURIComponent(otherSlug) : '');
            const redirectSlug = data.redirectWorkPublicId || '';
            const splitMsg = section.getAttribute('data-split-success-msg') || data.message || '';
            const viewLabel = section.getAttribute('data-view-work-label') || 'View →';
            if (redirectSlug && redirectSlug !== currentWorkId) {
              try {
                window.sessionStorage.setItem(sourceToastKey, JSON.stringify({
                  message: splitMsg, tone: 'success', ...(otherHref ? { actionLabel: viewLabel, actionHref: otherHref } : {}), expires: Date.now() + 30000,
                }));
              } catch (err) {
                console.warn('[touched.page] Source toast storage unavailable:', err);
              }
              const curParams = new URLSearchParams(location.search);
              curParams.set('tab', 'media');
              for (const key of ['saved', 'sourceStatus', 'sourceMsg']) curParams.delete(key);
              const nextEditUrl = '/@' + encodeURIComponent(handle) + '/works/' + encodeURIComponent(redirectSlug) + '/edit?' + curParams.toString();
              if (typeof window !== 'undefined' && (typeof window.happyDOM === 'undefined' || (location && typeof location.assign === 'function' && location.assign.mock))) {
                location.assign(nextEditUrl);
                return;
              }
            }
            Array.from(section.querySelectorAll('[data-source-ref-id]')).forEach((row) => {
              if (row.getAttribute('data-source-ref-id') === sourceRefId) row.remove();
            });
            syncSourcesUi(section);
            if (hasToastFn() && splitMsg) {
              setFeedback(section, '', '');
              emitToast(otherHref ? { message: splitMsg, tone: 'success', actionLabel: viewLabel, actionHref: otherHref, durationMs: 6500 } : { message: splitMsg, tone: 'success' });
            } else {
              setFeedback(section, 'success', splitMsg);
            }
            return;
          }
          Array.from(section.querySelectorAll('[data-source-ref-id]')).forEach((row) => {
            if (row.getAttribute('data-source-ref-id') === sourceRefId) row.remove();
          });
          syncSourcesUi(section);
          const okMsg = data.message || section.getAttribute(data.status === 'withdrawn' ? 'data-withdrawn-msg' : 'data-unlinked-msg') || '';
          setFeedback(section, 'success', okMsg);
          if (okMsg) emitToast({ message: okMsg, tone: 'success' });
        } catch (error) {
          console.warn('[touched.page] Source unlink request failed:', error);
          btn.disabled = false;
          const errMsg = section.getAttribute('data-error-msg') || '';
          setFeedback(section, 'error', errMsg);
          if (errMsg) emitToast({ message: errMsg, tone: 'error' });
        }
      };

      const submitWithdrawPendingSource = async (btn) => {
        const section = btn.closest('[data-work-sources-section]');
        if (!section || btn.disabled) return;
        const proposalId = btn.getAttribute('data-source-withdraw-btn') || '';
        const sourceRefId = btn.getAttribute('data-source-withdraw-ref') || '';
        const voteAction = section.getAttribute('data-consensus-vote-action') || '';
        if (!proposalId || !voteAction) return;

        btn.disabled = true;
        try {
          const res = await fetch(voteAction, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'accept': 'application/json',
              'x-requested-with': 'fetch',
            },
            body: JSON.stringify({ proposalId, vote: 'withdraw' }),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid source withdraw JSON response:', err);
            return null;
          });
          if (!res.ok || !data || !data.ok) {
            btn.disabled = false;
            const errMsg = (data && (data.message || data.error)) || section.getAttribute('data-error-msg') || '';
            if (typeof showToast === 'function' && errMsg) showToast({ message: errMsg, tone: 'error' });
            else setFeedback(section, 'error', errMsg);
            return;
          }
          const targetRow = btn.closest('.pn-edit-source-row');
          if (targetRow) targetRow.remove();
          else if (sourceRefId) {
            Array.from(section.querySelectorAll('[data-source-ref-id]')).forEach((row) => {
              if (row.getAttribute('data-source-ref-id') === sourceRefId) row.remove();
            });
          }
          syncSourcesUi(section);
          setFeedback(section, '', '');
          if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          if (data.proposal && typeof window.__tpUpsertConsensusProposal === 'function') {
            window.__tpUpsertConsensusProposal(data.proposal);
          }
          const okMsg = section.getAttribute('data-withdrawn-msg') || '';
          if (typeof showToast === 'function' && okMsg) {
            showToast({ message: okMsg, tone: 'success' });
          } else if (okMsg) {
            setFeedback(section, 'success', okMsg);
          }
        } catch (error) {
          console.warn('[touched.page] Pending source withdraw failed:', error);
          btn.disabled = false;
          const errMsg = section.getAttribute('data-error-msg') || '';
          if (typeof showToast === 'function' && errMsg) showToast({ message: errMsg, tone: 'error' });
          else setFeedback(section, 'error', errMsg);
        }
      };

      document.addEventListener('click', (e) => {
        const linkBtn = e.target.closest('[data-source-link-submit]');
        if (linkBtn) {
          e.preventDefault();
          const section = linkBtn.closest('[data-work-sources-section]');
          if (section) submitLinkSource(section);
          return;
        }
        const unlinkBtn = e.target.closest('[data-source-unlink-btn]');
        if (unlinkBtn) {
          e.preventDefault();
          submitUnlinkSource(unlinkBtn);
          return;
        }
        const withdrawBtn = e.target.closest('[data-source-withdraw-btn]');
        if (withdrawBtn) {
          e.preventDefault();
          submitWithdrawPendingSource(withdrawBtn);
          return;
        }
        const focusTrigger = e.target.closest('[data-focus-source-input]');
        if (focusTrigger) {
          const mediaPanel = document.querySelector('[data-work-edit-panel="media"]');
          if (mediaPanel && !mediaPanel.hidden) {
            const sourceInput = mediaPanel.querySelector('[data-source-link-input]');
            const sourcesSec = mediaPanel.querySelector('[data-work-sources-section]');
            if (sourcesSec && typeof sourcesSec.scrollIntoView === 'function') {
              sourcesSec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            if (sourceInput) sourceInput.focus();
          }
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && e.target && e.target.matches && e.target.matches('[data-source-link-input]')) {
          e.preventDefault();
          const section = e.target.closest('[data-work-sources-section]');
          if (section) submitLinkSource(section);
        }
      });
      consumeSourceToast();
    })();
${renderWorkEditAliasesScript()}${renderWorkEditCoverPickerScript()}${renderWorkEditBackdropPickerScript()}${renderWorkEditSourceRefreshScript()}`;
}
