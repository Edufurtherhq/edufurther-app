import { easeInOut, easeOut, segment } from '../../../_engine/timeline';

/**
 * The envelope at a moment (LetterV2.dc.html scene 0, its maths as drawn).
 * Before opening, `t` is the arrival (1.1 s); after, the 9 s opening: the seal
 * cracks, the flap lifts, the letter rises out, the envelope drops away, and
 * the letter settles and is written.
 */
export type EnvelopeFrame = {
  coverOpacity: number;
  coverY: number;
  envTop: number;
  envRotate: number;
  envOpacity: number;
  flapDeg: number;
  /** The front flap shows until it passes upright, then the back one. */
  flapFront: boolean;
  sealOpacity: number;
  sealScale: number;
  sealRotate: number;
  clipHeight: number;
  letterTop: number;
  letterScale: number;
  /**
   * 0 to 1 as the words fade: Wide carries the sealed envelope from the right
   * column to the centre before it opens (owner, 2026-12-13).
   */
  centre: number;
  strikeWidth: number;
  dear: number;
  body: number;
  caret: boolean;
};

export function envelopeFrame(t: number, opened: boolean): EnvelopeFrame {
  const O = (a: number, b: number) => (opened ? segment(t, a, b) : 0);
  const arrive = opened ? 1 : easeOut(t);
  const rise = easeInOut(O(0.28, 0.44));
  const drop = easeInOut(O(0.46, 0.58));
  const place = easeInOut(O(0.46, 0.6));
  const env0 = 330 + (1 - arrive) * 440;
  const risenTop = env0 - 196;
  const flap = easeOut(O(0.16, 0.28));
  const seal = O(0.1, 0.16);
  return {
    coverOpacity: 1 - O(0.02, 0.1),
    coverY: -O(0.02, 0.1) * 20,
    envTop: env0 + drop * 560,
    envRotate: -3 - (1 - arrive) * 9,
    envOpacity: 1 - O(0.52, 0.6),
    flapDeg: Math.round(180 * flap),
    flapFront: flap <= 0.5,
    sealOpacity: 1 - seal,
    sealScale: 1 + 0.4 * seal,
    sealRotate: -20 * seal,
    clipHeight: place > 0 ? 780 : env0 + 210,
    letterTop:
      place > 0 ? risenTop + (96 - risenTop) * place : env0 + 14 + (risenTop - env0 - 14) * rise,
    letterScale: 1 + 0.08 * place,
    centre: easeInOut(O(0.02, 0.1)),
    strikeWidth: 182 * O(0.6, 0.64),
    dear: O(0.64, 0.72),
    body: O(0.72, 0.92),
    caret: opened && t > 0.71 && t < 0.94,
  };
}
