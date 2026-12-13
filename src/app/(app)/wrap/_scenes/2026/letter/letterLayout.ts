import type { WrapLetter } from '@/lib/api/data/wraps';

/*
 * The final page is one height (owner, 13 Dec): the card as tall as the
 * design's fullest page (LetterV2 scene 11), the footer (sign-off, seal,
 * P.S.) pinned to its foot, and the body the server's words only, with room
 * for LetterV2's body and no more: 19 lines at 12px. Past that, the body is
 * cut at the end of a whole sentence, never mid-sentence, so it never runs
 * into the footer. Heights from the drawn page: a 12px × 1.45 line, 5px
 * between paragraphs; the card's 600px less its 245px of stripe,
 * letterhead, footer and P.S. (measured at 390) leaves 355px of body. One
 * budget with or without the P.S., so setting goals never takes words away.
 */
const LINE_PX = 12 * 1.45;
const GAP_PX = 5;
export const BODY_PX = 355;
/**
 * The body's word limit when the server sends none (`content.body_max_words`):
 * 19 lines of about 8.4 words. The line budget still decides, as long words
 * wrap sooner.
 */
export const LETTER_MAX_WORDS = 160;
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

export const wordCount = (paragraphs: readonly string[]) =>
  paragraphs.reduce((n, p) => n + p.split(/\s+/).filter(Boolean).length, 0);

/**
 * Where a paragraph may be cut: just after a sentence's closing mark (and
 * any closing quote or bracket) that is followed by whitespace and then not
 * a lower-case letter. A dot inside a token ("4.5 hours", "4.9 stars", a
 * URL) is never followed by whitespace, and "e.g. the" goes on in lower
 * case, so neither is a cut. Offsets into the paragraph as sent.
 */
export function sentenceEnds(p: string): number[] {
  const ends: number[] = [];
  for (const m of p.matchAll(/[.!?][”"’)]*(?=\s+(?![a-z])|\s*$)/g))
    ends.push(m.index + m[0].length);
  return ends;
}

/**
 * The letter's paragraphs as the page draws them: the server's, unchanged
 * when they fit. Past the page or the word limit, cut at the end of a whole
 * sentence: the last sentence goes first, an emptied paragraph with it, the
 * salutation stays. Every kept paragraph is a prefix of the server's own,
 * byte for byte.
 */
export function letterParagraphs(l: WrapLetter): string[] {
  const maxWords = l.content.bodyMaxWords ?? LETTER_MAX_WORDS;
  const fits = (ps: readonly string[]) => bodyPx(ps) <= BODY_PX && wordCount(ps) <= maxWords;
  const out = [...l.content.letter];
  while (!fits(out) && out.length > 1) {
    const last = out[out.length - 1]!;
    const keep = sentenceEnds(last).filter((e) => e < last.trimEnd().length);
    if (keep.length > 0) out[out.length - 1] = last.slice(0, keep[keep.length - 1]);
    else out.pop();
  }
  return out;
}
