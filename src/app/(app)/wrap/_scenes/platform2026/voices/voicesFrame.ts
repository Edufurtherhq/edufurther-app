import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { easeOut } from '../../../_engine/timeline';
import { beats } from '../motion';

/** The voices scene's length (PlatformWrap.dc.html s8: 8.4 s). */
export const VOICES_SECONDS = 8.4;

/** When each quote comes in (s): the design's three, one after another. */
const QUOTE_AT = [1.9, 4.0, 6.1] as const;

/**
 * Reduced motion reads the quotes one at a time, still, through the page's
 * reading time (a cut, no movement): at least 6 s for each of three.
 */
export const VOICES_DWELL_SECONDS = 18;

/**
 * The average rating, and up to three mentees' words. Never a name: every
 * quote is signed "A mentee" (the PRD's public form, in-app as well), so the
 * view carries no first name to leak.
 */
export type VoicesView = {
  year: number;
  rating: { value: number; count: number } | null;
  quotes: string[];
};

export const selectVoices = (w: PlatformWrap): VoicesView => ({
  year: w.edition.year,
  rating: w.figures.rating && w.figures.rating.count > 0 ? { ...w.figures.rating } : null,
  quotes: w.content.quotes
    .map((q) => q.text.trim())
    .filter(Boolean)
    .slice(0, QUOTE_AT.length),
});

/** Whether there is a rating or a quote to show. */
export const hasVoices = (w: PlatformWrap) => {
  const v = selectVoices(w);
  return v.rating !== null || v.quotes.length > 0;
};

/** The quote mark's colour in turn: gold, bright mint, blue (as drawn). */
export const QUOTE_MARKS = ['gold', 'mint', 'blue'] as const;

/**
 * How much a quote shrinks from the design's 40px: not at all up to its
 * longest (about 110 characters); a longer one steps down, to 0.7 at most,
 * so it stays above the pips.
 */
export const quoteFit = (text: string) =>
  text.length <= 120 ? 1 : Math.max(0.7, +Math.sqrt(120 / text.length).toFixed(3));

/** One quote at a moment: shown (0..1) and its rise (px, + down). */
export type QuoteMotion = { opacity: number; y: number; active: boolean };

/**
 * The scene at `t` (0..1 of 8.4 s): the rating counts up and its stars fill,
 * then each quote rises in, and rises out as the next comes (the last
 * stays). Under reduced motion `show` names the one quote on screen, at rest.
 */
export function voicesFrame(t: number, quotes: number, show: number | null = null) {
  const { sec, at } = beats(t, VOICES_SECONDS);
  const r = easeOut(at(0.3, 1.4));
  return {
    /** How far the rating has counted and its stars filled (0..1). */
    rating: show === null ? r : 1,
    quotes: Array.from({ length: quotes }, (_, i): QuoteMotion => {
      // Still: the one on screen at rest, those before it gone up and those
      // after it not yet risen, where the timeline leaves them.
      if (show !== null)
        return {
          opacity: i === show ? 1 : 0,
          y: i < show ? -24 : i > show ? 24 : 0,
          active: i === show,
        };
      const s0 = QUOTE_AT[i]!;
      const last = i === quotes - 1;
      const e0 = last ? Infinity : QUOTE_AT[i + 1]! - 0.2;
      const inP = at(s0, s0 + 0.45);
      const outP = last ? 0 : at(e0, e0 + 0.3);
      return {
        opacity: inP * (1 - outP),
        y: (1 - easeOut(inP)) * 24 - outP * 24,
        active: sec >= s0 && (last || sec < QUOTE_AT[i + 1]!),
      };
    }),
  };
}

/** Under reduced motion: which quote the page's reading time has reached. */
export const reducedQuote = (dwell: number, quotes: number) =>
  Math.min(Math.max(quotes - 1, 0), Math.floor(dwell * quotes));
