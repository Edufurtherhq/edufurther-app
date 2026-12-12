import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { easeOut } from '../../../_engine/timeline';
import { countUp } from '../../2026/frame';
import { beats, pop } from '../motion';
import { network, type Network } from './network';

/** The pairs scene's length (PlatformWrap.dc.html s2: 5.6 s). */
export const PAIRS_SECONDS = 5.6;

export type PairsView = { mentors: number; mentees: number; pairs: number; net: Network };

export const selectPairs = (w: PlatformWrap): PairsView => {
  const { mentors, mentees, pairs } = w.figures;
  return { mentors, mentees, pairs, net: network(mentors, mentees, pairs) };
};

/** A dot or a line at a moment: its fade and its size (a line draws out by scaling). */
export type Mark = { opacity: number; scale: number };

/**
 * The scene at `t` (0..1 of 5.6 s): mentor dots pop on, the lines draw out
 * from them, mentee dots fade in at their ends, the count climbs. Reduced
 * motion is the last frame.
 */
export function pairsFrame(t: number, view: PairsView) {
  const { at } = beats(t, PAIRS_SECONDS);
  const { net } = view;
  return {
    headOpacity: at(0.1, 0.5),
    count: countUp(view.pairs, at(0.2, 2.2)),
    netOpacity: at(0, 0.3),
    hubOpacity: at(0.2, 0.6),
    captionOpacity: at(4.3, 4.8),
    lines: net.lines.map((_, i): Mark => {
      const p = easeOut(at(0.2 + i * 0.017, 0.7 + i * 0.017));
      return { opacity: 1, scale: p };
    }),
    mentees: net.mentees.map((_, i): Mark => {
      const p = at(0.4 + i * 0.017, 0.7 + i * 0.017);
      return { opacity: p, scale: easeOut(p) };
    }),
    mentors: net.mentors.map((_, i): Mark => {
      const p = at(0.1 + i * 0.03, 0.4 + i * 0.03);
      return { opacity: p, scale: pop(p) };
    }),
  };
}
