export type WorkMergeReviewChoice = 'primary' | 'secondary' | 'concat';

export type ConsensusVoteChoice = 'yes' | 'no';
export type ConsensusVoteAction = ConsensusVoteChoice | 'withdraw';

export interface WorkPendingConsensusProposal {
  id: string;
  kind: 'merge' | 'split' | 'link_source';
  sourceNamespace: string;
  sourceExternalId: string;
  sourceCanonicalUrl?: string;
  targetWorkSlug: string;
  targetWorkTitle: string;
  yesCount: number;
  noCount: number;
  quorum: number;
  viewerVote: ConsensusVoteChoice | null;
  status: 'pending' | 'disputed';
}

export type WorkMergeAction =
  | { kind: 'merge'; otherWorkId: string; primaryWorkId: string; reviewChoice?: WorkMergeReviewChoice }
  | { kind: 'dismiss'; otherWorkId: string }
  | { kind: 'undo'; revisionId: string }
  | { kind: 'split'; sourceRefId: string }
  | { kind: 'consensus_vote'; proposalId: string; vote: ConsensusVoteAction };

export type WorkMergeResult =
  | {
      ok: true;
      status?: 'merged' | 'split' | 'split_proposed' | 'linked' | 'pending' | 'disputed' | 'withdrawn';
      revisionId?: string;
      mergedWorkId?: string;
      canonicalWorkSlug?: string;
      splitWorkSlug?: string;
      redirectWorkPublicId?: string;
      workId?: string;
      pending?: boolean;
      stateMoved?: boolean;
      proposalId?: string;
      removedSourceRefId?: string;
      yesCount?: number;
      noCount?: number;
      quorum?: number;
      viewerVote?: ConsensusVoteChoice | null;
      proposal?: WorkPendingConsensusProposal;
    }
  | { ok: false; status: 400 | 403 | 404 | 409 | 422; error: string; message?: string };

export interface WorkMergeContext {
  duplicateDismissedWorkIds: string[];
  lockedWorkIds: string[];
  hasMergeSnapshot: boolean;
  pendingProposals?: WorkPendingConsensusProposal[];
}

export interface WorkMergeRepository {
  getWorkMergeContext(handle: string, workId: string, candidates: string[]): Promise<WorkMergeContext>;
  mutateWorkMerge(handle: string, workId: string, action: WorkMergeAction): Promise<WorkMergeResult>;
  refreshWorkSource?(
    handle: string,
    workId: string,
    payload: Record<string, unknown>,
  ): Promise<
    | { ok: true; updatedFields: string[]; sourceRefMetaChanged?: boolean; sourceRef?: Record<string, unknown> }
    | { ok: false; status: 400 | 403 | 404 | 409 | 501; error: string }
  >;
}
