import { clamp01, easeOut } from '../../_engine/timeline';

/**
 * Frame maths the 2026 scenes share (LetterV2.dc.html STP, the count-ups and
 * the confetti), pure functions of a beat's progress so each is tested once.
 */

/** A count rising to `n` over a beat (LetterV2 Math.round(n * ez(p))). */
export const countUp = (n: number, p: number) => Math.round(n * easeOut(clamp01(p)));

/**
 * A postage stamp dropped onto the page (LetterV2 STP): it falls for the first
 * 62% of the beat, shrinking from 1.18 and turning from 7°, then lands with a
 * small bounce. `lift` (1 in the air, 0 landed) drives its shadow, which the
 * scene draws as its own layer so the motion stays transform and opacity.
 */
export type StampDrop = {
  opacity: number;
  scale: number;
  /** px */
  y: number;
  /** deg, on top of the stamp's own tilt */
  rotate: number;
  lift: number;
};

export function stampDrop(p: number): StampDrop {
  const d = clamp01(p / 0.62);
  const st = clamp01((p - 0.62) / 0.38);
  const fall = d * d;
  const land = Math.sin(Math.PI * st) * (1 - st);
  return {
    opacity: easeOut(clamp01(p / 0.22)),
    scale: d < 1 ? 1.18 - 0.21 * fall : 0.97 + 0.03 * easeOut(st) + 0.012 * land,
    y: -30 * (1 - fall),
    rotate: 7 * (1 - easeOut(d)) - 1.2 * land,
    lift: 1 - fall,
  };
}

/** The stamp at rest: what reduced motion draws. */
export const STAMP_AT_REST: StampDrop = stampDrop(1);

/* ── confetti (LetterV2 CONF / GCONF / confAt) ── */

export type ConfettiPiece = {
  vx: number;
  vy: number;
  vt: number;
  k: number;
  r0: number;
  spin: number;
  flip: number;
  /** Index into the scene's colour list (its CSS names the colours). */
  colour: number;
  w: number;
  h: number;
  round: boolean;
  x0: number;
  y0: number;
  delay: number;
  /** Fired from the right edge, mirrored. */
  right: boolean;
};

export type ConfettiSpec = {
  seed: number;
  count: number;
  colours: number;
  /** Launch angle range, degrees from the horizontal. */
  angle: [number, number];
  /** Launch speed range, px/s. */
  speed: [number, number];
  /** Downward drift speed range, px/s. */
  drift: [number, number];
  /** Latest launch delay, s. */
  maxDelay: number;
  /** Alternate pieces fire from the right edge. */
  twoSided?: boolean;
};

/** A seeded burst (the design's Park–Miller generator), the same on every play. */
export function makeConfetti(spec: ConfettiSpec): ConfettiPiece[] {
  let a = spec.seed;
  const r = () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
  return Array.from({ length: spec.count }, (_, i) => {
    const right = !!spec.twoSided && i % 2 === 1;
    const ang = ((spec.angle[0] + r() * (spec.angle[1] - spec.angle[0])) * Math.PI) / 180;
    const v = spec.speed[0] + r() * (spec.speed[1] - spec.speed[0]);
    const kind = i % 3;
    return {
      right,
      vx: Math.cos(ang) * v,
      vy: Math.sin(ang) * v,
      vt: spec.drift[0] + r() * (spec.drift[1] - spec.drift[0]),
      k: 1.5 + r() * 0.5,
      r0: r() * 360,
      spin: (r() - 0.5) * 900,
      flip: 6 + r() * 10,
      colour: i % spec.colours,
      w: kind === 0 ? 7 : kind === 1 ? 5 : 8,
      h: kind === 0 ? 13 : kind === 1 ? 16 : 8,
      round: kind === 2,
      x0: -10 + r() * 20,
      y0: 790,
      delay: r() * spec.maxDelay,
    };
  });
}

export type ConfettiAt = {
  x: number;
  y: number;
  w: number;
  h: number;
  round: boolean;
  colour: number;
  opacity: number;
  rotate: number;
  flipX: number;
};

/**
 * Where each piece is `tau` seconds after the burst: launched with drag `k`,
 * falling at `vt`, fading from `fadeAt` over 0.9 s; nothing outside 0..`until`.
 */
export function confettiAt(
  set: readonly ConfettiPiece[],
  tau: number,
  { fadeAt, until, width = 390 }: { fadeAt: number; until: number; width?: number },
): ConfettiAt[] {
  if (tau <= 0 || tau > until) return [];
  return set.map((p) => {
    const u = Math.max(0, tau - p.delay);
    const e = (1 - Math.exp(-p.k * u)) / p.k;
    const x = p.x0 + p.vx * e;
    return {
      x: p.right ? width - x - p.w : x,
      y: p.y0 - (p.vy + p.vt) * e + p.vt * u,
      w: p.w,
      h: p.h,
      round: p.round,
      colour: p.colour,
      opacity: u > 0 ? 1 - clamp01((u - fadeAt) / 0.9) : 0,
      rotate: (p.right ? -1 : 1) * (p.r0 + p.spin * u),
      flipX: Math.cos(p.flip * u),
    };
  });
}
