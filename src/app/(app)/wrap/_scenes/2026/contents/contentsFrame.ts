import { warpContentsTime } from '@/lib/wrap/sound';
import { easeBack, easeInOut, easeOut, segment } from '../../../_engine/timeline';
import { confettiAt, makeConfetti, type ConfettiAt } from '../frame';

/**
 * Contents at a moment (LetterV2.dc.html scene 3, its maths as drawn). 18 s on
 * a warped clock (the first three quarters run slower, warpContentsTime, the
 * same warp the cue table uses): "Before we begin" rises in line by line with
 * confetti and a "Shall we?" disc; then the grid of what's inside; then the
 * first tile grows to fill the page, into the scene after.
 */

/** The canvas and the grid (LetterV2: x = 24 + col·117, y = 214 + row·129, 108×120). */
export const CANVAS = { w: 390, h: 780 } as const;
export const TILE = { w: 108, h: 120, radius: 16 } as const;
export const tileAt = (i: number) => ({ x: 24 + (i % 3) * 117, y: 214 + Math.floor(i / 3) * 129 });

/** The break's lines: type role, size (px), line height, top margin (px). */
export const BREAK_LINES = [
  { role: 'head', size: 38, lh: 1.04, mt: 12 },
  { role: 'head', size: 38, lh: 1.04, mt: 0 },
  { role: 'disp', size: 66, lh: 0.9, mt: 4 },
  { role: 'head', size: 38, lh: 1.04, mt: 6 },
  { role: 'ital', size: 44, lh: 1, mt: 0 },
  { role: 'disp', size: 124, lh: 0.86, mt: 6 },
] as const;

/** The burst under the break: 48 pieces, six colours (the scene's CSS names them). */
const BURST = makeConfetti({
  seed: 11,
  count: 48,
  colours: 6,
  angle: [48, 84],
  speed: [760, 1280],
  drift: [150, 280],
  maxDelay: 0.12,
});

export type TileFrame = {
  opacity: number;
  y: number;
  /** The labels' fade (the first tile's, as it grows). */
  labels: number;
  /** Takes taps now. */
  active: boolean;
  /** The first tile's growth: translate and scale of its ground, 0 = in the grid. */
  grow: { x: number; y: number; sx: number; sy: number; rx: number; ry: number } | null;
};

export type ContentsFrame = {
  kicker: number;
  breakOpacity: number;
  breakY: number;
  lines: { y: number; rotate: number }[];
  shallOpacity: number;
  shallScale: number;
  shallRotate: number;
  headOpacity: number;
  tiles: TileFrame[];
  confetti: ConfettiAt[];
};

/** The grid at rest (raw t): every tile in, the heading up, not yet growing. */
export const CONTENTS_REST_T = 0.8;

export function contentsFrame(t: number, tileCount: number): ContentsFrame {
  const sg = (a: number, b: number) => segment(t, warpContentsTime(a), warpContentsTime(b));
  const Z = easeInOut(sg(0.86, 0.96));
  const fadeGrid = 1 - sg(0.84, 0.88);
  const tiles = Array.from({ length: tileCount }, (_, i): TileFrame => {
    const p = sg(0.5 + i * 0.018, 0.56 + i * 0.018);
    const first = i === 0;
    const { x, y } = tileAt(i);
    const sx = 1 + (CANVAS.w / TILE.w - 1) * Z;
    const sy = 1 + (CANVAS.h / TILE.h - 1) * Z;
    const r = TILE.radius * (1 - Z);
    return {
      opacity: easeOut(p) * (first ? 1 : fadeGrid),
      y: (1 - easeOut(p)) * 24,
      labels: first ? 1 - sg(0.86, 0.9) : 1,
      active: p > 0.5 && t < 0.84,
      grow: first ? { x: -x * Z, y: -y * Z, sx, sy, rx: r / sx, ry: r / sy } : null,
    };
  });
  const tau = t * 18 - 0.27 * 15;
  return {
    kicker: sg(0.01, 0.04),
    breakOpacity: 1 - sg(0.44, 0.48),
    breakY: -sg(0.44, 0.48) * 24,
    lines: BREAK_LINES.map((l, i) => {
      const p = easeOut(sg(0.03 + i * 0.03, 0.1 + i * 0.03));
      return { y: (1 - p) * l.size * 1.15, rotate: (1 - p) * (i % 2 ? -5 : 5) };
    }),
    shallOpacity: sg(0.27, 0.3) * (1 - sg(0.42, 0.46)),
    shallScale: (0.4 + 0.6 * easeBack(sg(0.27, 0.34))) * (1 - 0.25 * sg(0.42, 0.46)),
    shallRotate: -30 * (1 - easeOut(sg(0.27, 0.36))),
    headOpacity: sg(0.49, 0.53) * fadeGrid,
    tiles,
    confetti: confettiAt(BURST, tau, { fadeAt: 2.4, until: 3.4 }),
  };
}
