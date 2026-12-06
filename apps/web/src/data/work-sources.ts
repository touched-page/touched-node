import type { DemoSourceRef, DemoWork } from './types.js';
import type { WorkPendingConsensusProposal } from './work-merge.js';

export interface LinkWorkSourceInput {
  attachOnly?: boolean;
  sourceInput?: string;
  url?: string;
  namespace?: string;
  externalId?: string;
  canonicalUrl?: string;
  title?: string;
  originalTitle?: string;
  localizedTitles?: Record<string, string[]>;
  coverUrl?: string;
  backdropUrl?: string;
  category?: DemoWork['category'];
  subtype?: string;
  creatorText?: string;
  releaseYear?: number;
  isNsfw?: boolean;
}

export type LinkWorkSourceResult =
  | {
      ok: true;
      status: 'linked' | 'already_linked' | 'merged' | 'proposed';
      workId: string;
      canonicalKey: string;
      canonicalWorkSlug?: string;
      sourceRef?: DemoSourceRef;
      pendingSourceRef?: DemoSourceRef;
      verified?: boolean;
      badge?: { label: string; bg: string; fg: string; icon?: string };
      mergedWorkId?: string;
      proposalId?: string;
      deduplicated?: boolean;
      proposal?: WorkPendingConsensusProposal;
      consensus?: { yesCount: number; noCount: number; total: number; quorum?: number; disputed?: boolean; blockedDoNotMerge?: boolean };
      message: string;
    }
  | { ok: false; status: 400 | 403 | 404 | 409; error: string; message?: string };

export type UnlinkWorkSourceResult =
  | {
      ok: true;
      status: 'unlinked' | 'split' | 'split_proposed' | 'withdrawn';
      workId: string;
      canonicalKey: string;
      removedSourceRefId: string;
      splitWorkSlug?: string;
      splitWorkPublicId?: string;
      splitWorkUrl?: string;
      redirectWorkPublicId?: string;
      stateMoved?: boolean;
      proposalId?: string;
      proposal?: WorkPendingConsensusProposal;
      consensus?: { yesCount: number; noCount: number; total: number; quorum?: number; disputed?: boolean };
      message: string;
    }
  | { ok: false; status: 400 | 403 | 404 | 409; error: string; message?: string };
