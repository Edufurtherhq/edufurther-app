'use client';

import { useNow } from './useNow';

/**
 * The time, moved on once a minute: enough for every deadline a list shows
 * ("Starts in 8 min", a session leaving at its end, a door closing), and the
 * one clock those screens share, so they turn over together. The same clock
 * as `useNow`, at its slowest.
 */
export function useMinuteClock(): Date {
  return useNow(true, 60_000);
}
