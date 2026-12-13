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

/** The top topic's key: v2's top_topic, else v1's first ranked topic. */
const topTopicKey = (l: WrapLetter) => l.figures.topTopic?.key ?? l.figures.topics[0]?.slug ?? null;

/** V2 P4: "She helped them put into words who they are…", a busy year led by documents (V3 has none). */
function putIntoWords(l: WrapLetter, server: readonly string[]): string | null {
  if (l.tier === 'light' || topTopicKey(l) !== 'document-preparation') return null;
  if (says(server, /put into words/i)) return null;
  return C.letterPutIntoWords(l.mentor.firstName);
}

/** The Anchor, by its key; a v1 letter has no key, so by its glyph. */
function isAnchor(l: WrapLetter): boolean {
  const a = l.content.archetype;
  return !!a && (a.key === 'anchor' || (a.key === null && a.icon === 'anchor'));
}

/** V2 P5: "Our community leans on her…", the Anchor's own sentence. */
function anchor(l: WrapLetter, server: readonly string[]): string | null {
  if (!isAnchor(l) || says(server, /community leans on/i)) return null;
  return C.letterAnchor(l.mentor.firstName);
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

/*
 * The page has room for the design's body and no more: LetterV2's six
 * paragraphs (19 lines at 12px) and its P.S. sit just above the seal hint.
 * A server letter that runs longer (its own personal line) gives up the
 * design's least load-bearing sentences first, so the card never runs into
 * the hint or the buttons. Heights from the drawn page: a 12px × 1.45 line,
 * 5px between paragraphs, 363px of body with a P.S. (measured at 390), and
 * 37px more without one (its 55px block, less the hint's 18px drop).
 */
const LINE_PX = 12 * 1.45;
const GAP_PX = 5;
export const BODY_PX = { ps: 363, none: 400 } as const;
/** Characters on a line of the 314px column, counted short so a guess runs long. */
const LINE_CHARS = 50;

/** Lines a paragraph wraps to, greedily by word. */
export function lineCount(text: string, width = LINE_CHARS): number {
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (used === 0) used = word.length;
    else if (used + 1 + word.length <= width) used += 1 + word.length;
    else {
      lines += 1;
      used = word.length;
    }
  }
  return lines;
}

/** The body's drawn height, estimated. */
export const bodyPx = (paragraphs: readonly string[]) =>
  paragraphs.reduce((h, p) => h + lineCount(p) * LINE_PX, 0) +
  Math.max(0, paragraphs.length - 1) * GAP_PX;

type Sentence = { text: string | null; para: number; keep: number };

/** The letter's paragraphs as the page draws them: the server's, then the design's close. */
export function letterParagraphs(l: WrapLetter): string[] {
  const server = l.content.letter;
  // Paragraph (as the design groups them) and priority (higher stays longer).
  const all: Sentence[] = [
    { text: putIntoWords(l, server), para: 0, keep: 1 },
    { text: momentum(l, server), para: 0, keep: 3 },
    { text: fiveStars(l, server), para: 0, keep: 5 },
    { text: share(l, server), para: 1, keep: 4 },
    { text: anchor(l, server), para: 1, keep: 2 },
    { text: close(l, server), para: 2, keep: 6 },
  ];
  const room = l.state.ps?.trim() ? BODY_PX.ps : BODY_PX.none;
  let kept = all.filter((s) => s.text !== null);
  const draw = () =>
    [0, 1, 2]
      .map((n) => joined(...kept.filter((s) => s.para === n).map((s) => s.text)))
      .filter((p): p is string => p !== null);
  while (kept.length > 0 && bodyPx([...server, ...draw()]) > room) {
    const least = kept.reduce((a, b) => (b.keep < a.keep ? b : a));
    kept = kept.filter((s) => s !== least);
  }
  return [...server, ...draw()];
}
