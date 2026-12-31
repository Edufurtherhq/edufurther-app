'use client';

import type { QueryClient } from '@tanstack/react-query';
import { keys } from './keys';

/**
 * What a change to a mentor's offering refreshes, apart from the session-type
 * hooks: the dashboard, Calendar and status read only this, and must not bring
 * `sessionTypes.ts` (and the session wizard behind it) with them. So this file
 * never imports it.
 */

/**
 * Everything a change to what a mentor offers can move: the own lists, what
 * mentees see (Explore cards, the profile, the featured type) and what they
 * can book (the modal's types and slots). The one refresh for every write that
 * changes bookability: session types, defaults, hours, blocked days, status.
 * Resolves once all three have refetched.
 */
export function refreshBookability(qc: QueryClient) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: keys.sessionTypes.all }),
    qc.invalidateQueries({ queryKey: keys.mentors.all }),
    qc.invalidateQueries({ queryKey: keys.booking.all }),
  ]);
}

/**
 * Every write to a row shares one key, so the list is refetched once, after
 * the last one settles: a refetch while another write is pending could return
 * its old state and flicker the row back (review of #80). A write from another
 * screen (the profile's quick edits) joins it through `rowWrite`.
 */
export const ROW_WRITE = ['sessionTypes', 'rowWrite'] as const;
// A real setTimeout: a test with fake timers must advance them to see the refetch.
const settling = new WeakSet<QueryClient>();
export function settleRowWrite(qc: QueryClient) {
  // Checked after this mutation stops counting as pending, and once for writes
  // settling in the same tick: otherwise each sees the other and none refetches.
  if (settling.has(qc)) return;
  settling.add(qc);
  setTimeout(() => {
    settling.delete(qc);
    if (qc.isMutating({ mutationKey: ROW_WRITE }) > 0) return;
    void refreshBookability(qc);
  }, 0);
}

/**
 * Everything a row write needs, in one piece so none is forgotten: the shared
 * key, failing at once offline (our copy says so) rather than pausing (a paused
 * write would count as pending and hold every refetch back), and the settle.
 */
export function rowWrite(qc: QueryClient, mutationKey: readonly string[] = ROW_WRITE) {
  return {
    mutationKey,
    networkMode: 'always' as const,
    onSettled: () => settleRowWrite(qc),
  };
}
