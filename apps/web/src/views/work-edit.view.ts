import { escapeHtml } from '@touched/widgets';
import type { DemoUserState, DemoUserStudy, DemoWork, WorkEditCommunityCandidates } from '../data.js';
import type { WorkPendingConsensusProposal } from '../data/work-merge.js';
import { localizedWorkTitle, t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { resolveWorkEditLibraryTarget } from '../utils/return-context.js';
import { renderWorkEditMergeDialog } from './work-edit-merge.js';
import type { WorkEditSourceFeedback } from './work-edit-sources.js';
import { renderWorkEditorWorkspace, type WorkEditTab } from './work-editor-workspace.js';

export type { WorkEditTab };

const VALID_EDIT_TABS: readonly WorkEditTab[] = ['general', 'curation', 'media'];

export function renderEditConfirmDialog(): string {
  return `
      <dialog class="pn-modal-dialog pn-confirm-dialog" id="pn-edit-confirm-dialog" data-edit-confirm-dialog
        data-unsaved-title="${escapeHtml(t('workEdit.unsavedTabTitle'))}"
        data-unsaved-desc="${escapeHtml(t('workEdit.unsavedTabDesc'))}"
        data-discard-label="${escapeHtml(t('workEdit.discardAndSwitch'))}"
        data-save-switch-label="${escapeHtml(t('workEdit.saveAndSwitch'))}"
        data-del-title="${escapeHtml(t('workEdit.confirmDeleteTitle'))}"
        data-del-fp-desc="${escapeHtml(t('workEdit.confirmDeleteFootprintDesc'))}"
        data-del-topic-desc="${escapeHtml(t('workEdit.confirmDeleteTopicDesc'))}"
        data-del-work-desc="${escapeHtml(t('workEdit.confirmDeleteWorkDesc'))}"
        data-del-post-title="${escapeHtml(t('workEdit.confirmDeletePostTitle'))}"
        data-del-post-desc="${escapeHtml(t('workEdit.confirmDeletePostDesc'))}"
        data-del-post-desc-titled="${escapeHtml(t('workEdit.confirmDeletePostDescTitled'))}"
        data-del-key-desc="${escapeHtml(t('settings.confirmRevokeKey'))}"
        data-revoke-label="${escapeHtml(t('revoke'))}"
        data-del-btn="${escapeHtml(t('workEdit.confirmDeleteBtn'))}"
        data-restore-title="${escapeHtml(t('library.moveToMainLib'))}"
        data-restore-desc="${escapeHtml(t('library.confirmMoveToMainLibDesc'))}"
        data-restore-btn="${escapeHtml(t('library.moveToMainLib'))}"
        data-cancel-label="${escapeHtml(t('common.cancel'))}">
        <div class="pn-modal-head">
          <h3 class="serif-heading pn-modal-title" data-confirm-title>${t('workEdit.unsavedTabTitle')}</h3>
          <button type="button" class="pn-modal-close tp-close-btn tp-ctrl-xs" data-confirm-cancel aria-label="${t('common.close')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="pn-modal-body">
          <p class="pn-confirm-desc" data-confirm-desc>${t('workEdit.unsavedTabDesc')}</p>
          <div class="pn-confirm-actions">
            <button type="button" class="tp-btn-outline pn-btn-danger" data-confirm-discard>${t('workEdit.discardAndSwitch')}</button>
            <button type="button" class="tp-btn-solid" data-confirm-primary>${t('workEdit.saveAndSwitch')}</button>
          </div>
        </div>
      </dialog>`;
}

export interface WorkEditViewModel {
  display: RenderDisplayContext;
  handle: string;
  study: DemoUserStudy;
  work: DemoWork;
  activeTab?: string;
  fromPage?: string;
  referer?: string;
  requestOrigin?: string;
  saved?: boolean;
  sourceFeedback?: WorkEditSourceFeedback;
  duplicateDismissedWorkIds?: string[];
  mergeBlockedWorkIds?: string[];
  hasMergeSnapshot?: boolean;
  pendingConsensusProposals?: readonly WorkPendingConsensusProposal[];
  mergeLibraryWorks?: readonly DemoWork[];
  workMergeEnabled?: boolean;
  mergeLibraryStates?: readonly DemoUserState[];
  communityCandidates?: WorkEditCommunityCandidates;
  ownerSearchAliasKeys?: readonly string[];
  workEditGuard?: {
    isSharedWork: boolean;
    canManageGlobalMeta: boolean;
  };
  catalogEdgeUrl?: string;
  catalogEdgeToken?: string;
  catalogEdgeTokenExp?: number;
}

export function renderWorkEditPage(vm: WorkEditViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { handle, study, work, activeTab = 'general', fromPage = '', saved = false } = vm;
    const canManageGlobalMeta = vm.workEditGuard?.canManageGlobalMeta ?? true;
    const isSharedWork = Boolean(vm.workEditGuard?.isSharedWork);
    const normalizedTab: WorkEditTab = (VALID_EDIT_TABS as readonly string[]).includes(activeTab)
      ? (activeTab as WorkEditTab)
      : 'general';

    const existingState = study?.states.find((st) => st.workId === work.id);
    const userState: DemoUserState = existingState ?? {
      id: `st-preview-${work.id}`,
      workId: work.id,
      workTitle: work.primaryTitle,
      category: work.category,
      subtype: work.subtype,
      systemList: 'ready',
      status: '',
      statusText: '',
      summaryNote: '',
      tags: [],
      visibility: vm.display.viewer?.defaultWorkVisibility === 'private' ? 'private' : 'public',
      allowComments: true,
      workUrl: work.sourceRefs[0]?.canonicalUrl || `/works/${work.id}`,
      discussUrl: `/works/${work.id}`,
      reconsumeCount: 0,
      updatedAt: '2026-11-06',
    };

    const libraryTarget = resolveWorkEditLibraryTarget({
      handle,
      workId: work.id,
      isPersonalNode: Boolean(currentPersonalNodeState()),
    });
    const backHref = fromPage === 'work' ? `/works/${encodeURIComponent(work.id)}` : libraryTarget.href;
    const resolvedFrom = fromPage || 'library';
    const fullTitle = localizedWorkTitle(work) || work.primaryTitle;

    const baseWorkHref = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}`;
    const baseEditHref = `${baseWorkHref}/edit`;
    const isEditorOwner = vm.display.viewer?.handle === handle;
    const mergeEnabled = isEditorOwner && vm.workMergeEnabled !== false;
    const canMerge = Boolean(existingState && mergeEnabled);

    const customSpaceTabs: CustomSpaceTabItem[] = [
      {
        id: 'return',
        label: libraryTarget.label,
        href: libraryTarget.href,
        active: false,
        attrs: 'data-pill-return-link="work-edit" data-return-kind="library" data-work-edit-leave-link',
      },
      {
        id: 'edit',
        label: t('workEdit.pillEdit'),
        href: baseEditHref,
        active: true,
        attrs: 'aria-current="page" data-work-edit-pill-current',
      },
    ];

    const workspaceHtml = renderWorkEditorWorkspace({
      mode: 'edit',
      display: vm.display,
      handle,
      study,
      work,
      userState,
      existingState: Boolean(existingState),
      normalizedTab,
      backHref,
      resolvedFrom,
      saved,
      canManageGlobalMeta,
      isSharedWork,
      canMerge,
      sourceFeedback: vm.sourceFeedback,
      duplicateDismissedWorkIds: vm.duplicateDismissedWorkIds,
      mergeBlockedWorkIds: vm.mergeBlockedWorkIds,
      hasMergeSnapshot: vm.hasMergeSnapshot,
      pendingConsensusProposals: vm.pendingConsensusProposals,
      mergeLibraryWorks: vm.mergeLibraryWorks,
      mergeLibraryStates: vm.mergeLibraryStates,
      communityCandidates: vm.communityCandidates,
      ownerSearchAliasKeys: vm.ownerSearchAliasKeys,
      catalogEdgeUrl: vm.catalogEdgeUrl,
      catalogEdgeToken: vm.catalogEdgeToken,
      catalogEdgeTokenExp: vm.catalogEdgeTokenExp,
    });

    const bodyHtml = `
    <div class="pn-edit-shell">
      <h1 class="sr-only">${escapeHtml(t('workEdit.pageTitle'))} · ${escapeHtml(fullTitle)}</h1>
      ${workspaceHtml}
      ${renderEditConfirmDialog()}
      ${mergeEnabled ? renderWorkEditMergeDialog(baseWorkHref) : ''}
    </div>
  `;

    return renderPageLayout({
      title: `${t('workEdit.pageTitle')} · ${fullTitle}`,
      activeNav: 'work',
      customSpaceTabs,
      customSpaceTabsLabel: t('workEdit.pageTitle'),
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      hideFooter: true,
    });
  });
}
