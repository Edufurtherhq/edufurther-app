import type { WrapLetter } from '@/lib/api/data/wraps';
import { easeOut, segment } from '../../../_engine/timeline';
import { stampDrop, type StampDrop } from '../frame';
import { selectStamp, type StampView } from '../stamp/stampView';

/**
 * The stamps on the envelope (contract v2, before the archetype): every stamp
 * the letter has earned, dropped onto the envelope's front one by one. No
 * design of its own (check with the designer): the envelope from scene 0, the
 * stamps from member since, consistency and rhythm, the stamp drop (STP).
 */
export type StampsView = { year: number; stamps: StampView[] };

export function selectStamps(l: WrapLetter): StampsView {
  const stamps = l.content.stamps.flatMap((s) => selectStamp(l, s.slot) ?? []);
  return { year: l.edition.year, stamps };
}

/** Where each lands on the envelope's front, and its tilt there. */
const PLACES = [
  { x: 18, tilt: -6 },
  { x: 120, tilt: 3 },
  { x: 222, tilt: -2 },
];
/** The three places' step: fewer stamps keep it and centre as a group. */
const STEP = PLACES[1]!.x - PLACES[0]!.x;

/** The first `count` places, moved so the group sits centred on the front as the three do. */
export function stampPlaces(count: number) {
  const n = Math.min(Math.max(count, 0), PLACES.length);
  const shift = ((PLACES.length - n) * STEP) / 2;
  return PLACES.slice(0, n).map((p) => ({ ...p, x: p.x + shift }));
}

/** When each stamp starts to fall; it lands 6.2% later (the drop's 62% of .1). */
export const DROP_AT = [0.24, 0.38, 0.52] as const;

export type StampsFrame = {
  head: number;
  headY: number;
  /** px below its resting place, as the envelope slides up. */
  envelopeY: number;
  envelope: number;
  drops: StampDrop[];
  names: number;
};

export function stampsFrame(t: number, count: number): StampsFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const env = easeOut(sg(0.05, 0.22));
  return {
    head: sg(0, 0.08),
    headY: (1 - sg(0, 0.08)) * 14,
    envelopeY: (1 - env) * 420,
    envelope: sg(0.05, 0.12),
    drops: Array.from({ length: count }, (_, i) => {
      const at = DROP_AT[i] ?? DROP_AT[DROP_AT.length - 1]! + (i - 2) * 0.14;
      return stampDrop(sg(at, at + 0.1));
    }),
    names: sg(0.68, 0.78),
  };
}
