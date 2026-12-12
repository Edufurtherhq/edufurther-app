'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { easeInOut, type WipeDir } from '../../_engine/timeline';
import { PAGE_IN_MS } from './pageMotion';

/** A page change wipes in the new page's ground over 480 ms (CarouselV2 go()). */
export const DECK_WIPE_MS = 480;
const WIPES: readonly WipeDir[] = ['r', 'b', 'l', 't', 'c'];

export type DeckWipe = { to: number; dir: WipeDir; e: number };

/**
 * The board's preview (CarouselV2/V3 go() and anim()): the page on show, its
 * entrance 0..1 over PAGE_IN_MS, and the wipe while it changes. A change asked
 * for mid-wipe is ignored, as the design's. Reduced motion: no wipe, every
 * page at rest.
 */
export function useCarouselDeck(count: number, reduced: boolean) {
  const [index, setIndex] = useState(0);
  const [t, setT] = useState(0);
  const [wipe, setWipe] = useState<DeckWipe | null>(null);
  const frame = useRef(0);
  const wiping = useRef(false);

  // The page's entrance, from 0 each time a page arrives.
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / PAGE_IN_MS);
      setT(p);
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [index, reduced]);

  const wipeFrame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(wipeFrame.current), []);

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= count || to === index || wiping.current) return;
      if (reduced) {
        setIndex(to);
        return;
      }
      wiping.current = true;
      const dir = WIPES[to % WIPES.length] ?? 'r';
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / DECK_WIPE_MS);
        if (p < 1) {
          setWipe({ to, dir, e: easeInOut(p) });
          wipeFrame.current = requestAnimationFrame(tick);
          return;
        }
        wiping.current = false;
        setWipe(null);
        setT(0);
        setIndex(to);
      };
      wipeFrame.current = requestAnimationFrame(tick);
    },
    [count, index, reduced],
  );

  return { index, t: reduced ? 1 : t, wipe, go };
}
