/**
 * The pairs network (PlatformWrap.dc.html s2), built from the counts instead
 * of the design's precomputed DATA, which it reproduces for 17 / 100 / 113:
 * mentor dots on a ring of 92 round (270, 585), the first at the top, then
 * clockwise; mentee dots on an outer ring, alternating 198 and 226 out; a
 * line from each mentee to its nearest mentor; and the extra pairs as lines
 * from every 7th mentee (from the 4th) to its second-nearest mentor.
 *
 * Scaling: the design's 17 mentors and 100 mentees are as dense as the rings
 * get, so each is drawn one dot per person up to that and no more past it.
 * The lines keep the year's ratio of pairs to mentees at the dots' scale:
 * one per mentee dot, then the extras (113 / 100 gives 13), at most one per
 * mentee dot. Fewer pairs than mentees can't happen in real data (every
 * counted mentee has a pair) but draws fewer lines, and 0 pairs none. The rings are a picture of the matching,
 * hidden from screen readers; the counts above them are the numbers.
 */

export const NET = { cx: 270, cy: 585, mentorR: 92, inner: 198, outer: 226 } as const;
export const MAX_MENTOR_DOTS = 17;
export const MAX_MENTEE_DOTS = 100;
const OUTER_SHIFT = 0.02 / (2 * Math.PI);

export type Dot = { x: number; y: number };
/** A line from a mentor dot, `len` long at `angle` degrees (0 = to the right). */
export type Line = { x: number; y: number; len: number; angle: number };
export type Network = { mentors: Dot[]; mentees: Dot[]; lines: Line[] };

/** On a ring of radius `r`, `turn` of the way round clockwise from the top. */
const onRing = (turn: number, r: number): Dot => ({
  x: NET.cx + r * Math.sin(turn * 2 * Math.PI),
  y: NET.cy - r * Math.cos(turn * 2 * Math.PI),
});

const lineBetween = (a: Dot, b: Dot): Line => ({
  x: a.x,
  y: a.y,
  len: Math.hypot(b.x - a.x, b.y - a.y),
  angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
});

export function network(mentorCount: number, menteeCount: number, pairs: number): Network {
  const m = Math.min(Math.max(0, mentorCount), MAX_MENTOR_DOTS);
  const e = Math.min(Math.max(0, menteeCount), MAX_MENTEE_DOTS);
  const mentors = Array.from({ length: m }, (_, j) => onRing(j / m, NET.mentorR));
  // The outer ones sit a hair further round (0.02 rad), as drawn.
  const mentees = Array.from({ length: e }, (_, i) =>
    i % 2 ? onRing(i / e + OUTER_SHIFT, NET.outer) : onRing(i / e, NET.inner),
  );
  if (m === 0) return { mentors, mentees, lines: [] };

  // Where a mentee sits between mentors, in mentor steps round the ring.
  const pos = (i: number) => (i / e) * m;
  const nearest = (i: number) => Math.round(pos(i)) % m;
  const second = (i: number) => {
    const p = pos(i);
    return (p - Math.floor(p) < 0.5 ? Math.floor(p) + 1 : Math.floor(p)) % m;
  };

  // One line per pair, at the dots' scale: a mentee dot per line while there
  // are at least as many pairs as mentees (always, in real data), fewer spread
  // evenly round the ring if not, none with no pairs.
  const pairsAtScale = menteeCount > 0 ? (e * Math.max(0, pairs)) / menteeCount : 0;
  const base = Math.min(e, Math.round(pairsAtScale));
  const lines = Array.from({ length: base }, (_, k) => {
    const i = Math.floor((k * e) / base);
    return lineBetween(mentors[nearest(i)]!, mentees[i]!);
  });
  // The pairs past one per mentee, as lines to a second mentor.
  const extra = m < 2 || pairs <= menteeCount ? 0 : Math.min(e, Math.round(pairsAtScale - e));
  const step = extra > 0 ? Math.max(1, Math.floor(e / extra)) : 1;
  for (let k = 0; k < extra; k++) {
    const i = (3 + k * step) % e;
    lines.push(lineBetween(mentors[second(i)]!, mentees[i]!));
  }
  return { mentors, mentees, lines };
}
