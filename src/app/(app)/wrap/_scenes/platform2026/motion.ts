import { easeBack, easeOut, segment } from '../../_engine/timeline';

/**
 * What every Platform wrap scene draws with (PlatformWrap.dc.html helpers).
 * The design times its beats in seconds since the scene began, not as a
 * fraction of it, so a scene reads them through `beats`.
 */

/** The design's px(): one decimal. */
export const px = (n: number) => `${n.toFixed(1)}px`;

/**
 * The beats of a scene `seconds` long at `t` (0..1): `at(a, b)` is the
 * design's sg(a, b), `up(a, b, d)` its rise of `d` px to rest.
 */
export function beats(t: number, seconds: number) {
  const sec = t * seconds;
  const at = (a: number, b: number) => segment(sec, a, b);
  const up = (a: number, b: number, d = 20) => (1 - easeOut(at(a, b))) * d;
  return { sec, at, up };
}

/** The design's eb(): its overshoot is a touch bigger than the letter's. */
export const pop = (x: number) => easeBack(x, 1.5);

/**
 * How much a big figure shrinks so it keeps to its line: the design sized
 * it for `fits` digits ("100", "17"); a longer one (with its thousands
 * commas, with their room about 0.6 of a digit) scales down to the same width.
 */
export function figureFit(text: string, fits: number): number {
  const width = [...text].reduce((w, ch) => w + (/\d/.test(ch) ? 1 : 0.6), 0);
  return width > fits ? fits / width : 1;
}
