import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { easeOut } from '../../../_engine/timeline';
import { beats } from '../motion';

/** The journeys scene's length (PlatformWrap.dc.html s5: 7.2 s). */
export const JOURNEYS_SECONDS = 7.2;

/**
 * The headline (the team's line, else the neutral one), where mentees come
 * from (at most 7) and where they hope to study (at most 5), most first.
 */
export type JourneysView = { headline: string; origins: string[]; destinations: string[] };

export const selectJourneys = (w: PlatformWrap): JourneysView => {
  const origins = w.figures.origins.map((c) => c.name);
  return {
    headline: w.content.journeysLine?.trim() || C.journeysNeutral(origins),
    origins,
    destinations: w.figures.destinations.map((c) => c.name),
  };
};

/** The hub the paths meet at: the EduFurther mark (canvas px). */
export const HUB = { x: 270, y: 500 };

/**
 * The names' tops, centred on the hub at the design's pitch (66 px for the
 * origins, 85 for the destinations). Seven origins and five destinations land
 * on the design's own slots (300…696 and 330…670).
 */
export const originTops = (n: number) =>
  Array.from({ length: n }, (_, i) => 498 + (i - (n - 1) / 2) * 66);
export const destinationTops = (n: number) =>
  Array.from({ length: n }, (_, i) => 500 + (i - (n - 1) / 2) * 85);

/** A quadratic curve: start, control, end. */
export type Curve = { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number };

/**
 * The design's paths: each origin's name (its right edge at 200, the curve
 * from 206) into the hub's left side; the hub's right side out to each
 * destination's name (from 334).
 */
export function curves(view: Pick<JourneysView, 'origins' | 'destinations'>) {
  const from = originTops(view.origins.length).map((top): Curve => {
    const y0 = top + 14;
    return { x0: 206, y0, cx: 246, cy: (y0 + HUB.y) / 2, x1: 248, y1: HUB.y };
  });
  const to = destinationTops(view.destinations.length).map((top): Curve => {
    const y1 = top + 14;
    return { x0: 292, y0: HUB.y, cx: 296, cy: (y1 + HUB.y) / 2, x1: 334, y1 };
  });
  return { from, to };
}

/** The point `u` (0..1) along a curve. */
export function along(c: Curve, u: number): [number, number] {
  const a = (1 - u) * (1 - u);
  const b = 2 * (1 - u) * u;
  const d = u * u;
  return [a * c.x0 + b * c.cx + d * c.x1, a * c.y0 + b * c.cy + d * c.y1];
}

export const curvePath = (c: Curve) => `M${c.x0},${c.y0} Q${c.cx},${c.cy} ${c.x1},${c.y1}`;

/** A dot travelling a path: where it is, and its fade in and out on the way. */
export type Dot = { x: number; y: number; opacity: number };

const dot = (c: Curve, sec: number, start: number, k: number): Dot => {
  if (sec < start) return { x: c.x0, y: c.y0, opacity: 0 };
  const u = ((sec - start) * 0.55 + k * 0.13) % 1;
  const [x, y] = along(c, u);
  return { x, y, opacity: Math.sin(Math.PI * u) };
};

/**
 * The scene at `t` (0..1 of 7.2 s): the headline, the origins sliding in, the
 * hub, their paths drawing in; then the destinations' paths out and their
 * names, and the closing line. Dots keep travelling the paths. Reduced
 * motion: the last frame, without the travelling dots.
 */
export function journeysFrame(t: number, view: Pick<JourneysView, 'origins' | 'destinations'>) {
  const { sec, at } = beats(t, JOURNEYS_SECONDS);
  const { from, to } = curves(view);
  return {
    headOpacity: at(0.3, 0.8),
    hubOpacity: at(1.2, 1.5),
    endOpacity: at(3.8, 4.3),
    origins: view.origins.map((_, i) => {
      const p = at(0.7 + i * 0.08, 1.1 + i * 0.08);
      return { opacity: p, x: -(1 - easeOut(p)) * 24 };
    }),
    destinations: view.destinations.map((_, i) => {
      const p = at(2.6 + i * 0.12, 3.0 + i * 0.12);
      return { opacity: p, x: (1 - easeOut(p)) * 24 };
    }),
    /** How much of each path is drawn (0..1). */
    from: from.map((_, k) => easeOut(at(1.3 + k * 0.08, 2.1 + k * 0.08))),
    to: to.map((_, k) => easeOut(at(2.3 + k * 0.12, 3.1 + k * 0.12))),
    fromDots: from.map((c, k) => dot(c, sec, 2.2, k)),
    toDots: to.map((c, k) => dot(c, sec, 3.2, k)),
  };
}
