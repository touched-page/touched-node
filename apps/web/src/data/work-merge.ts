export type WorkMergeReviewChoice = 'primary' | 'secondary' | 'concat';

export type WorkMergeAction =
  | { kind: 'merge'; otherWorkId: string; primaryWorkId: string; reviewChoice?: WorkMergeReviewChoice }
  | { kind: 'dismiss'; otherWorkId: string }
  | { kind: 'undo'; revisionId: string }
  | { kind: 'split'; sourceRefId: string };

export type WorkMergeResult =
  | { ok: true; revisionId?: string; mergedWorkId?: string; workId?: string; pending?: boolean; stateMoved?: boolean }
  | { ok: false; status: 400 | 403 | 404 | 409 | 422; error: string };

export interface WorkMergeContext {
  duplicateDismissedWorkIds: string[];
  lockedWorkIds: string[];
  hasMergeSnapshot: boolean;
}

export interface WorkMergeRepository {
  getWorkMergeContext(handle: string, workId: string, candidates: string[]): Promise<WorkMergeContext>;
  mutateWorkMerge(handle: string, workId: string, action: WorkMergeAction): Promise<WorkMergeResult>;
}
