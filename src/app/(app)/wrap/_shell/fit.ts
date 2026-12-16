/**
 * How the letter sits in the window (PRD 32: "The 560×820 letter scales down to
 * fit short windows, never below 45%").
 *
 * Wide enough for the arrows: the whole 560×820 stage (arrows either side of
 * the 390×780 letter). Narrower (a phone): the letter alone, 390×780, since
 * the arrows would only shrink it; the tap zones do their job there. Either
 * way it scales to fit, never below the floor (below that the dialog scrolls
 * rather than shrink the text past reading) and, on a large screen, up to
 * MAX_SCALE, so text and pictures grow with the window (owner, 15 Dec).
 */
export const STAGE = { w: 560, h: 820 } as const;
export const LETTER = { w: 390, h: 780 } as const;
export const MIN_SCALE = 0.45;
/** How far a large screen may grow the letter: everything is drawn in vectors, so it stays sharp. */
export const MAX_SCALE = 1.5;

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
  const raw = Math.min(MAX_SCALE, viewW / box.w, viewH / box.h);
  return { arrows, w: box.w, h: box.h, scale: Math.max(MIN_SCALE, raw) };
}

// ---- The wide page (a mentor's choice on a large screen, wrapLayout.ts) ------

/**
 * A scene's drawing on the wide page: the letter's 780 tall, so every scene's
 * timeline keeps its heights, widened to two columns (words left, picture
 * right). A scene without a wide arrangement keeps its 390×780 phone drawing,
 * centred.
 */
export const WIDE_SCENE = { w: 1200, h: 780 } as const;

/** The column a wide scene puts its picture in: the phone drawing's 390, at x. */
export const WIDE_PICTURE_X = 720;

/**
 * The chrome around the page (OptionB.dc.html, 1440×900; OptionCLandscape,
 * 1194×834): the side margin, and the bands the bars and logo take above it
 * and Download and the arrows below it.
 */
export type WideFrame = { padX: number; top: number; bottom: number; scale: number };

export function fitWide(viewW: number, viewH: number, scene: Canvas): WideFrame {
  const padX = viewW >= 1366 ? 80 : 48;
  const top = 96;
  const bottom = viewH >= 880 ? 120 : 104;
  const raw = Math.min(MAX_SCALE, (viewW - 2 * padX) / scene.w, (viewH - top - bottom) / scene.h);
  return { padX, top, bottom, scale: Math.max(MIN_SCALE, raw) };
}
