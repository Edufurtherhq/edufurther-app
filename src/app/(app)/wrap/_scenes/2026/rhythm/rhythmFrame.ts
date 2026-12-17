import type { WrapLetter } from '@/lib/api/data/wraps';
import { segment } from '../../../_engine/timeline';
import { stampDrop, type StampDrop } from '../frame';
import { selectStamp, type StampView } from '../stamp/stampView';

/**
 * Your mentoring rhythm (scene 13, LetterV2/V3): "Which day did you mentor
 * the most?" Seven day buttons; once one is picked, the real day is written
 * out, and stamp 3 drops. It waits (3.6 s of question) until a day is picked,
 * then plays 12 s.
 */
export type RhythmView = {
  /** ISO weekday 1 = Monday … 7 = Sunday. */
  favouriteDay: number;
  favouriteDayPct: number;
  /** Sessions per weekday, Monday first (7): the stamp's bars. */
  weekdays: number[];
  stamp: StampView | null;
  /** v2 `rules.day_guess`; a v1 letter always asks. False: the day, stated. */
  dayGuess: boolean;
};

export function selectRhythm(l: WrapLetter): RhythmView {
  const f = l.figures;
  return {
    favouriteDay: f.favouriteDay,
    favouriteDayPct: f.favouriteDayPct,
    weekdays: [...f.weekdays],
    stamp: selectStamp(l, 3),
    dayGuess: l.rules ? l.rules.dayGuess : true,
  };
}

/** The question's length before an answer (LetterV2 DUR 13). */
/**
 * Whether a picked day is right: the favourite day, or one with as many
 * sessions (owner, 15 Dec: a tie counts; the server breaks it by the latest session).
 */
export function isRightDay(view: Pick<RhythmView, 'favouriteDay' | 'weekdays'>, iso: number) {
  if (iso === view.favouriteDay) return true;
  const n = view.weekdays[iso - 1] ?? 0;
  return n > 0 && n === view.weekdays[view.favouriteDay - 1];
}

/** The ISO weekdays tied for the most sessions (none in an empty week), Monday first. */
export function topDays(weekdays: readonly number[]): number[] {
  const most = Math.max(0, ...weekdays);
  if (most === 0) return [];
  return weekdays.flatMap((n, i) => (n === most ? [i + 1] : []));
}

/** The year's sessions, by the week's counts. */
export const sessionsIn = (weekdays: readonly number[]) => weekdays.reduce((a, n) => a + n, 0);

export const ASK_MS = 3600;
/** The answer's length once a day is picked (anim(12000)). */
export const ANSWER_MS = 12000;

// Plain fractions, as the design says "A third of your sessions (33%)".
const FRACTIONS: readonly [number, string][] = [
  [20, 'A fifth'],
  [25, 'A quarter'],
  [33.3, 'A third'],
  [40, 'Two in five'],
  [50, 'Half'],
  [60, 'Three in five'],
  [66.7, 'Two thirds'],
  [75, 'Three quarters'],
  [100, 'All'],
];

/** The plain fraction a percentage is (within a point), or null: then it's said as a percentage. */
export function fractionOf(pct: number): string | null {
  for (const [at, words] of FRACTIONS) if (Math.abs(pct - at) <= 1) return words;
  return null;
}

/** The stamp's seven bars (bottom at 164 on its 180×220 face), tallest 96. */
export function weekdayBars(weekdays: readonly number[]): number[] {
  const max = Math.max(1, ...weekdays);
  return weekdays.map((n) => Math.max(8, Math.round((96 * n) / max)));
}

export type RhythmFrame = {
  /** Asking. */
  question: number;
  askCaret: boolean;
  buttons: number;
  /** Answered. */
  react: number;
  dayOpacity: number;
  dayY: number;
  /** The underline's 0..1 of 260px (scaleX). */
  underline: number;
  share: number;
  firstOpacity: number;
  firstY: number;
  makes: number;
  makesCaret: boolean;
  label: number;
  drop: StampDrop;
  name: number;
  nameY: number;
  cap: number;
};

/** `answered`: a day has been picked; `t` is then the 12 s answer's. */
export function rhythmFrame(t: number, answered: boolean): RhythmFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const D = (a: number, b: number) => (answered ? sg(a, b) : 0);
  return {
    question: answered ? 1 : sg(0.04, 0.6),
    askCaret: !answered && t < 0.62,
    buttons: sg(0.6, 0.75),
    react: D(0, 0.08),
    dayOpacity: D(0.07, 0.12),
    dayY: (1 - D(0.07, 0.12)) * 12,
    underline: D(0.12, 0.18),
    share: D(0.17, 0.22),
    firstOpacity: 1 - D(0.4, 0.45),
    firstY: -D(0.4, 0.45) * 24,
    makes: D(0.46, 0.53),
    makesCaret: answered && t > 0.45 && t < 0.55,
    label: D(0.54, 0.57),
    drop: stampDrop(D(0.58, 0.66)),
    name: D(0.69, 0.73),
    nameY: (1 - D(0.69, 0.73)) * 10,
    cap: D(0.74, 0.79),
  };
}
