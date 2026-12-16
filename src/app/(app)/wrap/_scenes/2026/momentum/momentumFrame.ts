import type { WrapLetter } from '@/lib/api/data/wraps';
import { easeBack, easeInOut, easeOut, segment } from '../../../_engine/timeline';
import { stampDrop, type StampDrop } from '../frame';
import { busiestOf, latestBusiest } from '../consistency/busiest';
import { selectStamp, type StampView } from '../stamp/stampView';

/**
 * Your momentum (LetterV3 scene 6, the light tier's monthly page): a line
 * through the year's real months, a node on each month mentored in, the
 * busiest one gold wherever it falls, then stamp 2. 16 s, a timeline.
 *
 * The design draws a late peak (November). Owner, 15 Dec: light mentors often
 * peaked early, so the line follows their own months and the copy claims a
 * late surge only when the busiest month is September to December.
 */
export type MomentumNodeView = {
  /** 1–12. */
  month: number;
  count: number;
  x: number;
  y: number;
  d: number;
  busiest: boolean;
  /** Its month name is drawn (left out where it would run into another). */
  labelled: boolean;
  /** 0..1: where it sits along the line, so it pops in as the line reaches it. */
  at: number;
};

export type MomentumView = {
  /** 1–12. */
  busiestMonth: number;
  /**
   * A steady year (every active month equal, or four or more tied): no peak
   * is named or starred; the heading says the pace (owner, 15 Dec).
   */
  steady: { each: number; months: number; all: boolean } | null;
  /** Sessions in the busiest month. */
  busiestCount: number;
  /** The line: the design's lead-in, then through each month mentored in. */
  path: string;
  nodes: MomentumNodeView[];
  /** The gold arrow onward, moved to the peak: only when the line ends on it. */
  arrow: { dx: number } | null;
  /** The busiest month is September to December: "That late surge". */
  late: boolean;
  /** The second half of the year was busier than the first. */
  finishedStronger: boolean;
  stamp: StampView | null;
};

/** The design's plot (342 × 176): its first and last nodes, baseline, peak and lead-in. */
const X_FIRST = 30;
const X_LAST = 296;
const Y_BASE = 166;
const Y_PEAK = 40;
const LEAD_X = 6;
/** The lead-in rises 16px into the first node (M6,166 L30,150), whatever its height. */
const LEAD_RISE = 16;
/** The design's four places along the line (May, Sep, Oct, Nov), kept for four months. */
const DESIGN_X = [30, 128, 222, 296];
/** Node sizes: the design's 30–34 for a month on the line, 58 for the busiest. */
const D_MIN = 30;
const D_SPAN = 4;
const D_PEAK = 58;
/** The least space between two neighbouring nodes' edges, when months crowd the line. */
const NODE_GAP = 6;
/**
 * Labels (10px mono): the least distance between two centres side by side
 * (a month is about 22px wide, "Nov · busiest" about 96px), and how far apart
 * two rows must be to share a column.
 */
const LABEL_GAP = 32;
const PEAK_LABEL_GAP = 64;
const LABEL_ROW = 16;
/** A label's top: under its node (the design's d/2 + 8). */
export const labelTop = (n: { y: number; d: number }) => n.y + n.d / 2 + 8;

/**
 * Where each of `n` months sits along the line. The design spaces the months
 * mentored in evenly (May to September is one step, like October to
 * November); four keep its own places, one sits at its peak's.
 */
export function placesX(n: number): number[] {
  if (n === 4) return DESIGN_X;
  if (n <= 1) return [X_LAST];
  return Array.from({ length: n }, (_, i) => X_FIRST + (i * (X_LAST - X_FIRST)) / (n - 1));
}

/** The busiest month's label first, then each other month's where it clears those placed. */
function labelled(
  nodes: readonly { x: number; y: number; d: number; busiest: boolean }[],
): boolean[] {
  const gap = (n: { busiest: boolean }) => (n.busiest ? PEAK_LABEL_GAP : LABEL_GAP);
  const clear = (p: (typeof nodes)[number], n: (typeof nodes)[number]) =>
    Math.abs(p.x - n.x) >= Math.max(gap(p), gap(n)) ||
    Math.abs(labelTop(p) - labelTop(n)) >= LABEL_ROW;
  const placed: (typeof nodes)[number][] = [];
  const out = nodes.map(() => false);
  const order = nodes.map((_, i) => i).sort((a, b) => +nodes[b]!.busiest - +nodes[a]!.busiest);
  for (const i of order) {
    const n = nodes[i]!;
    if (placed.every((p) => clear(p, n))) {
      placed.push(n);
      out[i] = true;
    }
  }
  return out;
}

export function selectMomentum(l: WrapLetter): MomentumView {
  const f = l.figures;
  const months = Array.from({ length: 12 }, (_, i) => f.months[i] ?? 0);
  // On a tie the latest tied month is the peak (owner, 15 Dec): the curve
  // builds up to it, and a late surge stays true.
  const busiest = latestBusiest(months, f.busiestMonth);
  const b = busiestOf(months, f.busiestMonth);
  const steady = b.kind === 'steady' ? { each: b.each, months: b.months.length, all: b.all } : null;
  const max = Math.max(1, ...months);
  const active = months
    .map((count, i) => ({ month: i + 1, count }))
    .filter((m) => m.count > 0 || m.month === busiest);
  const xs = placesX(active.length);
  // Crowded months shrink so neighbours never touch (the design's sizes from 5 down).
  const step = active.length > 1 ? (X_LAST - X_FIRST) / (active.length - 1) : Infinity;
  const dMonth = (count: number) => Math.min(D_MIN + (D_SPAN * count) / max, step * 0.6);
  const dPeak = Math.min(D_PEAK, 2 * (step - dMonth(max) / 2 - NODE_GAP));

  const raw = active.map((m, i) => {
    const isPeak = m.month === busiest;
    const isBusiest = isPeak && !steady;
    const x = xs[i]!;
    return {
      month: m.month,
      count: m.count,
      x,
      y: Y_BASE - ((Y_BASE - Y_PEAK) * (isPeak ? max : m.count)) / max,
      d: isBusiest ? dPeak : dMonth(m.count),
      busiest: isBusiest,
      at: (x - LEAD_X) / (X_LAST - LEAD_X),
    };
  });

  // The design's short lead-in, then node to node with flat
  // handles: the curve eases between months, never under the baseline or
  // over the peak.
  const xy = (p: { x: number; y: number }) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  const path = raw.reduce(
    (d, p, i) => {
      if (i === 0) return `${d} L${xy(p)}`;
      const q = raw[i - 1]!;
      const mx = ((q.x + p.x) / 2).toFixed(1);
      return `${d} C${mx},${q.y.toFixed(1)} ${mx},${p.y.toFixed(1)} ${xy(p)}`;
    },
    `M${LEAD_X},${Math.min(Y_BASE, raw[0]!.y + LEAD_RISE).toFixed(1)}`,
  );

  const shown = labelled(raw);
  const half = (from: number) => months.slice(from, from + 6).reduce((a, b) => a + b, 0);
  const peak = raw.find((n) => n.month === busiest)!;

  return {
    busiestMonth: busiest,
    steady,
    busiestCount: months[busiest - 1]!,
    path,
    nodes: raw.map((n, i) => ({ ...n, labelled: shown[i]! })),
    // Onward and up only when the year ended on its busiest month.
    arrow: raw[raw.length - 1]!.busiest ? { dx: peak.x - X_LAST } : null,
    late: busiest >= 9,
    finishedStronger: half(6) > half(0),
    stamp: selectStamp(l, 2),
  };
}

export type MomentumNode = {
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
    // The design's pop-in, 0.16 + at × 0.24, at each node's place on the line.
    nodes: view.nodes.map((n) => {
      const glow = n.busiest ? sg(0.42, 0.5) : 0;
      return {
        scale: easeBack(sg(0.16 + n.at * 0.24, 0.22 + n.at * 0.24)),
        starOpacity: n.busiest ? sg(0.42, 0.48) : 0,
        glow,
        pulse: glow >= 1,
        labelOpacity: sg(0.2 + n.at * 0.24, 0.26 + n.at * 0.24),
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
