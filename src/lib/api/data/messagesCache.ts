import type { Query, QueryClient } from '@tanstack/react-query';
import type { Thread } from '@/types/messages';

// Apart from messages.ts, and never importing it: preview.ts runs on every
// page, and must not bring the Messages data module with it.

/**
 * Every Messages read, again, after a preview reveal: the list re-reads, and
 * each cached thread drops its cursor first, so its next read is a whole fresh
 * read (with bodies) rather than an `after=` read that would keep the masked
 * ones already in the cache. That read goes back as far as the chat had been
 * scrolled (`rereadThread`), so no loaded history drops out.
 */
export function reloadMessages(qc: QueryClient) {
  const isThread = (q: Query) => q.queryKey[0] === 'messages' && q.queryKey[2] === 'thread';
  qc.setQueriesData<Thread>({ predicate: isThread }, (cur) =>
    cur ? { ...cur, cursor: null } : cur,
  );
  return qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'messages' });
}
