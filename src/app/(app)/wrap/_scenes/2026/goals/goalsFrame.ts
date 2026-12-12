import { easeInOut, easeOut, segment } from '../../../_engine/timeline';
import { confettiAt, GOLD_CONFETTI, stampDrop, type ConfettiPiece, type StampDrop } from '../frame';

/**
 * Next year's goals at a moment (LetterV2.dc.html scene 15). Before they are
 * set, `t` is the 4.2 s intro: "One more thing…" is typed, the headline rises
 * and shrinks to the top, and the three rows and the buttons come in. Once
 * set, the 7 s answer: the gold stamp drops, "Locked in." and confetti.
 */
export type GoalsFrame = {
  dawnOpacity: number;
  bigOpacity: number;
  bigY: number;
  /** Characters of "One more thing…" shown, 0..1. */
  kicker: number;
  /**
   * The headline block's top (px on the canvas), and how far it has moved up
   * (0..1): the design shrinks its type 46 → 34px on the way, drawn here as
   * the large headline giving way to the small one (opacity, not a font-size
   * animation, so nothing reflows a frame).
   */
  headTop: number;
  up: number;
  headOpacity: number;
  headY: number;
  subOpacity: number;
  ctaOpacity: number;
  ctaLive: boolean;
  rows: { opacity: number; y: number; live: boolean }[];
  stamp: StampDrop;
  lockOpacity: number;
  lockY: number;
  lock2Opacity: number;
  confetti: ConfettiPiece[];
};

export function goalsFrame(t: number, done: boolean): GoalsFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const up = done ? 1 : easeInOut(sg(0.32, 0.5));
  return {
    dawnOpacity: 0.4 + 0.6 * (done ? 1 : sg(0, 0.5)),
    bigOpacity: done ? 0.6 : sg(0.3, 0.55),
    bigY: (1 - (done ? 1 : easeOut(sg(0.3, 0.6)))) * 40,
    kicker: done ? 1 : sg(0.02, 0.14),
    headTop: done ? 92 : 300 - 208 * up,
    up,
    headOpacity: done ? 1 : sg(0.14, 0.22),
    headY: (1 - (done ? 1 : easeOut(sg(0.14, 0.22)))) * 14,
    subOpacity: done ? 0 : sg(0.48, 0.56),
    ctaOpacity: done ? 0 : sg(0.78, 0.88),
    ctaLive: !done && t > 0.8,
    rows: [0, 1, 2].map((i) => {
      const p = sg(0.52 + i * 0.07, 0.64 + i * 0.07);
      return { opacity: easeOut(p), y: (1 - easeOut(p)) * 26, live: p > 0.6 };
    }),
    stamp: stampDrop(done ? sg(0.02, 0.16) : 0),
    lockOpacity: sg(0.24, 0.3),
    lockY: (1 - easeOut(sg(0.24, 0.3))) * 12,
    lock2Opacity: sg(0.3, 0.36),
    confetti: done ? confettiAt(GOLD_CONFETTI, (t - 0.16) * 7) : [],
  };
}
