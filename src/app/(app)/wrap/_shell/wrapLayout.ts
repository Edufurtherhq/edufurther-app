/**
 * How a wrap lays out (owner, 13 Dec; the Platform wrap too, PRD 32 PR 7f):
 * the centred phone card, the designed layout and everyone's default, or the
 * two-column full-window page, which a reader may choose on a large screen.
 */
export type WrapLayout = 'card' | 'wide';

export const WRAP_LAYOUTS: readonly WrapLayout[] = ['card', 'wide'];

/** Everyone starts here, large screens included. */
export const DEFAULT_LAYOUT: WrapLayout = 'card';

/**
 * The device's saved choice: a layout name only, nothing personal. One key
 * for the letter and the Platform wrap (useWrapLayout).
 */
export const LAYOUT_STORAGE_KEY = 'ef-wrap-layout';

/**
 * Wide is offered from here: a laptop or a landscape tablet (1024+) that is
 * wider than tall. The card's own stage is 560×820, so at 1024 a two-column
 * page has room the card leaves empty; below it the two look alike.
 */
export const WIDE_MIN_W = 1024;

/** A window the wide page is for: 1024+ and wider than tall. */
export function isWideWindow(viewW: number, viewH: number): boolean {
  return viewW >= WIDE_MIN_W && viewW > viewH;
}

/**
 * The layout in force: the saved choice on a large screen, else the card. A
 * window that shrinks falls back to the card without forgetting the choice.
 */
export function decideLayout(saved: WrapLayout, viewW: number, viewH: number): WrapLayout {
  return isWideWindow(viewW, viewH) ? saved : 'card';
}
