import { easeInOut, easeOut, segment } from '../../../_engine/timeline';
import { confettiAt, GOLD_CONFETTI, type ConfettiPiece } from '../frame';

/**
 * The year at a glance at a moment (LetterV2.dc.html scene 14, its maths as
 * drawn, 11 s). The nine tiles arrive as one big mosaic and zoom out to a 3×3
 * grid; then four of them settle on the white poster while the rest fly out,
 * the poster and its caption come in, and gold confetti bursts twice.
 */
export type RecapTileFrame = {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  /** The settled tiles over the others, the archetype over the grid. */
  z: number;
};

export type RecapFrame = {
  headOpacity: number;
  headY: number;
  posterOpacity: number;
  posterScale: number;
  captionOpacity: number;
  tiles: RecapTileFrame[];
  confetti: ConfettiPiece[];
};

/** Where the four kept tiles land on the poster, in the order they land. */
export const KEY_SPOTS: readonly (readonly [number, number])[] = [
  [42, 213],
  [201, 213],
  [42, 388],
  [201, 388],
];
/** A kept tile's size on the poster. */
export const KEY_SCALE = 1.36;
/** The tile's box (the grid steps are 117 × 129). */
export const TILE_W = 108;
export const TILE_H = 120;
/** How far the resting grid sits below its 150 row (the design's 390 - 339): the gap under the heading. */
const GRID_DROP = 51;

export function recapFrame(t: number, keys: readonly number[], count = 9): RecapFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const z = easeInOut(sg(0.04, 0.38));
  const S = Math.exp(Math.log(3.6) * (1 - z));
  const Tx = 195 - 195 * S;
  // As drawn (LetterV2 scene 14: Ty = 390 - 339·S, a zoom about the grid's
  // centre 339): at rest (S = 1) the grid sits GRID_DROP below its 150 row,
  // clear of the heading (top 92) above it.
  const Ty = 339 + GRID_DROP - 339 * S;
  const out = sg(0.5, 0.58);

  const tiles = Array.from({ length: count }, (_, i): RecapTileFrame => {
    const wx = 24 + (i % 3) * 117;
    const wy = 150 + Math.floor(i / 3) * 129;
    let x = wx * S + Tx;
    let y = wy * S + Ty;
    let k = S;
    let opacity = 1;
    let zi = i === 4 ? 4 : 2;
    const j = keys.indexOf(i);
    const spot = KEY_SPOTS[j];
    if (j >= 0 && spot) {
      const e = easeInOut(sg(0.52 + j * 0.025, 0.66 + j * 0.025));
      x += (spot[0] - x) * e;
      y += (spot[1] - y) * e;
      k += (KEY_SCALE - k) * e;
      zi = 5;
    } else {
      x += (wx + 54 - 195) * 0.5 * out;
      y += (wy + 60 - 339) * 0.5 * out;
      k *= 1 - 0.3 * out;
      opacity = 1 - out;
    }
    return { x, y, scale: k, opacity, z: zi };
  });

  return {
    headOpacity: sg(0.3, 0.38) * (1 - sg(0.5, 0.55)),
    headY: (1 - easeOut(sg(0.3, 0.38))) * 12,
    posterOpacity: sg(0.55, 0.64),
    posterScale: 0.94 + 0.06 * easeOut(sg(0.55, 0.68)),
    captionOpacity: sg(0.74, 0.8),
    tiles,
    confetti: [
      ...confettiAt(GOLD_CONFETTI, (t - 0.36) * 11),
      ...confettiAt(GOLD_CONFETTI.slice(0, 56), (t - 0.66) * 11),
    ],
  };
}
