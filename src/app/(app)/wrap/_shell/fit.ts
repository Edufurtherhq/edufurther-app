/**
 * How the letter sits in the window (PRD 32: "The 560×820 letter scales down to
 * fit short windows, never below 45%").
 *
 * Wide enough for the arrows: the whole 560×820 stage (arrows either side of
 * the 390×780 letter). Narrower (a phone): the letter alone, 390×780, since
 * the arrows would only shrink it; the tap zones do their job there. Either
 * way it scales down to fit, never up, and never below the floor: below that
 * the dialog scrolls rather than shrink the text past reading.
 */
export const STAGE = { w: 560, h: 820 } as const;
export const LETTER = { w: 390, h: 780 } as const;
export const MIN_SCALE = 0.45;

/** The Platform wrap's canvas (PlatformWrap.dc.html): taller, and never arrows beside it. */
export const PLATFORM_CANVAS = { w: 540, h: 960 } as const;

export type Canvas = { readonly w: number; readonly h: number };
export type Fit = { arrows: boolean; w: number; h: number; scale: number };

/**
 * `canvas` the story's drawing; `stage` the wider box with the side arrows
 * (the letter's), or null for a story drawn without them (the Platform wrap:
 * its arrows only show on focus, at the edge).
 */
export function fitLetter(
  viewW: number,
  viewH: number,
  canvas: Canvas = LETTER,
  stage: Canvas | null = STAGE,
): Fit {
  const arrows = !!stage && viewW >= stage.w;
  const box = arrows && stage ? stage : canvas;
  const raw = Math.min(1, viewW / box.w, viewH / box.h);
  return { arrows, w: box.w, h: box.h, scale: Math.max(MIN_SCALE, raw) };
}
