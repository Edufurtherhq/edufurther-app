import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { easeOut, segment } from '../../../_engine/timeline';

/** The title scene's length (PlatformWrap.dc.html s1: 4.8 s). */
export const TITLE_SECONDS = 4.8;

/** The year, split as drawn: "20" from the left, "26" from the right. */
export type TitleView = { year: number; head: string; tail: string };

export const selectTitle = (w: PlatformWrap): TitleView => {
  const y = String(w.edition.year);
  return { year: w.edition.year, head: y.slice(0, 2), tail: y.slice(2) };
};

/**
 * The scene at `t` (0..1 of 4.8 s). The design's beats are in seconds
 * (sg(a, b)); `at` reads them so. Reduced motion is the last frame: every
 * line in place and shown.
 */
export function titleFrame(t: number) {
  const sec = t * TITLE_SECONDS;
  const at = (a: number, b: number) => segment(sec, a, b);
  return {
    kickerOpacity: at(0.2, 0.6),
    /** px: "20" slides in from the left. */
    headX: -(1 - easeOut(at(0.35, 1.1))) * 560,
    /** px: "26" slides in from the right. */
    tailX: (1 - easeOut(at(0.55, 1.3))) * 560,
    wrappedOpacity: at(1.3, 1.8),
    /** px: "Wrapped." rises 30 → 0. */
    wrappedY: (1 - easeOut(at(1.3, 1.8))) * 30,
    subOpacity: at(1.9, 2.4),
    /** px: the airmail stripe slides in from the left. */
    stripeX: -(1 - easeOut(at(0.8, 1.6))) * 700,
  };
}
