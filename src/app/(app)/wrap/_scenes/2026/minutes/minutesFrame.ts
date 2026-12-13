import type { WrapSceneKey } from '@/lib/api/data/wrapsWire';
import type { WrapContent, WrapLetter, WrapTravel } from '@/lib/api/data/wraps';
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
  comparison: WrapContent['comparison'];
  /** v2 `rules.minutes_guess`; a v1 letter always asks. False: the answer only. */
  guess: boolean;
  /**
   * The ticket under the answer: the edition's comparison (v1), the flights
   * the server worked out (v2 `rules.travel`), or none (v2, under two hours).
   */
  ticket: 'comparison' | WrapTravel | null;
};

export function selectMinutes(l: WrapLetter): MinutesView {
  const r = l.rules;
  return {
    minutes: l.figures.minutes,
    quiz: { ...l.content.quizMinutes },
    comparison: { ...l.content.comparison },
    guess: r ? r.minutesGuess : true,
    ticket: r ? r.travel && { ...r.travel } : 'comparison',
  };
}

/** The question's length before a guess (LetterV2 DUR 4). */
/** The scene's key in the letter (its stored answer is read back by it). */
export const MINUTES_KEY = 'minutes' satisfies WrapSceneKey;

export const ASK_MS = 4200;
/** The answer's length once guessed (anim(11000)). */
export const ANSWER_MS = 11000;

/** Up to six units are drawn as numbered cards (LetterV3), more as a grid of small blocks (LetterV2). */
export const CARD_LIMIT = 6;
/** The block grid stops at four rows of twelve; the count beside it stays exact. */
export const BLOCK_LIMIT = 48;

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
