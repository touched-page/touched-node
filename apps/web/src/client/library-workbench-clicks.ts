import { t } from '../i18n.js';
import type { ClientScriptConfig } from './index.js';
import { cfgJs, isStaticRuntimeConfig } from './runtime-config.js';
export function renderLibraryWorkbenchClicks(config?: ClientScriptConfig): Record<string, string> {
  const staticMode = isStaticRuntimeConfig(config);
  const saveFailedJs = cfgJs(config, "TP_CFG.i18nStrings?.saveFailed || ''", staticMode ? '' : t('saveFailed'));
  const emptyHistoryJs = cfgJs(config, "TP_CFG.i18nStrings?.emptyHistory || ''", staticMode ? '' : t('library.emptyHistory'));
  return {
    work: `      const resetFieldBtn = e.target.closest('[data-reset-field-btn]');
      if (resetFieldBtn) {
        e.preventDefault();
        const wrap = resetFieldBtn.closest('.pn-edit-input-with-reset');
        const inp = wrap ? wrap.querySelector('input') : null;
        if (inp) {
          inp.value = '';
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return;
      }
      const removeWorkTopicBtn = e.target.closest('[data-remove-work-topic]');
      if (removeWorkTopicBtn) {
        e.preventDefault();
        const row = removeWorkTopicBtn.closest('[data-topic-edit-row]');
        if (row) {
          row.remove();
          syncWorkEditTopicsDom(true);
        }
        return;
      }
      const removeTagBtn = e.target.closest('[data-remove-tag]');
      if (removeTagBtn) {
        e.preventDefault();
        const tagToRemove = removeTagBtn.getAttribute('data-remove-tag');
        const { workId, isOwner } = getWorkbenchMeta();
        if (workId && isOwner && tagToRemove) {
          const activeItem = document.querySelector('[data-pn-work-select="' + workId + '"]');
          let tags = [];
          try { tags = JSON.parse(activeItem?.getAttribute('data-pn-tags') || '[]'); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
          const nextTags = tags.filter((t) => t !== tagToRemove);
          renderStageTagsDom(nextTags, isOwner);
          saveInlineMark({ tags: nextTags });
        }
        return;
      }
      const addTagBtn = e.target.closest('[data-add-tag-btn]');
      if (addTagBtn) {
        e.preventDefault();
        commitWorkEditDraftTags(document.querySelector('[data-tag-draft-input]'));
        return;
      }
      const toggleTagSug = e.target.closest('[data-toggle-tag-sug]');
      if (toggleTagSug) {
        e.preventDefault();
        const tg = toggleTagSug.getAttribute('data-toggle-tag-sug') || '';
        if (tg) addWorkEditTopicRow(tg, true);
        return;
      }
      const addPersonalTagBtn = e.target.closest('[data-add-personal-tag-btn]');
      if (addPersonalTagBtn) { e.preventDefault(); commitPersonalTagDraft(document.querySelector('[data-personal-tag-input]')); return; }
      const removePersonalTagBtn = e.target.closest('[data-remove-personal-tag]');
      if (removePersonalTagBtn) {
        e.preventDefault();
        const tg = removePersonalTagBtn.getAttribute('data-remove-personal-tag') || '';
        if (tg) removePersonalTagChip(tg, true);
        return;
      }
      const togglePersonalTagSug = e.target.closest('[data-toggle-personal-tag-sug]');
      if (togglePersonalTagSug) {
        e.preventDefault();
        const tg = togglePersonalTagSug.getAttribute('data-toggle-personal-tag-sug') || '';
        if (tg) addPersonalTagChip(tg, true);
        return;
      }
      const stageFilterTag = e.target.closest('[data-stage-filter-tag]');
      if (stageFilterTag) {
        const filterRoot = document.getElementById('pn-filter-popover') || document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
        const targetTag = stageFilterTag.getAttribute('data-stage-filter-tag') || '';
        const matchingPill = filterRoot && targetTag
          ? Array.from(filterRoot.querySelectorAll('.pn-filter-pill[data-pn-filter-tag]')).find((p) => p.getAttribute('data-pn-filter-tag') === targetTag)
          : null;
        if (matchingPill) {
          e.preventDefault();
          const nextPressed = matchingPill.getAttribute('aria-pressed') !== 'true';
          matchingPill.setAttribute('aria-pressed', String(nextPressed));
          matchingPill.classList.toggle('is-selected', nextPressed);
          applyLibraryFilters();
          return;
        }
      }
      const stageTierClick = e.target.closest('#pn-stage-tier');
      if (stageTierClick) {
        const { isOwner } = getWorkbenchMeta();
        if (isOwner) {
          openStageDialog(document.getElementById('pn-stage-edit-dialog'));
          const inlineSelect = document.querySelector('[data-inline-tier-select]');
          if (inlineSelect) { inlineSelect.focus(); }
          return;
        }
      }
      const stageStatusClick = e.target.closest('#pn-stage-status');
      if (stageStatusClick && !e.target.matches('[data-inline-status-input]')) {
        const { isOwner } = getWorkbenchMeta();
        if (isOwner) {
          openStageDialog(document.getElementById('pn-stage-edit-dialog'));
          const inlineInput = document.querySelector('[data-inline-status-input]');
          if (inlineInput) { inlineInput.focus(); }
          return;
        }
      }
      const deleteTriggerBtn = e.target.closest('[data-fp-delete-btn], [data-delete-topic-btn], [data-delete-work-btn], [data-revoke-key-btn], [data-blog-delete-article], [data-delete-article-btn], [data-delete-article]');
      if (deleteTriggerBtn && deleteTriggerBtn.getAttribute('data-delete-confirmed') !== 'true') {
        const confirmDlg = document.getElementById('pn-edit-confirm-dialog');
        if (confirmDlg) {
          e.preventDefault();
          e.stopPropagation();
          confirmDlg._pendingDeleteBtn = deleteTriggerBtn;
          confirmDlg._pendingRestoreBtn = null;
          confirmDlg._pendingSwitchTab = null;
          confirmDlg._pendingLeaveHref = null;
          const titleEl = confirmDlg.querySelector('[data-confirm-title]');
          const descEl = confirmDlg.querySelector('[data-confirm-desc]');
          const discardBtn = confirmDlg.querySelector('[data-confirm-discard]');
          const primaryBtn = confirmDlg.querySelector('[data-confirm-primary]');
          const isRevoke = deleteTriggerBtn.hasAttribute('data-revoke-key-btn');
          const isPostDelete = deleteTriggerBtn.hasAttribute('data-blog-delete-article') || deleteTriggerBtn.hasAttribute('data-delete-article-btn') || deleteTriggerBtn.hasAttribute('data-delete-article');
          if (titleEl) {
            titleEl.textContent = isRevoke
              ? (confirmDlg.getAttribute('data-revoke-label') || '')
              : isPostDelete
                ? (confirmDlg.getAttribute('data-del-post-title') || confirmDlg.getAttribute('data-del-title') || '')
                : (confirmDlg.getAttribute('data-del-title') || '');
          }
          if (descEl) {
            if (isRevoke) {
              descEl.textContent = confirmDlg.getAttribute('data-del-key-desc') || '';
            } else if (isPostDelete) {
              const liveTitleIn = deleteTriggerBtn.closest('form')?.querySelector('input[name="title"]');
              const postTitle = ((liveTitleIn && liveTitleIn.value) || deleteTriggerBtn.getAttribute('data-delete-title') || '').trim();
              const titledTpl = confirmDlg.getAttribute('data-del-post-desc-titled') || '';
              descEl.textContent = postTitle && titledTpl ? titledTpl.replace('{title}', postTitle) : (confirmDlg.getAttribute('data-del-post-desc') || '');
            } else if (deleteTriggerBtn.hasAttribute('data-fp-delete-btn')) {
              descEl.textContent = confirmDlg.getAttribute('data-del-fp-desc') || '';
            } else if (deleteTriggerBtn.hasAttribute('data-delete-work-btn')) {
              descEl.textContent = confirmDlg.getAttribute('data-del-work-desc') || '';
            } else {
              descEl.textContent = confirmDlg.getAttribute('data-del-topic-desc') || '';
            }
          }
          if (discardBtn) {
            discardBtn.hidden = false;
            discardBtn.textContent = confirmDlg.getAttribute('data-cancel-label') || '';
            discardBtn.classList.remove('pn-btn-danger');
          }
          if (primaryBtn) {
            primaryBtn.textContent = confirmDlg.getAttribute(isRevoke ? 'data-revoke-label' : 'data-del-btn') || '';
            primaryBtn.classList.add('pn-btn-danger-solid');
          }
          openStageDialog(confirmDlg);
          if (discardBtn) discardBtn.focus();
          return;
        }
      }
      const confirmCancelBtn = e.target.closest('[data-confirm-cancel]');
      if (confirmCancelBtn) {
        e.preventDefault();
        const confirmDlg = document.getElementById('pn-edit-confirm-dialog');
        if (confirmDlg) {
          confirmDlg._pendingDeleteBtn = null;
          confirmDlg._pendingRestoreBtn = null;
          confirmDlg._pendingSwitchTab = null;
          confirmDlg._pendingLeaveHref = null;
          closeStageDialog(confirmDlg);
        }
        return;
      }
      const confirmDiscardBtn = e.target.closest('[data-confirm-discard]');
      if (confirmDiscardBtn) {
        e.preventDefault();
        const confirmDlg = document.getElementById('pn-edit-confirm-dialog');
        if (confirmDlg?._pendingRestoreBtn || confirmDlg?._pendingDeleteBtn) {
          confirmDlg._pendingRestoreBtn = null;
          confirmDlg._pendingDeleteBtn = null;
          closeStageDialog(confirmDlg);
          return;
        }
        const nextTab = confirmDlg?._pendingSwitchTab;
        const leaveHref = confirmDlg?._pendingLeaveHref;
        const activePanel = document.querySelector('[data-work-edit-panel]:not([hidden])');
        if (activePanel) resetWorkEditPanelInputs(activePanel);
        if (confirmDlg) {
          confirmDlg._pendingSwitchTab = null;
          confirmDlg._pendingLeaveHref = null;
          closeStageDialog(confirmDlg);
        }
        if (leaveHref) {
          document.querySelector('[data-settings-profile-form]')?.removeAttribute('data-form-dirty');
          document.querySelectorAll('[data-work-edit-panel]').forEach((p) => resetWorkEditPanelInputs(p));
          location.href = leaveHref;
          return;
        }
        if (nextTab) activateWorkEditTab(nextTab);
        return;
      }
      const confirmPrimaryBtn = e.target.closest('[data-confirm-primary]');
      if (confirmPrimaryBtn) {
        e.preventDefault();
        const confirmDlg = document.getElementById('pn-edit-confirm-dialog');
        if (!confirmDlg) return;
        const pendingRestore = confirmDlg._pendingRestoreBtn;
        const pendingDel = confirmDlg._pendingDeleteBtn;
        const pendingTab = confirmDlg._pendingSwitchTab;
        const pendingLeave = confirmDlg._pendingLeaveHref;
        confirmDlg._pendingRestoreBtn = null;
        confirmDlg._pendingDeleteBtn = null;
        confirmDlg._pendingSwitchTab = null;
        confirmDlg._pendingLeaveHref = null;
        closeStageDialog(confirmDlg);
        if (pendingRestore) {
          pendingRestore.setAttribute('data-restore-confirmed', 'true');
          pendingRestore.click();
          return;
        }
        if (pendingDel) {
          pendingDel.setAttribute('data-delete-confirmed', 'true');
          pendingDel.click();
          return;
        }
        if (pendingLeave) {
          const settingsForm = document.querySelector('[data-settings-profile-form]');
          const form = settingsForm || document.querySelector('[data-work-edit-form]');
          if (form) {
            const draftIn = form.querySelector('[data-tag-draft-input]');
            if (draftIn && draftIn.value.trim()) commitWorkEditDraftTags(draftIn);
            const pTagIn = form.querySelector('[data-personal-tag-input]');
            if (pTagIn && pTagIn.value.trim()) commitPersonalTagDraft(pTagIn);
            const showSaveError = (message) => {
              if (settingsForm) settingsForm.setAttribute('data-form-dirty', 'true');
              const shell = document.querySelector('.tp-settings-shell, .pn-edit-shell');
              if (!shell) return;
              let toast = shell.querySelector('.tp-settings-toast');
              if (!toast) {
                toast = document.createElement('p');
                toast.className = 'tp-settings-toast'; toast.setAttribute('role', 'status');
                shell.prepend(toast);
              }
              toast.textContent = message || ${saveFailedJs};
            };
            fetch(form.action, {
              method: 'POST',
              headers: { accept: settingsForm ? 'text/html' : 'application/json' },
              body: new FormData(form),
            }).then(async (res) => {
              if (!res.ok) {
                const template = document.createElement('template');
                template.innerHTML = await res.text();
                showSaveError(template.content.querySelector('.tp-settings-toast')?.textContent?.trim());
                return;
              }
              if (settingsForm) settingsForm.removeAttribute('data-form-dirty');
              location.href = pendingLeave;
            }).catch(error => {
              console.warn('[touched.page] Save before leaving failed:', error);
              showSaveError();
            });
          } else {
            location.href = pendingLeave;
          }
          return;
        }
        if (pendingTab) {
          const switchTabIn = document.querySelector('[data-work-edit-switch-tab]');
          if (switchTabIn) switchTabIn.value = pendingTab || '';
          const form = document.querySelector('[data-work-edit-form]');
          if (form) {
            const draftIn = form.querySelector('[data-tag-draft-input]');
            if (draftIn && draftIn.value.trim()) commitWorkEditDraftTags(draftIn);
            const pTagIn = form.querySelector('[data-personal-tag-input]');
            if (pTagIn && pTagIn.value.trim()) commitPersonalTagDraft(pTagIn);
            if (typeof form.requestSubmit === 'function') form.requestSubmit();
            else form.submit();
          }
          return;
        }
        return;
      }
      const openUnsavedDialog = (confirmDlg, opts) => {
        confirmDlg._pendingRestoreBtn = null;
        confirmDlg._pendingDeleteBtn = null;
        confirmDlg._pendingSwitchTab = opts.switchTab || null;
        confirmDlg._pendingLeaveHref = opts.leaveHref || null;
        const titleEl = confirmDlg.querySelector('[data-confirm-title]');
        const descEl = confirmDlg.querySelector('[data-confirm-desc]');
        const discardBtn = confirmDlg.querySelector('[data-confirm-discard]');
        const primaryBtn = confirmDlg.querySelector('[data-confirm-primary]');
        if (titleEl) titleEl.textContent = confirmDlg.getAttribute('data-unsaved-title') || '';
        if (descEl) descEl.textContent = confirmDlg.getAttribute('data-unsaved-desc') || '';
        if (discardBtn) { discardBtn.hidden = false; discardBtn.textContent = confirmDlg.getAttribute('data-discard-label') || ''; discardBtn.classList.add('pn-btn-danger'); }
        if (primaryBtn) { primaryBtn.textContent = confirmDlg.getAttribute('data-save-switch-label') || ''; primaryBtn.classList.remove('pn-btn-danger-solid'); }
        openStageDialog(confirmDlg);
        if (primaryBtn) primaryBtn.focus();
      };
      const currentEditPill = e.target.closest('[data-work-edit-pill-current]');
      if (currentEditPill) { e.preventDefault(); return; }
      const leaveLink = e.target.closest('[data-work-edit-leave-link], .site-header a[href]:not([data-work-edit-tab]):not([data-work-edit-pill-current]):not([aria-current="page"]), .tp-settings-header a[href]');
      if (leaveLink) {
        const dirtyPanel = document.querySelector('[data-work-edit-panel][data-panel-dirty="true"]');
        const dirtySettings = document.querySelector('[data-settings-profile-form][data-form-dirty="true"]');
        const confirmDlg = document.getElementById('pn-edit-confirm-dialog');
        if ((dirtyPanel || dirtySettings) && confirmDlg) {
          e.preventDefault();
          openUnsavedDialog(confirmDlg, { leaveHref: leaveLink.getAttribute('href') || '/' });
          return;
        }
      }
      const fpEditToggle = e.target.closest('[data-fp-edit-toggle]');
      if (fpEditToggle) {
        e.preventDefault();
        const fpId = fpEditToggle.getAttribute('data-fp-edit-toggle') || '';
        const box = document.querySelector('[data-fp-edit-box="' + fpId + '"]');
        const displayEl = document.querySelector('[data-fp-display-content="' + fpId + '"]');
        if (box) { const nextOpen = box.hidden; box.hidden = !nextOpen; if (displayEl) displayEl.hidden = nextOpen; }
        return;
      }
      const fpEditCancel = e.target.closest('[data-fp-edit-cancel]');
      if (fpEditCancel) {
        e.preventDefault();
        const fpId = fpEditCancel.getAttribute('data-fp-edit-cancel') || '';
        const box = document.querySelector('[data-fp-edit-box="' + fpId + '"]');
        const displayEl = document.querySelector('[data-fp-display-content="' + fpId + '"]');
        if (box) box.hidden = true;
        if (displayEl) displayEl.hidden = false;
        return;
      }
      const editTabBtn = e.target.closest('[data-work-edit-tab]');
      if (editTabBtn) {
        e.preventDefault();
        const targetTab = editTabBtn.getAttribute('data-work-edit-tab') || 'general';
        const scopeForm = editTabBtn.closest('[data-work-edit-form]') || document;
        const isCreate = scopeForm !== document && scopeForm.getAttribute('data-work-editor-mode') === 'create';
        const activePanel = scopeForm.querySelector('[data-work-edit-panel]:not([hidden])');
        const currentTab = activePanel?.getAttribute('data-work-edit-panel') || 'general';
        const isDirty = !isCreate && activePanel && activePanel.getAttribute('data-panel-dirty') === 'true';
        if (targetTab === currentTab && !isDirty) return;
        if (isDirty) {
          const confirmDlg = document.getElementById('pn-edit-confirm-dialog');
          if (confirmDlg) { openUnsavedDialog(confirmDlg, { switchTab: targetTab }); return; }
        }
        activateWorkEditTab(targetTab, editTabBtn);
        return;
      }
      const pnItem = e.target.closest('[data-pn-work-select]');
      if (pnItem) {
        e.preventDefault();
        selectWorkOnStage(pnItem);
        return;
      }
`,
    library: `      const restoreBtn = e.target.closest('[data-restore-to-lib]');
      if (restoreBtn) {
        e.preventDefault();
        if (restoreBtn.getAttribute('data-restore-confirmed') !== 'true') {
          const confirmDlg = document.getElementById('pn-edit-confirm-dialog');
          if (confirmDlg) {
            e.stopPropagation();
            confirmDlg._pendingRestoreBtn = restoreBtn;
            confirmDlg._pendingDeleteBtn = null;
            confirmDlg._pendingSwitchTab = null;
            confirmDlg._pendingLeaveHref = null;
            const titleEl = confirmDlg.querySelector('[data-confirm-title]');
            const descEl = confirmDlg.querySelector('[data-confirm-desc]');
            const discardBtn = confirmDlg.querySelector('[data-confirm-discard]');
            const primaryBtn = confirmDlg.querySelector('[data-confirm-primary]');
            if (titleEl) titleEl.textContent = confirmDlg.getAttribute('data-restore-title') || '';
            if (descEl) descEl.textContent = confirmDlg.getAttribute('data-restore-desc') || '';
            if (discardBtn) {
              discardBtn.hidden = false;
              discardBtn.textContent = confirmDlg.getAttribute('data-cancel-label') || '取消';
              discardBtn.classList.remove('pn-btn-danger');
            }
            if (primaryBtn) {
              primaryBtn.textContent = confirmDlg.getAttribute('data-restore-btn') || '';
              primaryBtn.classList.remove('pn-btn-danger-solid');
            }
            openStageDialog(confirmDlg);
            if (primaryBtn) primaryBtn.focus();
            return;
          }
        }
        restoreBtn.removeAttribute('data-restore-confirmed');
        const targetWorkId = restoreBtn.getAttribute('data-restore-to-lib') || '';
        const { handle } = getWorkbenchMeta();
        if (!targetWorkId || !handle) return;
        const row = restoreBtn.closest('[data-inbox-work]');
        const inbox = restoreBtn.closest('[data-library-view-panel="inbox"]');
        const status = inbox?.querySelector('[data-inbox-status]');
        if (restoreBtn.disabled) return;
        restoreBtn.disabled = true;
        if (status) { status.textContent = ''; status.hidden = true; }
        fetch('/@' + encodeURIComponent(handle) + '/tier-move', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ workId: targetWorkId, targetTier: 'restore' }),
        }).then((res) => {
          if (!res.ok) throw new Error('restore failed');
          if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          if (row) row.remove();
          if (inbox) {
            const remaining = inbox.querySelectorAll('[data-inbox-work]').length;
            const count = inbox.querySelector('[data-inbox-count]');
            if (count) count.textContent = String(remaining);
            if (!remaining && !inbox.querySelector('.pn-history-empty')) {
              const empty = document.createElement('div');
              empty.className = 'pn-history-empty';
              empty.textContent = ${emptyHistoryJs};
              inbox.querySelector('.pn-history-list')?.replaceWith(empty);
            }
          }
          if (typeof window !== 'undefined' && typeof window.happyDOM === 'undefined') {
            location.reload();
          }
        }).catch(() => {
          restoreBtn.disabled = false;
          if (status) { status.textContent = ${saveFailedJs}; status.hidden = false; }
          else flashPnFeedback(${saveFailedJs});
        });
        return;
      }
      const libViewBtn = e.target.closest('[data-library-view-btn]');
      if (libViewBtn) {
        const view = libViewBtn.getAttribute('data-library-view-btn');
        const libPanels = document.querySelectorAll('[data-library-view-panel]');
        if (libPanels.length > 0) {
          e.preventDefault();
          const activeTopicId = view === 'tiermaker'
            ? ((document.getElementById('pn-filter-popover') || document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)'))?.querySelector('[data-pn-filter-topic][aria-pressed="true"]')?.getAttribute('data-pn-filter-topic') || '')
            : '';
          if (view !== 'tiermaker' && typeof closeTmQuickPopover === 'function') {
            closeTmQuickPopover();
          }
          const slideClass = (view === 'tiermaker' || view === 'inbox') ? 'panel-slide-right' : 'panel-slide-left';
          document.querySelectorAll('[data-library-view-btn]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-library-view-btn') === view));
          const commitViewSwap = () => {
            libPanels.forEach((p) => {
              const isMatch = p.getAttribute('data-library-view-panel') === view;
              p.classList.remove('panel-slide-right', 'panel-slide-left', 'is-kcd-entering', 'is-kcd-exiting-left');
              p.style.display = isMatch ? '' : 'none';
              if (isMatch) {
                void p.offsetWidth;
                p.classList.add(slideClass, 'is-kcd-entering');
              }
            });
            if (view === 'tiermaker') {
              const scopeSel = document.querySelector('[data-tm-scope-select]');
              if (scopeSel) {
                scopeSel.value = activeTopicId;
                if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(scopeSel);
              }
              if (typeof applyTmScope === 'function') applyTmScope(activeTopicId);
              else if (typeof syncTierExpandButtons === 'function') syncTierExpandButtons();
            } else if (view === 'workbench') {
              if (typeof applyLibraryFilters === 'function') applyLibraryFilters();
              if (typeof applyMobileStreamFilters === 'function') applyMobileStreamFilters();
            }
          };
          const wbPanel = document.querySelector('[data-library-view-panel="workbench"]');
          if ((view === 'tiermaker' || view === 'inbox') && wbPanel && wbPanel.style.display !== 'none' && window.innerWidth > 768 && !navigator.webdriver && typeof window.happyDOM === 'undefined') {
            wbPanel.classList.add('is-kcd-exiting-left');
            setTimeout(commitViewSwap, 175);
          } else {
            commitViewSwap();
          }
          try {
            const nextUrl = new URL(location.href);
            nextUrl.searchParams.set('tab', 'library');
            if (view === 'tiermaker' || view === 'inbox') nextUrl.searchParams.set('view', view);
            else nextUrl.searchParams.delete('view');
            if (view === 'tiermaker') {
              if (activeTopicId) nextUrl.searchParams.set('topic', activeTopicId);
              else nextUrl.searchParams.delete('topic');
            }
            history.replaceState(history.state, '', nextUrl.href);
            if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
          } catch (error) { console.warn('[touched.page] Client fallback:', error); }
          return;
        }
      }
`,
  };
}
