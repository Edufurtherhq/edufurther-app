import type { WrapLetter, WrapQuote, WrapReview } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { easeOut, segment, typed } from '../../../_engine/timeline';

export type RatingView = {
  rating: { value: number; count: number } | null;
  /** 0–4, the PM's order. Mentee text: shown as plain text only. */
  quotes: WrapQuote[];
  /**
   * v2's written reviews (the reviews scene): stars and a date under each,
   * and the mentee's first name in the private letter. Empty on the rating scene.
   */
  reviews: WrapReview[];
  year: number;
};

/** The most notes a stack holds (LetterV2 QBOT draws four). */
export const MAX_NOTES = 4;

export const selectRating = (l: WrapLetter): RatingView => ({
  rating: l.figures.rating,
  quotes: l.content.quotes.slice(0, MAX_NOTES),
  reviews: [],
  year: l.edition.year,
});

/**
 * The reviews scene (contract v2, in rating's place), drawn as LetterV2/V3
 * scene 9: the average rating first (both tiers, owner 15 Dec), then the
 * notes. An active letter stacks up to four, newest first (V2); a light letter
 * shows its newest one, whole and larger (V3). No rating: the notes alone.
 */
export const selectReviews = (l: WrapLetter): RatingView => ({
  rating: l.figures.rating,
  quotes: [],
  reviews: l.reviews.slice(0, l.tier === 'light' ? 1 : MAX_NOTES),
  year: l.edition.year,
});

/** Each card's tilt, the first highest (LetterV2 QBOT). */
const TILTS = [-3, 2.5, -1.5, 1] as const;
const SINGLE: readonly [number, number] = [40, -1.5];
/** The stack's room under "Tap a note" (Card layout) and a stacked card's height. */
export const STACK_ROOM = 472;
export const NOTE_H = 136;
/** The most a card steps down from the one above: they overlap by the card's blank bottom padding only. */
const STEP_MAX = 120;

/**
 * Where each card rests: bottom offset (px) and tilt. The design's 82px steps
 * hid each card's name and score under the next, with room to spare above
 * (owner, 15 Dec): the cards spread over the whole room, at most STEP_MAX
 * apart, the group centred. One card is V3's single note.
 */
export function slotsFor(n: number): (readonly [number, number])[] {
  if (n === 1) return [SINGLE];
  const step = Math.min(STEP_MAX, Math.floor((STACK_ROOM - NOTE_H) / Math.max(1, n - 1)));
  const base = Math.round((STACK_ROOM - ((n - 1) * step + NOTE_H)) / 2);
  return Array.from({ length: n }, (_, i) => [base + (n - 1 - i) * step, TILTS[i] ?? 0] as const);
}

/**
 * The scene at `t` (12 s, LetterV2/V3 scene 9). The rating counts up, then
 * "But numbers alone…" is typed; at .4 it lifts away and the notes drop in
 * one by one. No rating: the notes from the start. No notes: the rating stays.
 */
export function ratingFrame(t: number, value: number | null, quoteCount: number) {
  const sg = (a: number, b: number) => segment(t, a, b);
  const both = value !== null && quoteCount > 0;
  // V3 lands its single note a touch slower (QF .06 to V2's .055).
  const fall = quoteCount === 1 ? 0.06 : 0.055;
  const start = value === null ? 0.1 : 0.5;
  const land = (i: number) => start + i * 0.085 + fall;
  const slots = slotsFor(quoteCount);
  const cards = slots.map(([bottom, tilt], i) => {
    const s = start + i * 0.085;
    const p = sg(s, s + fall);
    const b = sg(land(i), land(i) + 0.05);
    const bounce = Math.sin(Math.PI * b) * (1 - b);
    let y = p < 1 ? -660 * Math.pow(1 - p, 2) : -12 * bounce;
    let r = tilt + (1 - p) * (i % 2 ? 16 : -16);
    const squash = p < 1 ? 1 : 1 - 0.045 * Math.sin(Math.PI * b) * (1 - b) * (b < 0.5 ? 1 : 0.4);
    // Each later card's landing nudges the ones beneath it.
    for (let k = i + 1; k < slots.length; k++) {
      const h = sg(land(k), land(k) + 0.045);
      const hb = Math.sin(Math.PI * h) * (1 - h) * Math.pow(0.7, k - i - 1);
      y += 7 * hb;
      r += (i % 2 ? 1.2 : -1.2) * hb;
    }
    return { bottom, y, r, squash, shown: p > 0, landed: p >= 1, lift: p < 1 ? 1 - p : 0 };
  });
  return {
    shown: (value ?? 0) * easeOut(sg(0, 0.1)),
    starsOpacity: sg(0.06, 0.12),
    numbers: typed(C.ratingNumbers, sg(0.14, 0.3)),
    caret: t > 0.13 && t < 0.33,
    ratingOpacity: both ? 1 - sg(0.4, 0.45) : value === null ? 0 : 1,
    ratingY: both ? -sg(0.4, 0.45) * 24 : 0,
    quotesOpacity: value === null ? 1 : quoteCount ? sg(0.46, 0.5) : 0,
    quotesY: value === null ? 0 : (1 - sg(0.46, 0.5)) * 10,
    tapOpacity: sg(0.86, 0.9),
    lands: cards.map((_, i) => land(i)),
    cards,
  };
}
