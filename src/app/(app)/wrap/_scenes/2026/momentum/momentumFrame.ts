import type { WrapLetter } from '@/lib/api/data/wraps';
import { easeBack, easeInOut, easeOut, segment } from '../../../_engine/timeline';
import { stampDrop, type StampDrop } from '../frame';
import { selectStamp, type StampView } from '../stamp/stampView';
import { STRETCH, yearPart, type YearPart } from '../consistency/consistencyFrame';

/**
 * Your momentum (LetterV3 scene 6, in place of consistency in a lighter
 * year): the year building up to its busiest month, as a rising line through
 * the months mentored in, the last one gold, then stamp 2. 16 s, a timeline.
 */
export type MomentumView = {
  year: number;
  /** 1–12. */
  busiestMonth: number;
  /** The months on the line, 1–12, in order, ending with the busiest (at most 4). */
  nodes: number[];
  /** Sessions in each of those months (the chart's text alternative). */
  counts: number[];
  /**
   * Where the run up to the busiest month sits in the year: only a late one
   * is a strong finish (the drawn copy); earlier peaks get the plain lines.
   */
  stretch: YearPart;
  stamp: StampView | null;
};

export const MAX_NODES = 4;

/**
 * The months the line passes through: the months mentored in up to the
 * busiest, ending on it. More than four keeps the first and the last three,
 * so the line still starts where the year did.
 */
export function momentumNodes(months: readonly number[], busiest: number): number[] {
  const active = months.map((n, i) => (n > 0 && i < busiest ? i + 1 : 0)).filter((m) => m > 0);
  if (!active.includes(busiest)) active.push(busiest);
  if (active.length <= MAX_NODES) return active;
  return [active[0] as number, ...active.slice(-(MAX_NODES - 1))];
}

export function selectMomentum(l: WrapLetter): MomentumView {
  const f = l.figures;
  const nodes = momentumNodes(f.months, f.busiestMonth);
  return {
    year: l.edition.year,
    busiestMonth: f.busiestMonth,
    nodes,
    counts: nodes.map((m) => f.months[m - 1] ?? 0),
    // The STRETCH months ending on the busiest, as consistency reads its run.
    stretch: yearPart(Math.max(0, f.busiestMonth - STRETCH)),
    stamp: selectStamp(l, 2),
  };
}

/** The drawn places on the line (x, y, diameter); the last is the busiest. */
export const PLACES = [
  [30, 150, 30],
  [128, 114, 32],
  [222, 78, 34],
  [296, 40, 58],
] as const;
/** Each place's moment along the line (0 first, 1 last). */
const AT = [0, 0.36, 0.7, 1];
/** Which places `n` nodes take: always the last, then from the start. */
const SLOTS: Record<number, number[]> = { 1: [3], 2: [0, 3], 3: [0, 2, 3], 4: [0, 1, 2, 3] };

export type MomentumNode = {
  x: number;
  y: number;
  d: number;
  last: boolean;
  scale: number;
  starOpacity: number;
  glow: number;
  pulse: boolean;
  labelOpacity: number;
};

export type MomentumFrame = {
  topOpacity: number;
  topY: number;
  lead: number;
  month: number;
  monthY: number;
  /** The gold underline's dash offset, 1 → 0. */
  underline: number;
  sub: number;
  chartY: number;
  /** The blue line's dash offset, 1 → 0. */
  path: number;
  arrow: number;
  nodes: MomentumNode[];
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

export function momentumFrame(t: number, view: MomentumView): MomentumFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const slots = SLOTS[view.nodes.length] ?? [];
  return {
    topOpacity: sg(0, 0.04) * (1 - sg(0.48, 0.54)),
    topY: -sg(0.48, 0.56) * 30,
    lead: sg(0.01, 0.05),
    month: sg(0.05, 0.1),
    monthY: (1 - easeOut(sg(0.05, 0.11))) * 24,
    underline: 1 - easeOut(sg(0.1, 0.16)),
    sub: sg(0.13, 0.18),
    chartY: 318 - 302 * easeInOut(sg(0.5, 0.6)),
    path: 1 - easeOut(sg(0.16, 0.4)),
    arrow: sg(0.4, 0.46),
    nodes: slots.map((slot) => {
      const [x, y, d] = PLACES[slot] ?? PLACES[3];
      const at = AT[slot] ?? 1;
      const last = slot === 3;
      const glow = last ? sg(0.42, 0.5) : 0;
      return {
        x,
        y,
        d,
        last,
        scale: easeBack(sg(0.16 + at * 0.24, 0.22 + at * 0.24)),
        starOpacity: last ? sg(0.42, 0.48) : 0,
        glow,
        pulse: glow >= 1,
        labelOpacity: sg(0.2 + at * 0.24, 0.26 + at * 0.24),
      };
    }),
    captionOpacity: sg(0.3, 0.31) * (1 - sg(0.48, 0.53)),
    caption: sg(0.3, 0.44),
    caret: t > 0.29 && t < 0.46,
    lineOpacity: sg(0.62, 0.68),
    lineY: (1 - sg(0.62, 0.68)) * 10,
    label: sg(0.68, 0.72),
    drop: stampDrop(sg(0.735, 0.82)),
    cap1: sg(0.84, 0.88),
    cap2: sg(0.88, 0.92),
  };
}
