import type { Remote } from '@/types/mentor';
import { normaliseError } from './errors';

/**
 * A query's result as the screens read it. Its own module so a hook that needs
 * only this (the shell's unread count, through messages) never pulls the whole
 * bookings layer into every page's first load.
 */
export function remote<T>(
  q: { data: T | undefined; isPending: boolean; isError: boolean; error: unknown },
  refetch: () => void,
  enabled: boolean,
): Remote<T> {
  return {
    data: q.data ?? null,
    isLoading: !enabled || q.isPending,
    error: q.isError ? normaliseError(q.error) : null,
    retry: refetch,
  };
}
