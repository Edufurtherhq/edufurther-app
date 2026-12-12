import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Back on this page sooner than this after Join opened the call's tab: the
 * call never opened (the 11 Dec incident: on Android 10 Chrome the new tab
 * closed itself, or went to another app, within 1.4 to 3 s, nine times).
 */
export const BOUNCE_MS = 5000;

/**
 * Counts the times Join's new tab came straight back to this page. Join
 * (new-tab mode) calls `pressed`; when this page is visible again within
 * BOUNCE_MS, that is a bounce. Back later (after the call, say), or not back
 * within BOUNCE_MS at all, the call opened: the count goes back to 0. Kept in
 * this page's state only, so a reload starts again.
 *
 * Timed with the press time, not only the timer: a hidden tab's timers can be
 * frozen or late, so whichever of the two runs first decides.
 */
export function useJoinBounce(
  /** The call opened (no quick return), told the press time. */
  onOpened?: (pressedAt: number) => void,
): { bounces: number; pressed: () => void } {
  const [bounces, setBounces] = useState(0);
  const pressedAt = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const opened = useRef(onOpened);
  useEffect(() => {
    opened.current = onOpened;
  });

  const settle = useCallback((bounced: boolean) => {
    const at = pressedAt.current;
    pressedAt.current = null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setBounces((n) => (bounced ? n + 1 : 0));
    if (!bounced && at !== null) opened.current?.(at);
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'visible' || pressedAt.current === null) return;
      settle(Date.now() - pressedAt.current < BOUNCE_MS);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [settle]);

  const pressed = useCallback(() => {
    pressedAt.current = Date.now();
    if (timer.current) clearTimeout(timer.current);
    // Not back in time: the call opened.
    timer.current = setTimeout(() => settle(false), BOUNCE_MS);
  }, [settle]);

  return { bounces, pressed };
}
