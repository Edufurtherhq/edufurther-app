import type { WrapLetter } from '@/lib/api/data/wraps';
import { easeOut, segment } from '../../../_engine/timeline';
import { countUp } from '../frame';
import { DOT_LIMIT } from '../reach/reachFrame';

/**
 * Came back for more (contract v2, after reach): the mentees who booked again.
 * No design of its own (check with the designer): reach's page, its big
 * number and its people, every one of them gold. The server sends the scene
 * from three repeat mentees; past reach's 21 the row stops, the number doesn't.
 */
export type ReturningView = { returning: number };

export const selectReturning = (l: WrapLetter): ReturningView => ({
  returning: l.figures.returning,
});

export type ReturningFrame = {
  count: number;
  sub: number;
  /** Each figure's pop: opacity and scale. */
  people: { opacity: number; scale: number }[];
  /** The gold halo comes on once they are all in. */
  glow: boolean;
  caption: number;
};

export function returningFrame(t: number, view: ReturningView): ReturningFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const n = Math.min(view.returning, DOT_LIMIT);
  return {
    count: countUp(view.returning, sg(0.02, 0.28)),
    sub: sg(0.24, 0.32),
    people: Array.from({ length: n }, (_, i) => {
      const p = sg(0.34 + i * 0.012, 0.42 + i * 0.012);
      return { opacity: p, scale: 0.5 + 0.5 * easeOut(p) };
    }),
    glow: t >= 0.6,
    caption: sg(0.72, 0.8),
  };
}
