'use client';

import { useEffect, useMemo, useState } from 'react';

/**
 * A clock that moves: the session page's countdown (every second), the
 * call page's "N min left", and every list's minute clock (`useMinuteClock`).
 * Stops once nothing on the page depends on it. The app's one clock.
 */
export function useNow(ticking: boolean, everyMs = 1000): Date {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!ticking) return;
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [ticking, everyMs]);
  return useMemo(() => new Date(now), [now]);
}
