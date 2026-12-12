import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { clamp01, easeInOut, easeOut } from '../../../_engine/timeline';
import { beats, pop } from '../motion';

/** The sessions scene's length (PlatformWrap.dc.html s4: 10.2 s, two phases). */
export const SESSIONS_SECONDS = 10.2;

/**
 * The year grid draws one cell per booked session, up to the design's 430
 * (43 columns × 10 rows). Past that the cells share out the 430 in the
 * years' proportions, each side keeping at least one if it has any: the grid
 * is a picture of the share (hidden from screen readers), and the count and
 * the percentage beside it are the numbers.
 */
export const GRID_MAX = 430;

/**
 * Reduced motion draws the scene still, in its two phases: phase A at rest
 * (the count, the grid and the share, at 5.1 s) for the first half of the
 * page's reading time, then phase B at rest (the clock, its last frame). A
 * cut, no movement. The scene's reading time (registry minDwellSeconds) gives
 * each half at least 6 s.
 */
export const REDUCED_DWELL_SECONDS = 12;
const PHASE_A_REST = 5.1 / 10.2;
export const reducedTime = (dwell: number) => (dwell < 0.5 ? PHASE_A_REST : 1);

/** A clock face is an hour: a longer average fills the face, its count stays exact. */
const HOUR = 60;

export type SessionsView = {
  year: number;
  /** Booked this year: the scene shows booked sessions only (owner). */
  booked: number;
  /** Booked in every earlier year. */
  earlier: number;
  /** The earlier years for the legend ("2024–25"), or null with none. */
  earlierLabel: string | null;
  sharePct: number;
  avgMinutes: number;
  /** The grid's cells: earlier years first, then this year. */
  cells: { earlier: number; year: number };
};

/** "2024–25", "2025", or null: the earlier years that booked any. */
function earlierLabel(years: readonly number[]): string | null {
  if (years.length === 0) return null;
  const from = Math.min(...years);
  const to = Math.max(...years);
  if (from === to) return String(from);
  return Math.floor(from / 100) === Math.floor(to / 100)
    ? `${from}–${String(to).slice(2)}`
    : `${from}–${to}`;
}

/** How many cells each side gets (see GRID_MAX). */
export function gridCells(earlier: number, booked: number) {
  const e = Math.max(0, earlier);
  const y = Math.max(0, booked);
  const total = e + y;
  if (total <= GRID_MAX) return { earlier: e, year: y };
  let ec = Math.round((e / total) * GRID_MAX);
  if (e > 0) ec = Math.max(1, ec);
  if (y > 0) ec = Math.min(GRID_MAX - 1, ec);
  return { earlier: ec, year: GRID_MAX - ec };
}

export const selectSessions = (w: PlatformWrap): SessionsView => {
  const year = w.edition.year;
  const f = w.figures;
  const before = f.bookedByYear.filter((y) => y.year < year && y.sessionsBooked > 0);
  const earlier = before.reduce((n, y) => n + y.sessionsBooked, 0);
  return {
    year,
    booked: f.sessionsBooked,
    earlier,
    earlierLabel: earlierLabel(before.map((y) => y.year)),
    sharePct: f.shareOfAllTimePct,
    avgMinutes: f.avgSessionMinutes,
    cells: gridCells(earlier, f.sessionsBooked),
  };
};

/**
 * The scene at `t` (0..1 of 10.2 s). Phase A: the booked count climbs as the
 * year grid fills (earlier years outlined, then this year solid), and the
 * share rises in. At 5.4 s it lifts away for phase B: a clock whose wedge
 * and hand sweep round to the average session, its minutes counting with
 * them. Reduced motion is the last frame.
 */
export function sessionsFrame(
  t: number,
  view: Pick<SessionsView, 'booked' | 'avgMinutes' | 'cells'>,
) {
  const { at, up } = beats(t, SESSIONS_SECONDS);
  const old = at(0.3, 0.9);
  const fill = at(0.9, 2.2);
  const toB = at(5.4, 5.9);
  const hand = easeInOut(at(6.1, 7.6));
  const { earlier, year } = view.cells;
  return {
    count: Math.round(view.booked * easeOut(fill)),
    aOpacity: 1 - toB,
    aY: -toB * 30,
    shareOpacity: at(2.8, 3.3) * (1 - at(5.2, 5.6)),
    shareY: up(2.8, 3.3),
    // A cell fades in as the fill passes it, over the next few cells. The
    // design's fill stops at the last cell, leaving the last few faint for
    // good; this one runs on past it, so every cell ends solid.
    cells: [
      ...Array.from({ length: earlier }, (_, i) => clamp01((old * (earlier + 6) - i) / 6)),
      ...Array.from({ length: year }, (_, i) => clamp01((fill * (year + 10) - i) / 10)),
    ],
    bOpacity: at(5.7, 6.1),
    bY: up(5.7, 6.1, 30),
    clockScale: 0.8 + 0.2 * pop(at(5.7, 6.3)),
    /** How far round the wedge and the hand are: 0..1 of a turn. */
    turn: (hand * Math.min(Math.max(0, view.avgMinutes), HOUR)) / HOUR,
    avg: Math.round(view.avgMinutes * hand),
    avgLineOpacity: at(7.4, 7.8),
    captionOpacity: at(7.9, 8.4),
    captionY: up(7.9, 8.4),
  };
}
