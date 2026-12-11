'use client';

import { useTimedToast } from '@/components/molecules/Snackbar/useTimedToast';
import { track } from '@/lib/analytics/track';
import { normaliseError } from '@/lib/api/data/errors';
import { useMyRequestVotes, useVoteRequest } from '@/lib/api/data/helpRequests';
import { DAILY_LIMIT_REACHED, REQUESTS_COPY } from '@/lib/copy/helpRequests';
import type { FeatureRequest, HelpRole } from '@/types/help';

export type RequestToast = { message: string; tone: 'success' | 'error'; stamp: number };

/** What a failed write says: today's limit, or try again. */
export function writeFailed(error: unknown, fallback: string): string {
  return normaliseError(error).status === 429 ? DAILY_LIMIT_REACHED : fallback;
}

/**
 * What the list and a request's page share: this member's votes, the vote
 * toggle (on screen at once, put back with a toast if it fails), and the
 * outcome toast. Null role (loading, or a guest): no votes read.
 */
export function useRequestActions(check: string | null, role: HelpRole | null) {
  const voted = useMyRequestVotes(check, role);
  const vote = useVoteRequest(role);
  const [toast, setToast] = useTimedToast<RequestToast>();

  const say = (message: string, tone: RequestToast['tone']) =>
    setToast({ message, tone, stamp: Date.now() });

  const toggleVote = (r: FeatureRequest, source: 'list' | 'detail' | 'similar') => {
    const next = !voted.has(r.key);
    vote.mutate(
      { key: r.key, voted: next },
      {
        onSuccess: () => track('feature_request_voted', { voted: next, source }),
        onError: (e) => say(writeFailed(e, REQUESTS_COPY.voteFailed), 'error'),
      },
    );
  };

  return { voted, toggleVote, toast, say };
}
