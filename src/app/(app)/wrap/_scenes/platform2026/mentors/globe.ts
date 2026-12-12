import type { MapPin } from '@/lib/api/data/platformWrap';

/**
 * Where a country's pin sits on the mentors' globe (PlatformWrap.dc.html
 * s2m): a circle at (270, 560), radius 196, on the 540×960 canvas.
 *
 * The design places seven countries by hand; those keep its places. Any other
 * country is projected from its centroid (a small static table, only the
 * countries the wrap's data has held) and nudged clear of the pins already
 * down. A country with no centroid, or no free place, gets no pin: the scene
 * counts it in a "+N more" pill instead.
 */

export const GLOBE = { cx: 270, cy: 560, r: 196 } as const;

/** The most pins the globe shows: the design draws 7, and its stagger has room for 8. */
export const MAX_PINS = 8;

/** The design's own places (its WORLD table), by ISO 3166-1 alpha-2. */
const DRAWN: Readonly<Record<string, readonly [number, number]>> = {
  CA: [165, 440],
  GB: [330, 418],
  DE: [410, 486],
  TR: [395, 566],
  US: [140, 540],
  MY: [360, 660],
  NZ: [250, 740],
};

/**
 * Country centroids, [latitude, longitude] in degrees (rounded), for the
 * countries in the data that the design does not place (the 2026 mock and
 * dev mentors). Add a row when a mentor lives somewhere new; until then that
 * country is counted, not pinned.
 */
const CENTROIDS: Readonly<Record<string, readonly [number, number]>> = {
  NG: [9.6, 8.1],
  IE: [53.2, -8.1],
  NL: [52.2, 5.6],
};

/** The globe's face: longitude halved round 10° E, so the whole world is on show. */
const LON0 = 10;
const FACE = 0.8 * GLOBE.r;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** A centroid on the globe's face, in canvas px. */
export function project(lat: number, lon: number): [number, number] {
  return [GLOBE.cx + FACE * Math.sin(rad((lon - LON0) / 2)), GLOBE.cy - FACE * Math.sin(rad(lat))];
}

/**
 * A pill's box, from its name: dot, gaps and padding (8 14 8 10, gap 8, dot
 * 12) plus the name at 17px bold, about 9.4px a letter. A gap of 6 keeps two
 * pills from touching.
 */
const box = (name: string, x: number, y: number) => {
  const w = 44 + name.length * 9.4 + 6;
  const h = 36 + 6;
  return { l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 };
};
type Box = ReturnType<typeof box>;
const overlaps = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
/** The pills stay on the canvas and between the heading and the caption. */
const inBounds = (b: Box) => b.l >= 24 && b.r <= 516 && b.t >= 360 && b.b <= 800;

/** Tries in order: the projected point, then steps away from it. */
const NUDGES: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 44],
  [0, -44],
  [70, 0],
  [-70, 0],
  [0, 88],
  [0, -88],
  [70, 44],
  [-70, 44],
  [70, -44],
  [-70, -44],
];

export type PlacedPin = { code: string; name: string; x: number; y: number };

/**
 * The pins to draw, in the order given (most mentors first), and how many
 * countries are left without one. The design's places go down first, so a
 * projected pin never pushes one of them.
 */
export function placePins(pins: readonly MapPin[]): { placed: PlacedPin[]; unplaced: number } {
  const taken: Box[] = [];
  const at = new Map<string, PlacedPin>();
  const shown = pins.slice(0, MAX_PINS);

  for (const p of shown) {
    const xy = DRAWN[p.code];
    if (!xy) continue;
    at.set(p.code, { code: p.code, name: p.name, x: xy[0], y: xy[1] });
    taken.push(box(p.name, xy[0], xy[1]));
  }
  for (const p of shown) {
    const c = CENTROIDS[p.code];
    if (DRAWN[p.code] || !c) continue;
    const [x0, y0] = project(c[0], c[1]);
    for (const [dx, dy] of NUDGES) {
      const b = box(p.name, x0 + dx, y0 + dy);
      if (!inBounds(b) || taken.some((o) => overlaps(o, b))) continue;
      at.set(p.code, { code: p.code, name: p.name, x: x0 + dx, y: y0 + dy });
      taken.push(b);
      break;
    }
  }

  const placed = shown.flatMap((p) => at.get(p.code) ?? []);
  return { placed, unplaced: pins.length - placed.length };
}
