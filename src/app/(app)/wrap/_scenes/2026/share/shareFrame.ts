import type { WrapLetter } from '@/lib/api/data/wraps';
import { easeOut, segment } from '../../../_engine/timeline';

/** The share scene's slice of the letter. `sharePct` null: the backend leaves the scene out. */
export type ShareView = { sharePct: number | null; year: number };

export const selectShare = (l: WrapLetter): ShareView => ({
  sharePct: l.figures.sharePct,
  year: l.edition.year,
});

/** Cleared past this when the finger lifts, the card comes off (LetterV2 checkScratch: 0.42). */
export const REVEAL_AT = 0.42;

/** So much of the card gone there is nothing left to scratch: it reveals even mid-stroke. */
export const CLEARED_ALL = 0.95;

/** This much of "1 in X" uncovered and it can be read: the card comes off, finger down or not. */
export const NUMBER_SHOWN = 0.7;

/**
 * Whether the card comes off now: as soon as "1 in X" is uncovered, even
 * mid-stroke (owner, 15 Dec: waiting for the finger felt slow once the
 * number showed). Otherwise once the finger lifts past REVEAL_AT, or when
 * the card is nearly all gone.
 */
export const shouldReveal = (cleared: number, held: boolean, number = 0) =>
  number >= NUMBER_SHOWN || (held ? cleared >= CLEARED_ALL : cleared > REVEAL_AT);

/** A box on the canvas, in its own pixels. */
export type Box = { x: number; y: number; w: number; h: number };

/**
 * How much of one box of the card is scratched away: the share of its pixels,
 * every `step`th in each direction, with alpha under 40. `alpha` is RGBA
 * image data `width` pixels wide; the box is clipped to it.
 */
export function clearedIn(alpha: ArrayLike<number>, width: number, box: Box, step = 4): number {
  const height = Math.floor(alpha.length / 4 / width);
  const x0 = Math.max(0, Math.floor(box.x));
  const y0 = Math.max(0, Math.floor(box.y));
  const x1 = Math.min(width, Math.ceil(box.x + box.w));
  const y1 = Math.min(height, Math.ceil(box.y + box.h));
  let clear = 0;
  let n = 0;
  for (let y = y0; y < y1; y += step)
    for (let x = x0; x < x1; x += step) {
      n++;
      if ((alpha[(y * width + x) * 4 + 3] ?? 255) < 40) clear++;
    }
  return n ? clear / n : 0;
}

/** "1 in 3": the share as one minute in every N (at least 1). */
export const oneIn = (pct: number) => Math.max(1, Math.round(100 / pct));

/** The number under the card grows as it is scratched (LetterV2 underZoom). */
export const underZoom = (cleared: number) => 0.84 + 0.16 * Math.min(1, cleared / REVEAL_AT);

/**
 * How much of the card is scratched away: the share of sampled pixels whose
 * alpha is under 40, one in every `stride` bytes (LetterV2 samples every 64th).
 */
export function clearedFraction(alpha: ArrayLike<number>, stride = 64): number {
  let clear = 0;
  let n = 0;
  for (let i = 3; i < alpha.length; i += stride) {
    n++;
    if ((alpha[i] ?? 255) < 40) clear++;
  }
  return n ? clear / n : 0;
}

/** The scratch card's confetti dots: the design's seeded generator, so every card is the same. */
export function scratchDots(w: number, h: number, n = 60) {
  let a = 7;
  const r = () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
  return Array.from({ length: n }, (_, i) => ({
    x: r() * w,
    y: r() * h,
    radius: 2 + r() * 3,
    tone: i % 3,
  }));
}

/** Where a pie is drawn: centre, radius and how far the slice pulls out (px). */
export type PieGeometry = { cx: number; cy: number; r: number; pull: number };

/** The letter's pie (LetterV2, a 300×250 box). */
const LETTER_PIE: PieGeometry = { cx: 150, cy: 125, r: 104, pull: 16 };

/**
 * The pie at `ex` (0..1, how far the slice has pulled out): the mentor's
 * wedge, the rest, and where "you" sits. Any share, not only a third. The
 * carousel draws the same pie smaller (`geo`).
 */
export function pie(pct: number, ex: number, geo: PieGeometry = LETTER_PIE) {
  const { cx: CX, cy: CY, r: R, pull } = geo;
  const frac = Math.min(0.999, Math.max(0.001, pct / 100));
  const a0 = -Math.PI / 2;
  const a1 = a0 + 2 * Math.PI * frac;
  const mid = (a0 + a1) / 2;
  const dx = Math.cos(mid) * pull * ex;
  const dy = Math.sin(mid) * pull * ex;
  const p = (a: number, ox: number, oy: number) =>
    `${(CX + ox + R * Math.cos(a)).toFixed(1)},${(CY + oy + R * Math.sin(a)).toFixed(1)}`;
  const big = frac > 0.5 ? 1 : 0;
  return {
    wedge: `M${(CX + dx).toFixed(1)},${(CY + dy).toFixed(1)} L${p(a0, dx, dy)} A${R},${R} 0 ${big} 1 ${p(a1, dx, dy)} Z`,
    rest: `M${CX},${CY} L${p(a1, 0, 0)} A${R},${R} 0 ${1 - big} 1 ${p(a0, 0, 0)} Z`,
    youX: Number((CX + dx + Math.cos(mid) * R * 0.58).toFixed(1)),
    youY: Number((CY + dy + Math.sin(mid) * R * 0.58 + 10).toFixed(1)),
  };
}

/** The reveal, 3.4 s after the card comes off (LetterV2 scene 7, v7a). */
export function shareFrame(t: number, pct: number) {
  const sg = (a: number, b: number) => segment(t, a, b);
  return {
    shown: pct * easeOut(sg(0, 0.35)),
    zoom: 0.94 + 0.06 * easeOut(sg(0, 0.2)),
    pieOpacity: sg(0.25, 0.35),
    pie: pie(pct, easeOut(sg(0.4, 0.6))),
    youOpacity: sg(0.55, 0.65),
    copyOpacity: sg(0.7, 0.8),
  };
}
