import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { beats, pop } from '../motion';

/** The outro's length (PlatformWrap.dc.html s10: 6.0 s). */
export const OUTRO_SECONDS = 6.0;

/** The year the outro toasts: the one after the edition's. */
export type OutroView = { next: number };

export const selectOutro = (w: PlatformWrap): OutroView => ({ next: w.edition.year + 1 });

/**
 * The scene at `t` (0..1 of 6 s): the airmail border, the kicker, "Here's
 * to" rising in, the next year popping up, the rays behind it, the line,
 * then the logo. Reduced motion: the last frame (and the rays still).
 */
export function outroFrame(t: number) {
  const { at, up } = beats(t, OUTRO_SECONDS);
  return {
    frameOpacity: at(0.5, 1.0),
    raysOpacity: at(1.2, 2.0),
    kickerOpacity: at(0.5, 0.9),
    leadOpacity: at(0.9, 1.3),
    leadY: up(0.9, 1.3),
    yearOpacity: at(1.4, 1.8),
    yearScale: 0.7 + 0.3 * pop(at(1.4, 2.0)),
    lineOpacity: at(2.3, 2.8),
    logoOpacity: at(2.9, 3.4),
  };
}
