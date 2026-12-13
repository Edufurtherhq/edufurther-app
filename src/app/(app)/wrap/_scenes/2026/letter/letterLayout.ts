import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { selectArchetype } from '../archetype/archetypeFrame';
import { oneIn } from '../share/shareFrame';

/*
 * The final letter's body as LetterV2/V3 (scene 11) lays it out: the
 * server's paragraphs, then the closing ones the design writes after them
 * (owner, 13 Dec: "filled up … just as it's shown in the design"). The
 * content file sends three or four paragraphs; the design's page has five
 * (V3, a light year) or six (V2). Each closing sentence is the design's own,
 * by name, built only from what the letter already carries, by the same
 * definition its own scene uses, and only when that is there: nothing is
 * guessed, nothing stored, no mentee named. A server letter that already
 * says it wins.
 */

/** A quoted review longer than this would push the page past its canvas. */
export const QUOTE_MAX = 160;

/** "three" up to ten, as the design spells the share; digits past that. */
const inWords = (n: number) => C.numberWords[n - 1] ?? String(n);

const says = (paragraphs: readonly string[], pattern: RegExp) =>
  paragraphs.some((p) => pattern.test(p));

/** V3 P4: "He saved his strongest months for last…", the Momentum Maker stamp's story. */
function momentum(l: WrapLetter, server: readonly string[]): string | null {
  const earned = l.content.stamps.some((s) => s.key === 'momentum_maker');
  if (!earned || says(server, /strongest months|momentum/i)) return null;
  return C.letterMomentum(l.mentor.firstName);
}

/**
 * V2/V3 P4: "Every review … was five stars." The rating figure at 5.0; with
 * no rating, the written reviews when they are all of them (fewer than the
 * three the server sends at most) and all five stars. One review is quoted,
 * as V3 names what it said.
 */
function fiveStars(l: WrapLetter, server: readonly string[]): string | null {
  if (says(server, /five[- ]stars?/i)) return null;
  const first = l.mentor.firstName;
  const r = l.figures.rating;
  const reviews = l.reviews;
  const count = r ? r.count : reviews.length < 3 ? reviews.length : 0;
  const allFive = r ? r.value >= 5 : reviews.every((v) => v.stars === 5);
  if (count < 1 || !allFive) return null;
  const one = count === 1 && reviews.length === 1 ? reviews[0]!.text.trim() : '';
  if (one && one.length <= QUOTE_MAX) return C.letterOneReview(first, one);
  return C.letterFiveStars(first, count);
}

/** V2 P5: "One in every three minutes … placing her in the top 6%." The share scene's 1-in-N. */
function share(l: WrapLetter, server: readonly string[]): string | null {
  const pct = l.figures.sharePct;
  if (pct === null || pct <= 0 || says(server, /\bin every\b/i)) return null;
  const n = oneIn(pct);
  // Half or more of all mentoring: "one in every one" says nothing.
  if (n < 2) return null;
  return C.letterShare(inWords(n), l.mentor.firstName, l.figures.topPct);
}

/** V2 P6 / V3 P5: "We call her the Anchor, and we recommend her without reservation." */
function close(l: WrapLetter, server: readonly string[]): string | null {
  const a = selectArchetype(l);
  if (!a || says(server, /without reservation/i)) return null;
  const name = a.article ? `${a.article.toLowerCase()} ${a.word}` : a.word;
  return C.letterClose(l.mentor.firstName, name);
}

const joined = (...s: (string | null)[]) => s.filter((x) => x !== null).join(' ') || null;

/** The letter's paragraphs as the page draws them: the server's, then the design's close. */
export function letterParagraphs(l: WrapLetter): string[] {
  const server = l.content.letter;
  const added = [
    joined(momentum(l, server), fiveStars(l, server)),
    share(l, server),
    close(l, server),
  ];
  return [...server, ...added.filter((p): p is string => p !== null)];
}
