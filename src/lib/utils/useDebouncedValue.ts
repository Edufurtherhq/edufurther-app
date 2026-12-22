'use client';

import { useCallback, useEffect, useState } from 'react';

/** `value`, once it has held still for `ms`: a search that asks when typing pauses. */
export function useDebouncedValue<T>(value: T, ms: number): T {
  return useDebounced(value, ms)[0];
}

/**
 * As `useDebouncedValue`, with `flush` for a search that must not wait: Enter
 * or Clear settles at once, on the value given (else the current one). A
 * pending wait is dropped on unmount, so nothing lands after the view has gone.
 */
export function useDebounced<T>(value: T, ms: number): [T, (now?: T) => void] {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  const flush = useCallback(
    (...now: [T?]) => setSettled(now.length > 0 ? (now[0] as T) : value),
    [value],
  );
  return [settled, flush];
}
