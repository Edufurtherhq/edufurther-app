import type { Remote } from '@/types/mentor';
import { normaliseError } from './errors';

/**
 * What a view that fetches shows: data it has wins, so a background refetch
 * that fails never blanks a loaded list; then the error; else it's loading.
 * Error still comes before empty: data that's there isn't empty.
 */
export const viewStatus = (q: { data: unknown; isError: boolean }) =>
  q.data !== undefined ? ('ready' as const) : q.isError ? ('error' as const) : ('loading' as const);

/** viewStatus for a `Remote`, whose `null` is "not loaded yet". */
export const remoteStatus = (r: { data: unknown; error: unknown }) =>
  viewStatus({ data: r.data ?? undefined, isError: !!r.error });

/**
 * A query as the screens read it (`Remote`). Off, a query is idle, or with
 * `'loading'` still loading: a read only waiting on its gate (the session).
 * Named fields only: spreading a query tracks, and re-renders on, all of them.
 */
export function toRemote<T>(
  query: { data: T | null | undefined; isPending: boolean; error: unknown; refetch: () => unknown },
  enabled: boolean,
  whileOff: 'idle' | 'loading' = 'idle',
): Remote<T> {
  return {
    data: query.data ?? null,
    isLoading: enabled ? query.isPending : whileOff === 'loading',
    error: query.error ? normaliseError(query.error) : null,
    retry: () => void query.refetch(),
  };
}
