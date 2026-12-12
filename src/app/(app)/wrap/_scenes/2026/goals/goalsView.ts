import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';
import type { LetterGoals } from '../../../_engine/types';

export type GoalKey = keyof LetterGoals;

/** One goal row: the design's G27 row, from content.goals and this year's figure. */
export type GoalRow = {
  key: GoalKey;
  icon: IconName;
  /** The tint behind the icon (LetterV2 G27). */
  tint: 'mint' | 'blueTint' | 'goldPale';
  /** This year's figure to compare with; null when there was none (a new goal). */
  last: number | null;
  step: number;
  min: number;
  max: number;
};

export type GoalsView = {
  edition: string;
  /** This letter's year; the goals are for the next. */
  year: number;
  rows: GoalRow[];
  /** Where the steppers start: the saved goals, else the content's start. */
  start: LetterGoals;
  /** Saved goals (the stamp shows these), or null. */
  saved: LetterGoals | null;
  sealed: boolean;
};

const ROWS: { key: GoalKey; icon: IconName; tint: GoalRow['tint'] }[] = [
  { key: 'mentees', icon: 'groups', tint: 'mint' },
  { key: 'hours', icon: 'schedule', tint: 'blueTint' },
  { key: 'sessions', icon: 'event_available', tint: 'goldPale' },
];

/** This year's figure per goal: mentees, hours (minutes / 60, one decimal), sessions. */
function lastYear(l: WrapLetter, key: GoalKey): number | null {
  const f = l.figures;
  const v =
    key === 'mentees' ? f.mentees : key === 'hours' ? Math.round(f.minutes / 6) / 10 : f.sessions;
  return v > 0 ? v : null;
}

const clampTo = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

export function goalsView(l: WrapLetter): GoalsView {
  const g = l.content.goals;
  const saved = l.state.goals;
  const from = saved ?? g.start;
  return {
    edition: l.edition.key,
    year: l.edition.year,
    rows: ROWS.map((r) => ({
      ...r,
      last: lastYear(l, r.key),
      step: Math.max(1, g.step[r.key]),
      min: g.limits[r.key][0],
      max: g.limits[r.key][1],
    })),
    start: {
      mentees: clampTo(from.mentees, g.limits.mentees),
      hours: clampTo(from.hours, g.limits.hours),
      sessions: clampTo(from.sessions, g.limits.sessions),
    },
    saved: saved ? { ...saved } : null,
    sealed: l.state.sealedAt !== null,
  };
}

/** One step of a stepper, held inside its limits. */
export const stepGoal = (row: GoalRow, value: number, dir: -1 | 1) =>
  Math.min(row.max, Math.max(row.min, value + dir * row.step));

/** The change on this year, in whole percent, or null for a new goal. */
export const goalDelta = (row: GoalRow, value: number) =>
  row.last === null ? null : Math.round(((value - row.last) / row.last) * 100);
