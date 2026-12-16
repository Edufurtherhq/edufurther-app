import type { WrapLetter } from '@/lib/api/data/wraps';
import { easeInOut, easeOut, segment } from '../../../_engine/timeline';
import { countUp, stampDrop, type StampDrop } from '../frame';
import { selectStamp, type StampView } from '../stamp/stampView';
import { busiestOf, isBusiest, type Busiest } from './busiest';

/**
 * Monthly consistency (scene 6, LetterV2): the months shown up in, a bar per
 * month, the busiest one turning gold, the busiest stretch glowing, then
 * stamp 2. 16 s, a timeline.
 */
export type ConsistencyView = {
  /** Sessions per month, January first (12). */
  months: number[];
  activeMonths: number;
  /** 1–12: the backend's pick, earliest on a tie. */
  busiestMonth: number;
  /** Every tied top month, or a steady year (no peak). */
  busiest: Busiest;
  /** The busiest four months in a row, first month 0-based (the glow). */
  stretchStart: number;
  /** Where that stretch sits in the year: the line before the stamp. */
  stretch: YearPart;
  stamp: StampView | null;
};

/**
 * One month of the carousel's page 4 calendar (`rules.month_view` 'calendar',
 * MonthCalendar): Monday-first grid, its inked days. The letter always draws
 * bars (owner, 15 Dec); its light tier plays momentum instead.
 */
export type CalendarMonth = {
  /** 1–12. */
  month: number;
  /** Blank cells before the 1st (0 = it falls on a Monday). */
  lead: number;
  days: number;
  /** Days of the month with a session (from `session_dates`), ascending. */
  inked: number[];
};

/**
 * The calendar's months: every month with a session, January first, its days
 * inked from the server's session dates (a date outside `year` is skipped).
 */
export function calendarMonths(
  year: number,
  months: readonly number[],
  sessionDates: readonly string[],
): CalendarMonth[] {
  const inked = new Map<number, Set<number>>();
  for (const iso of sessionDates) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!m || Number(m[1]) !== year) continue;
    const month = Number(m[2]);
    const set = inked.get(month) ?? new Set<number>();
    set.add(Number(m[3]));
    inked.set(month, set);
  }
  return months.flatMap((n, i) => {
    const month = i + 1;
    if (n <= 0) return [];
    // getUTCDay: 0 Sunday … 6 Saturday; Monday first, so Sunday leads by 6.
    const first = new Date(Date.UTC(year, i, 1)).getUTCDay();
    return [
      {
        month,
        lead: (first + 6) % 7,
        days: new Date(Date.UTC(year, i + 1, 0)).getUTCDate(),
        inked: [...(inked.get(month) ?? [])].sort((a, b) => a - b),
      },
    ];
  });
}

/** How long the glowing stretch is (the design: January to April). */
export const STRETCH = 4;

/** The first month of the busiest `STRETCH` months in a row (earliest on a tie). */
export function busiestStretch(months: readonly number[]): number {
  let best = 0;
  let bestSum = -1;
  for (let i = 0; i + STRETCH <= months.length; i++) {
    const sum = months.slice(i, i + STRETCH).reduce((a, b) => a + b, 0);
    if (sum > bestSum) {
      best = i;
      bestSum = sum;
    }
  }
  return best;
}

export type YearPart = 'early' | 'middle' | 'late';

/** Where a `STRETCH`-month run starting at month index `start` (0–11) sits in the year. */
export function yearPart(start: number): YearPart {
  return start <= 1 ? 'early' : start + STRETCH >= 11 ? 'late' : 'middle';
}

export function selectConsistency(l: WrapLetter): ConsistencyView {
  const f = l.figures;
  const stretchStart = busiestStretch(f.months);
  return {
    months: [...f.months],
    activeMonths: f.activeMonths,
    busiestMonth: f.busiestMonth,
    busiest: busiestOf(f.months, f.busiestMonth),
    stretchStart,
    stretch: yearPart(stretchStart),
    stamp: selectStamp(l, 2),
  };
}

export type MonthBar = {
  /** 0..1 of the chart's 150px: the bar's drawn height. */
  height: number;
  /** 0..1: how far it has grown (scaleY). */
  grow: number;
  empty: boolean;
  busiest: boolean;
  /** A steady year: every active month the same, none gold. */
  steady: boolean;
  /** 0..1, the stretch's glow. */
  glow: number;
  pulse: boolean;
};

export type ConsistencyFrame = {
  count: number;
  /** The count's fade-in alone: Wide keeps it, as its chart never rises over it. */
  topIn: number;
  topOpacity: number;
  topY: number;
  /** px from the kicker's top: the chart rises from 300 to 24. */
  chartY: number;
  bars: MonthBar[];
  captionOpacity: number;
  caption: number;
  caret: boolean;
  lineOpacity: number;
  lineY: number;
  label: number;
  drop: StampDrop;
  cap1: number;
  cap2: number;
};

export function consistencyFrame(t: number, view: ConsistencyView): ConsistencyFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const max = Math.max(1, ...view.months);
  return {
    count: countUp(view.activeMonths, sg(0.02, 0.14)),
    topIn: sg(0, 0.04),
    topOpacity: sg(0, 0.04) * (1 - sg(0.48, 0.54)),
    topY: -sg(0.48, 0.56) * 30,
    chartY: 300 - 276 * easeInOut(sg(0.5, 0.6)),
    bars: view.months.map((n, i) => {
      const inStretch = i >= view.stretchStart && i < view.stretchStart + STRETCH;
      const glow = inStretch && n > 0 ? sg(0.5, 0.58) : 0;
      return {
        height: n / max,
        grow: easeOut(sg(0.02 + i * 0.011, 0.08 + i * 0.011)),
        empty: n === 0,
        busiest: isBusiest(view.busiest, i + 1) && t >= 0.33,
        steady: view.busiest.kind === 'steady' && n === view.busiest.each && t >= 0.33,
        glow,
        pulse: glow >= 1,
      };
    }),
    captionOpacity: sg(0.3, 0.31) * (1 - sg(0.48, 0.53)),
    caption: sg(0.3, 0.42),
    caret: t > 0.29 && t < 0.44,
    lineOpacity: sg(0.62, 0.68),
    lineY: (1 - sg(0.62, 0.68)) * 10,
    label: sg(0.68, 0.72),
    drop: stampDrop(sg(0.735, 0.82)),
    cap1: sg(0.84, 0.88),
    cap2: sg(0.88, 0.92),
  };
}
