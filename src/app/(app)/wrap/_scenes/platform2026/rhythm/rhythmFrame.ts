import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { easeOut } from '../../../_engine/timeline';
import { beats, pop } from '../motion';

/** The rhythm scene's length (PlatformWrap.dc.html s6: 6.0 s). */
export const RHYTHM_SECONDS = 6.0;

/**
 * Held sessions by weekday (Monday first) and the favourite one (ISO 1–7),
 * and the busiest month (1–12). Both are null in a year with no sessions,
 * and then there is no scene (`shows`).
 */
export type RhythmView = { weekdays: number[]; favouriteDay: number; busiestMonth: number };

export const selectRhythm = (w: PlatformWrap): RhythmView => ({
  weekdays: w.figures.weekdays.slice(0, 7),
  favouriteDay: w.figures.favouriteDay ?? 1,
  busiestMonth: w.figures.busiestMonth ?? 1,
});

/** Whether the year has a rhythm to draw. */
export const hasRhythm = (w: PlatformWrap) =>
  w.figures.favouriteDay !== null && w.figures.busiestMonth !== null;

/** Each day's bar, as a share of the busiest day (0..1), as drawn. */
export function dayShares(weekdays: readonly number[]): number[] {
  const max = Math.max(0, ...weekdays);
  return weekdays.map((n) => (max > 0 ? Math.max(0, n) / max : 0));
}

/** The busiest month's dot: drawn 26 px across at rest (the others 10). */
export const MONTH_DOT = 26;

/**
 * The scene at `t` (0..1 of 6 s): the day line rises in, the bars grow (the
 * favourite day's glows once all are up), then the month line rises in and
 * the busiest month's dot swells and glows. Reduced motion: the last frame.
 */
export function rhythmFrame(t: number, days: number) {
  const { at, up } = beats(t, RHYTHM_SECONDS);
  const fb = at(3.2, 3.8);
  return {
    dayOpacity: at(0.2, 0.7),
    dayY: up(0.2, 0.7),
    monthOpacity: at(2.8, 3.3),
    monthY: up(2.8, 3.3),
    /** How far each bar has grown (0..1). */
    bars: Array.from({ length: days }, (_, i) => easeOut(at(0.9 + i * 0.08, 1.6 + i * 0.08))),
    dayGlow: at(0.9, 2.0) >= 1,
    /** The busiest month: lit once it starts to swell, its size as a scale of 26 px. */
    monthLit: fb > 0,
    monthScale: (fb > 0 ? 14 + 12 * pop(fb) : 10) / MONTH_DOT,
    monthGlow: fb >= 1,
  };
}
