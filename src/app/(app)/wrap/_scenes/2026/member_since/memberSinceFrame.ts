import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { formatLetterDate, formatMonthYear, weekdayName } from '@/lib/utils/format';
import { easeInOut, easeOut, segment } from '../../../_engine/timeline';
import { stampDrop, type StampDrop } from '../frame';
import { selectStamp, type StampView } from '../stamp/stampView';

export type MemberSinceStat = { n: number; label: string };

export type MemberSinceView = {
  /** The day they joined, in words; null if the date didn't parse. */
  since: { weekday: string; monthYear: string } | null;
  allTime: { months: number; mentees: number; sessions: number };
  /**
   * The all-time figures this letter shows: all three on a v1 letter; on v2,
   * the ones `rules` allows (months with either, and never a zero month).
   */
  stats: MemberSinceStat[];
  /**
   * v2, both all-time figures hidden: the first session's date alone, in the
   * figures' place (and no "months" that could read 0). Null otherwise.
   */
  firstSession: { weekday: string; date: string } | null;
  /** Stamp 1, or null when the content file has none in slot 1. */
  stamp: StampView | null;
};

/** A calendar date's weekday (ISO, read in UTC so it never moves a day), or null. */
function weekdayOf(iso: string): string | null {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  // getUTCDay is 0 for Sunday; ISO counts it 7.
  return Number.isNaN(d.getTime()) ? null : weekdayName(d.getUTCDay() || 7);
}

function statsOf(l: WrapLetter): MemberSinceStat[] {
  const a = l.figures.allTime;
  const months = { n: a.months, label: C.allTimeMonths };
  const mentees = { n: a.mentees, label: C.allTimeMentees };
  const sessions = { n: a.sessions, label: C.allTimeSessions };
  const r = l.rules;
  if (!r) return [months, mentees, sessions];
  const any = r.showAllTimeMentees || r.showAllTimeSessions;
  return [
    ...(any && a.months > 0 ? [months] : []),
    ...(r.showAllTimeMentees ? [mentees] : []),
    ...(r.showAllTimeSessions ? [sessions] : []),
  ];
}

export function selectMemberSince(l: WrapLetter): MemberSinceView {
  const d = new Date(`${l.mentor.memberSince.slice(0, 10)}T12:00:00Z`);
  const stats = statsOf(l);
  const first = l.figures.firstSessionDate;
  const firstDay = first ? weekdayOf(first) : null;
  return {
    stats,
    firstSession:
      l.rules && stats.length === 0 && first && firstDay
        ? { weekday: firstDay, date: formatLetterDate(first) }
        : null,
    since: Number.isNaN(d.getTime())
      ? null
      : {
          // getUTCDay is 0 for Sunday; ISO counts it 7.
          weekday: weekdayName(d.getUTCDay() || 7),
          monthYear: formatMonthYear(l.mentor.memberSince, 'long'),
        },
    allTime: { ...l.figures.allTime },
    stamp: selectStamp(l, 1),
  };
}

/**
 * Member since at a moment (LetterV2.dc.html scene 2, its maths as drawn).
 * 15 s: the date and the all-time figures count in on the pale ground; at
 * 0.47 a deep-blue circle opens over them, and stamp 1 drops in with its
 * captions. The frame's ground turns deep blue at 0.55 (registry).
 */
export type MemberSinceFrame = {
  /** The figures block. */
  introOpacity: number;
  introY: number;
  kicker: number;
  headline: number;
  headlineY: number;
  sub: number;
  /** The three figures: count-up progress (countUp eases it) and fade. */
  stats: { p: number; opacity: number }[];
  stillCounting: number;
  /** The deep-blue circle opening, 0..1 of its full size. */
  wipe: number;
  /** The stamp half. */
  stampOn: number;
  line: number;
  lineY: number;
  /** "Stamp 1 of 3" typed in, 0..1. */
  label: number;
  stamp: StampDrop;
  caption1: number;
  caption2: number;
};

/** When the ground turns deep blue (LetterV2: bg #0047b5 at t ≥ .55). */
export const MEMBER_SINCE_TURN = 0.55;

export function memberSinceFrame(t: number): MemberSinceFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const stat = (a: number) => ({ p: sg(a, a + 0.08), opacity: sg(a, a + 0.02) });
  return {
    introOpacity: 1 - sg(0.5, 0.56),
    introY: -easeOut(sg(0.47, 0.55)) * 36,
    kicker: sg(0, 0.03),
    headline: sg(0.02, 0.07),
    headlineY: (1 - sg(0.02, 0.07)) * 14,
    sub: sg(0.08, 0.12),
    stats: [stat(0.13), stat(0.2), stat(0.27)],
    stillCounting: sg(0.37, 0.41),
    wipe: easeInOut(sg(0.47, 0.55)),
    stampOn: sg(0.53, 0.56),
    line: sg(0.54, 0.58),
    lineY: (1 - easeOut(sg(0.54, 0.58))) * 16,
    label: sg(0.585, 0.615),
    stamp: stampDrop(sg(0.625, 0.7)),
    caption1: sg(0.73, 0.77),
    caption2: sg(0.77, 0.81),
  };
}
