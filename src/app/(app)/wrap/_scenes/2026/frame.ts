import { clamp01, easeOut } from '../../_engine/timeline';

/**
 * Maths more than one 2026 scene draws with (LetterV2/V3.dc.html). Easing,
 * beats and typing are the engine's (_engine/timeline.ts); this holds what is
 * the design's own.
 */

/** A stamp being dropped onto the page at a moment. */
export type StampDrop = {
  opacity: number;
  scale: number;
  /** px, from above. */
  y: number;
  /** deg, on top of the stamp's own tilt. */
  rotate: number;
  /** The drop shadow: long and soft while it's in the air, short once down. */
  shadowY: number;
  shadowBlur: number;
  shadowAlpha: number;
};

/**
 * The stamp drop (the design's STP): it falls for the first 62% of `p`,
 * shrinking and turning to rest, then lands with a small bounce.
 */
export function stampDrop(p: number): StampDrop {
  const d = clamp01(p / 0.62);
  const st = clamp01((p - 0.62) / 0.38);
  const fall = d * d;
  const land = Math.sin(Math.PI * st) * (1 - st);
  const lift = 1 - fall;
  return {
    opacity: easeOut(clamp01(p / 0.22)),
    scale: d < 1 ? 1.18 - 0.21 * fall : 0.97 + 0.03 * easeOut(st) + 0.012 * land,
    y: -30 * (1 - fall),
    rotate: 7 * (1 - easeOut(d)) - 1.2 * land,
    shadowY: 6 + 18 * lift,
    shadowBlur: 10 + 22 * lift,
    shadowAlpha: 0.35 - 0.17 * lift,
  };
}

/** A number counting up to `n` as `p` goes 0 → 1 (eased, whole numbers). */
export const countUp = (n: number, p: number) => Math.round(n * easeOut(clamp01(p)));
