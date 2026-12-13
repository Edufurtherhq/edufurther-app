import { thankYouFaces, type PlatformWrap } from '@/lib/api/data/platformWrap';
import { beats, pop } from '../motion';

/** The thank-you scene's length (PlatformWrap.dc.html s9b: 8.2 s). */
export const THANKS_SECONDS = 8.2;

/**
 * Reduced motion draws the scene still, in its two lines: "To all of our
 * mentors…" for the first half of the page's reading time, then "We say
 * thank you." (a cut), the faces at rest throughout. At least 6 s each.
 */
export const THANKS_DWELL_SECONDS = 12;
export const reducedTime = (dwell: number) => (dwell < 0.5 ? 4.0 / THANKS_SECONDS : 1);

/**
 * The mentors who held sessions this year, for the grid: at most 16, the
 * server's order (those with a photo first). On the public link they are
 * public profiles only and a photo is ours (publicPhoto) or their initial.
 * Mentors only: the contract sends no mentee's face or name here.
 */
export type ThanksView = { faces: { firstName: string; avatarUrl: string | null }[] };

export const selectThanks = (w: PlatformWrap): ThanksView => ({
  faces: thankYouFaces(w.mentors).map((m) => ({ firstName: m.firstName, avatarUrl: m.avatarUrl })),
});

/** No mentor to thank, no scene. */
export const hasThanks = (w: PlatformWrap) => w.mentors.length > 0;

/** The grid's columns and rows (centres on the 540×960 canvas); odd columns sit 36 lower. */
const COL_X = [74, 206, 338, 470] as const;
const ROW_Y = [392, 520, 648, 776] as const;

/** The face colours in turn, shifted one along each row (MCOL). */
export const FACE_GROUNDS = ['blue', 'mintBright', 'gold', 'violet', 'mint', 'blueDeep'] as const;
export type FaceGround = (typeof FACE_GROUNDS)[number];

/** How many rows of faces there are (Wide centres them by it). */
export const faceRows = (faces: number) => Math.ceil(faces / COL_X.length);

/** Where face `i` sits (its 128-px box's top left) and its colour. */
export function faceSlot(i: number): { left: number; top: number; ground: FaceGround } {
  const c = i % COL_X.length;
  const r = Math.floor(i / COL_X.length);
  return {
    left: COL_X[c]! - 64,
    top: ROW_Y[r]! + (c % 2 ? 36 : 0) - 64,
    ground: FACE_GROUNDS[(i + r) % FACE_GROUNDS.length]!,
  };
}

/**
 * The scene at `t` (0..1 of 8.2 s): the first line rises in, the faces pop
 * in one by one and their names fade in, then they bob gently; the first
 * line goes, every face hops as "We say thank you." rises in. Reduced
 * motion (`still`): no pop, bob or hop.
 */
export function thanksFrame(t: number, faces: number, still = false) {
  const { sec, at, up } = beats(t, THANKS_SECONDS);
  return {
    firstOpacity: at(0.3, 0.8) * (1 - at(4.4, 4.8)),
    firstY: still ? 0 : up(0.3, 0.8),
    thanksOpacity: at(4.8, 5.3),
    thanksY: still ? 0 : up(4.8, 5.3),
    faces: Array.from({ length: faces }, (_, i) => {
      const p = still ? 1 : at(1.0 + i * 0.09, 1.45 + i * 0.09);
      const hop = still ? 0 : Math.sin(Math.PI * at(4.9 + i * 0.05, 5.3 + i * 0.05));
      const bob = !still && p >= 1 ? Math.sin(sec * 2.2 + i) * 3 : 0;
      return {
        opacity: p > 0 ? 1 : 0,
        scale: pop(p),
        y: bob - 16 * hop,
        nameOpacity: still ? 1 : at(1.4 + i * 0.09, 1.8 + i * 0.09),
      };
    }),
  };
}
