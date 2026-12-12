import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { clamp01 } from '../../../_engine/timeline';
import { countUp } from '../../2026/frame';
import { beats, pop } from '../motion';

/** The mentees scene's length (PlatformWrap.dc.html s2b: 5.8 s). */
export const MENTEES_SECONDS = 5.8;

/**
 * The people field draws one figure per mentee, up to the design's 10 × 10.
 * Past 100 it stays at 100: the field is a picture of a crowd, not a tally
 * (it is hidden from screen readers; the count above it is the number). Fewer
 * than 100 draws exactly that many, so a small year never shows more people
 * than it served.
 */
export const PEOPLE_MAX = 100;
const COLS = 10;

export type MenteesView = { year: number; mentees: number; people: number };

export const selectMentees = (w: PlatformWrap): MenteesView => ({
  year: w.edition.year,
  mentees: w.figures.mentees,
  people: Math.min(Math.max(0, w.figures.mentees), PEOPLE_MAX),
});

/** One figure in the field: its fade, size and hop. */
export type Person = { opacity: number; scale: number; y: number };

/**
 * The scene at `t` (0..1 of 5.8 s). The figures ripple in from the field's
 * centre, then hop once in the same ripple. Reduced motion is the last frame.
 */
export function menteesFrame(t: number, view: Pick<MenteesView, 'mentees' | 'people'>) {
  const { sec, at, up } = beats(t, MENTEES_SECONDS);
  const people: Person[] = Array.from({ length: view.people }, (_, i) => {
    const d = Math.hypot(Math.floor(i / COLS) - 4.5, (i % COLS) - 4.5);
    const p = at(1.6 + d * 0.09, 2.0 + d * 0.09);
    const hop = p >= 1 ? Math.sin(Math.PI * clamp01((sec - 3.3 - d * 0.08) / 0.4)) : 0;
    return { opacity: p, scale: 0.4 + 0.6 * pop(p), y: -6 * hop };
  });
  return {
    count: countUp(view.mentees, at(0.2, 1.3)),
    countScale: 0.9 + 0.1 * pop(at(0.2, 1.0)),
    lineOpacity: at(1.2, 1.7),
    lineY: up(1.2, 1.7),
    captionOpacity: at(4.0, 4.5),
    people,
  };
}
