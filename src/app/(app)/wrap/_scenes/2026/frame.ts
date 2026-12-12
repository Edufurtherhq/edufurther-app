import { clamp01, easeOut } from '../../_engine/timeline';

/**
 * Maths more than one 2026 scene draws with (LetterV2/V3.dc.html). Easing,
 * beats and typing are the engine's (_engine/timeline.ts); this holds what is
 * the design's own.
 */

/** A stamp being dropped onto the page at a moment. */
export type StampDrop = {
  opacity: number;
  scale: number;
  /** px, from above. */
  y: number;
  /** deg, on top of the stamp's own tilt. */
  rotate: number;
  /** The drop shadow: long and soft while it's in the air, short once down. */
  shadowY: number;
  shadowBlur: number;
  shadowAlpha: number;
};

/**
 * The stamp drop (the design's STP): it falls for the first 62% of `p`,
 * shrinking and turning to rest, then lands with a small bounce.
 */
export function stampDrop(p: number): StampDrop {
  const d = clamp01(p / 0.62);
  const st = clamp01((p - 0.62) / 0.38);
  const fall = d * d;
  const land = Math.sin(Math.PI * st) * (1 - st);
  const lift = 1 - fall;
  return {
    opacity: easeOut(clamp01(p / 0.22)),
    scale: d < 1 ? 1.18 - 0.21 * fall : 0.97 + 0.03 * easeOut(st) + 0.012 * land,
    y: -30 * (1 - fall),
    rotate: 7 * (1 - easeOut(d)) - 1.2 * land,
    shadowY: 6 + 18 * lift,
    shadowBlur: 10 + 22 * lift,
    shadowAlpha: 0.35 - 0.17 * lift,
  };
}

/** A number counting up to `n` as `p` goes 0 → 1 (eased, whole numbers). */
export const countUp = (n: number, p: number) => Math.round(n * easeOut(clamp01(p)));

/** One piece of confetti at a moment: where, how big, which gold, how turned. */
export type ConfettiPiece = {
  x: number;
  y: number;
  w: number;
  h: number;
  round: boolean;
  /** A colour token name (the gold ramp), never a literal. */
  color: string;
  opacity: number;
  rotate: number;
  flip: number;
};

type Particle = {
  right: boolean;
  vx: number;
  vy: number;
  vt: number;
  k: number;
  r0: number;
  spin: number;
  flip: number;
  color: string;
  w: number;
  h: number;
  round: boolean;
  x0: number;
  y0: number;
  delay: number;
};

const GOLDS = [
  '--wrap-gold-500',
  '--wrap-gold-300',
  '--wrap-gold-200',
  '--wrap-gold-700',
  '--wrap-gold-50',
  '--wrap-gold-400',
];

/** The design's gold burst: 72 pieces from both bottom corners, seeded so every run is the same. */
export const GOLD_CONFETTI: readonly Particle[] = (() => {
  let a = 29;
  const r = () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
  return Array.from({ length: 72 }, (_, i) => {
    const ang = ((56 + r() * 30) * Math.PI) / 180;
    const v = 700 + r() * 480;
    const kind = i % 3;
    return {
      right: i % 2 === 1,
      vx: Math.cos(ang) * v,
      vy: Math.sin(ang) * v,
      vt: 120 + r() * 120,
      k: 1.5 + r() * 0.5,
      r0: r() * 360,
      spin: (r() - 0.5) * 900,
      flip: 6 + r() * 10,
      color: GOLDS[i % GOLDS.length] ?? '--wrap-gold-500',
      w: kind === 0 ? 7 : kind === 1 ? 5 : 8,
      h: kind === 0 ? 13 : kind === 1 ? 16 : 8,
      round: kind === 2,
      x0: -10 + r() * 20,
      y0: 790,
      delay: r() * 0.35,
    };
  });
})();

/**
 * The burst `tau` seconds after it fired, on a canvas `width` wide. Nothing
 * before it fires or once it has fallen away (3.6 s).
 */
export function confettiAt(
  set: readonly Particle[],
  tau: number,
  width = 390,
): ConfettiPiece[] {
  if (tau <= 0 || tau > 3.6) return [];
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
      color: p.color,
      opacity: u > 0 ? 1 - clamp01((u - 2.5) / 0.9) : 0,
      rotate: (p.right ? -1 : 1) * (p.r0 + p.spin * u),
      flip: Math.cos(p.flip * u),
    };
  });
}
