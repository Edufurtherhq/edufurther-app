import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { beats, pop } from '../motion';

/** The wins scene's length (PlatformWrap.dc.html s7: 5.4 s). */
export const WINS_SECONDS = 5.4;

/** The design's stamp sheet: 4 × 2. More wins than that still draw eight. */
export const WINS_STAMPS = 8;

/**
 * The team's count of admissions and scholarships won (not in the database)
 * and their caption for it, if they wrote one. No count, or none, and there
 * is no scene (`shows`).
 */
export type WinsView = { wins: number; line: string | null; year: number };

export const selectWins = (w: PlatformWrap): WinsView => ({
  wins: w.content.wins ?? 0,
  line: w.content.winsLine?.trim() || null,
  year: w.edition.year,
});

export const hasWins = (w: PlatformWrap) => (w.content.wins ?? 0) > 0;

/** Each stamp's face, in the design's turn: gold, mint, white, pale mint. */
export const STAMP_FACES = ['gold', 'mint', 'white', 'mintPale'] as const;
export type StampFace = (typeof STAMP_FACES)[number];

/** A stamp's look: its face, a cap or a medal in turn, and its own tilt (deg). */
export const stampLook = (i: number): { face: StampFace; icon: IconName; tilt: number } => ({
  face: STAMP_FACES[i % STAMP_FACES.length]!,
  icon: i % 2 ? 'workspace_premium' : 'school',
  tilt: ((i * 37) % 9) - 4,
});

/** One stamp at a moment: shown, dropping in from above, turning to its tilt, landing with a bump. */
export type StampMotion = { opacity: number; y: number; rotate: number; scale: number };

/**
 * The scene at `t` (0..1 of 5.4 s): the count pops in, its line fades in,
 * the stamps drop onto the sheet one by one, then the caption. Reduced
 * motion: the last frame.
 */
export function winsFrame(t: number, stamps: number) {
  const { at } = beats(t, WINS_SECONDS);
  return {
    countScale: 0.6 + 0.4 * pop(at(0.3, 1.0)),
    unitOpacity: at(0.9, 1.4),
    captionOpacity: at(3.6, 4.1),
    stamps: Array.from({ length: stamps }, (_, i): StampMotion => {
      const p = at(1.5 + i * 0.2, 1.85 + i * 0.2);
      return {
        opacity: p > 0 ? 1 : 0,
        y: -(1 - p) * (1 - p) * 240,
        rotate: stampLook(i).tilt + (1 - p) * 12,
        scale: 1 + 0.18 * Math.sin(Math.PI * p) * (p < 1 ? 1 : 0),
      };
    }),
  };
}
