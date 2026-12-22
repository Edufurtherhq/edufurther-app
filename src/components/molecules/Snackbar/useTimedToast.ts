'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { useLatest } from '@/lib/utils/useLatest';
import { toastHasFocus } from './Snackbar';

/** How long an outcome toast stays: 5 seconds. */
export const TOAST_MS = 5000;

/**
 * A toast that goes by itself after `ms`, but never from under focus: while
 * someone is on it (keyboard, screen reader), it waits until they leave.
 * Every screen with a timed toast uses this, so none times out differently.
 * Setting a new toast restarts the time.
 *
 * `ms` may depend on the toast (an ask stays longer than an outcome).
 * `onExpire` runs when the time takes it, not when the caller clears it.
 */
export function useTimedToast<T>(
  ms: number | ((toast: T) => number) = TOAST_MS,
  onExpire?: (toast: T) => void,
): [T | null, Dispatch<SetStateAction<T | null>>] {
  const [toast, setToast] = useState<T | null>(null);
  const expire = useLatest(onExpire);
  const msFor = useLatest(ms);
  useEffect(() => {
    if (toast === null) return;
    const m = msFor.current;
    const wait = typeof m === 'function' ? m(toast) : m;
    let t: ReturnType<typeof setTimeout>;
    const dismiss = () => {
      if (toastHasFocus()) {
        t = setTimeout(dismiss, wait);
        return;
      }
      expire.current?.(toast);
      setToast(null);
    };
    t = setTimeout(dismiss, wait);
    return () => clearTimeout(t);
  }, [toast, msFor, expire]);
  return [toast, setToast];
}
