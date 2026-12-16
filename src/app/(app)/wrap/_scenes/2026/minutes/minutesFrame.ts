import type { WrapSceneKey } from '@/lib/api/data/wrapsWire';
import type { WrapContent, WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { formatCount } from '@/lib/utils/format';
import { clamp01, easeOut, segment } from '../../../_engine/timeline';

/**
 * Mentoring minutes (scene 4, LetterV2/V3.dc.html): "How many minutes do you
 * think you gave this year?" A slider and "Let's see"; the guess restarts
 * the timeline on the answer, which counts the real minutes in, underlines
 * them and says the same time in a unit (lectures, class periods) that fill
 * one by one. It waits on the question (4.2 s typed), then plays 11 s.
 */
export type MinutesView = {
  minutes: number;
  quiz: WrapContent['quizMinutes'];
  /** v2 `rules.minutes_guess`; a v1 letter always asks. False: the answer only. */
  guess: boolean;
  /** The ticket under the answer; null when the minutes make no whole unit. */
  ticket: MinutesTicket | null;
};

/** The same time, in units: what the ticket under the answer says. */
export type MinutesTicket = {
  /** The unit named in the ticket head (plural, as drawn). */
  headUnit: string;
  /** The unit beside the count. */
  unitLabel: string;
  unitMinutes: number;
  count: number;
  closing: string;
  /** Numbered cards (LetterV3) or a grid of small blocks (LetterV2). */
  cards: boolean;
};

/** Up to six units are drawn as numbered cards (LetterV3), more as a grid of small blocks (LetterV2). */
export const CARD_LIMIT = 6;
/** The block grid stops at four rows of twelve; the count beside it stays exact. */
export const BLOCK_LIMIT = 48;
/**
 * LetterV3 draws its class periods as one row of cards, three across as
 * drawn; up to eight share that row, one column each, at the same height (a
 * second row would run under the page's buttons; owner, 15 Dec). More: blocks.
 */
export const CARD_ROW = 8;
/** The design's own row: three across. Past it the cards narrow and stack centred. */
export const CARDS_AS_DRAWN = 3;

type Tier = NonNullable<WrapLetter['tier']>;

/** Each year's unit, as drawn: LetterV2's 90-minute lectures, LetterV3's 50-minute class periods. */
export const TIER_UNIT_MINUTES: Record<Tier, number> = { active: 90, light: 50 };

export function selectMinutes(l: WrapLetter): MinutesView {
  const r = l.rules;
  return {
    minutes: l.figures.minutes,
    quiz: { ...l.content.quizMinutes },
    guess: r ? r.minutesGuess : true,
    ticket:
      r && l.tier
        ? tierTicket(l, l.tier)
        : // v1 too: under one whole unit, the minutes alone (no ticket, no closing).
          l.figures.minutes < l.content.comparison.unitMinutes
          ? null
          : comparisonTicket(l.content.comparison),
  };
}

/** v1: the edition's comparison, as the server wrote it. */
function comparisonTicket(c: WrapContent['comparison']): MinutesTicket {
  return {
    headUnit: c.unitLabel,
    unitLabel: c.unitLabel,
    unitMinutes: c.unitMinutes,
    count: c.count,
    closing: c.closing,
    cards: c.count <= CARD_LIMIT,
  };
}

/**
 * v2: the unit the mentor's year draws (lectures for a busy year, class
 * periods for a lighter one). The server's comparison is used when it is in
 * that unit; else the count is the minutes over the unit, rounded half up
 * (as the server rounds), with the design's words. Under one whole unit:
 * none, the minutes alone (owner, 15 Dec: 30 minutes is never a 50-minute period).
 */
function tierTicket(l: WrapLetter, tier: Tier): MinutesTicket | null {
  const unitMinutes = TIER_UNIT_MINUTES[tier];
  if (l.figures.minutes < unitMinutes) return null;
  const count = Math.round(l.figures.minutes / unitMinutes);
  // A light year past one row of cards (eight) draws blocks, so the ticket stays on the page.
  const cards = tier === 'light' && count <= CARD_ROW;
  const c = l.content.comparison;
  if (c.unitMinutes === unitMinutes && c.count === count) return { ...comparisonTicket(c), cards };
  return {
    headUnit: C.tierUnit[tier](2),
    unitLabel: C.tierUnit[tier](count),
    unitMinutes,
    count,
    closing: C.tierClosing[tier](count, formatCount(count)),
    cards,
  };
}

/** The scene's key in the letter (its stored answer is read back by it). */
export const MINUTES_KEY = 'minutes' satisfies WrapSceneKey;

/** The question's length before a guess (LetterV2 DUR 4). */
export const ASK_MS = 4200;
/** The answer's length once guessed (anim(11000)). */
export const ANSWER_MS = 11000;

export type MinutesFrame = {
  /** 0..1 of the question typed. */
  question: number;
  askCaret: boolean;
  /** The slider and the button fading in. */
  controls: number;
  guessLine: number;
  /** Count-up progress of the real minutes (countUp eases it). */
  count: number;
  underline: number;
  sub: number;
  ticket: number;
  ticketY: number;
  /** 0..1 of the units filled. */
  units: number;
  caption: number;
};

export function minutesFrame(t: number, answered: boolean): MinutesFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const A = (a: number, b: number) => (answered ? sg(a, b) : 0);
  return {
    question: answered ? 1 : sg(0.04, 0.5),
    askCaret: !answered && t < 0.52,
    controls: answered ? 1 : sg(0.5, 0.62),
    guessLine: A(0, 0.04),
    count: A(0.02, 0.15),
    underline: A(0.13, 0.19),
    sub: A(0.15, 0.19),
    ticket: A(0.19, 0.24),
    ticketY: (1 - easeOut(A(0.19, 0.24))) * 30,
    units: A(0.26, 0.6),
    caption: A(0.62, 0.7),
  };
}

/** One unit as the fill passes it: filled past half way, with a pop while it fills. */
export function unitCell(units: number, i: number, n: number) {
  const q = clamp01(units * n - i);
  return { filled: q > 0.5, scale: 1 + (q < 1 ? 0.18 * Math.sin(Math.PI * q) : 0) };
}

/** Within the edition's tolerance of the real number: "Almost exactly right." */
export const isClose = (guess: number, minutes: number, tolerance: number) =>
  Math.abs(guess - minutes) <= tolerance;

/**
 * The slider's scale marks: quarters when each is a round hundred (V3: 0 100
 * 200 300 400), else thirds (V2: 0 960 1,920 2,880).
 */
export function sliderTicks(min: number, max: number): number[] {
  const parts = ((max - min) / 4) % 100 === 0 ? 4 : 3;
  return Array.from({ length: parts + 1 }, (_, i) => Math.round(min + ((max - min) * i) / parts));
}

/** The ticket head is one DM Mono line (9px, .14em: 6.66px a glyph) across
 * 306px, shared with the total: 45 glyphs, less one for the gap. */
const TICKET_HEAD_GLYPHS = 44;

/**
 * The unit the ticket head names: the whole label when the line fits, else
 * its last word ("university lectures" → "lectures", as LetterV2 draws it;
 * V3's "class periods" fits whole). Fixed-width type makes the count exact.
 */
export function ticketUnit(head: (unit: string) => string, label: string, total: string): string {
  if (head(label).length + total.length <= TICKET_HEAD_GLYPHS) return label;
  return label.trim().split(/\s+/).pop() ?? label;
}
