'use client';

import { useState } from 'react';

type Retryable = { data: unknown; error: unknown; retry: () => void };

/**
 * Try again's busy state. A refetch from the error state keeps the query's
 * status `error` (so `isLoading` stays false); this is busy from the press
 * until the answer lands, either new data or a new error.
 */
export function useRetrying(q: Retryable) {
  // What the query held at the press: busy while it still holds exactly that.
  const [pressed, setPressed] = useState<{ data: unknown; error: unknown } | null>(null);
  return {
    retrying: pressed !== null && pressed.data === q.data && pressed.error === q.error,
    retry: () => {
      setPressed({ data: q.data, error: q.error });
      q.retry();
    },
  };
}
