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

/** A seeded burst (the design's Park–Miller generator): the same on every play. */
function burst(spec: {
  seed: number;
  count: number;
  colors: readonly string[];
  /** Launch angle range, degrees from the horizontal. */
  angle: [number, number];
  speed: [number, number];
  /** Fall speed range, px/s. */
  fall: [number, number];
  maxDelay: number;
  /** Every other piece fires from the right-hand corner. */
  twoSided: boolean;
}): readonly Particle[] {
  let a = spec.seed;
  const r = () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
  const span = (x: [number, number]) => x[0] + r() * (x[1] - x[0]);
  return Array.from({ length: spec.count }, (_, i) => {
    const ang = (span(spec.angle) * Math.PI) / 180;
    const v = span(spec.speed);
    const kind = i % 3;
    return {
      right: spec.twoSided && i % 2 === 1,
      vx: Math.cos(ang) * v,
      vy: Math.sin(ang) * v,
      vt: span(spec.fall),
      k: 1.5 + r() * 0.5,
      r0: r() * 360,
      spin: (r() - 0.5) * 900,
      flip: 6 + r() * 10,
      color: spec.colors[i % spec.colors.length] ?? '--wrap-gold-500',
      w: kind === 0 ? 7 : kind === 1 ? 5 : 8,
      h: kind === 0 ? 13 : kind === 1 ? 16 : 8,
      round: kind === 2,
      x0: -10 + r() * 20,
      y0: 790,
      delay: r() * spec.maxDelay,
    };
  });
}

/** The design's gold burst (GCONF): 72 pieces from both bottom corners. */
export const GOLD_CONFETTI = burst({
  seed: 29,
  count: 72,
  colors: GOLDS,
  angle: [56, 86],
  speed: [700, 1180],
  fall: [120, 240],
  maxDelay: 0.35,
  twoSided: true,
});

/** The contents break's burst (CONF): 48 pieces in mint, gold and white, from the bottom left. */
export const CONTENTS_CONFETTI = burst({
  seed: 11,
  count: 48,
  colors: [
    '--wrap-mint-bright',
    '--wrap-gold-500',
    '--white',
    '--mint-400',
    '--mint-200',
    '--wrap-gold-500',
  ],
  angle: [48, 84],
  speed: [760, 1280],
  fall: [150, 280],
  maxDelay: 0.12,
  twoSided: false,
});

/**
 * The burst `tau` seconds after it fired, on a canvas `width` wide. Nothing
 * before it fires or once it has fallen away (`until`, 3.6 s); each piece
 * fades from `fadeAt` (2.5 s) over 0.9 s. The contents break's: 2.4 / 3.4.
 */
export function confettiAt(
  set: readonly Particle[],
  tau: number,
  width = 390,
  { fadeAt = 2.5, until = 3.6 }: { fadeAt?: number; until?: number } = {},
): ConfettiPiece[] {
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
      color: p.color,
      opacity: u > 0 ? 1 - clamp01((u - fadeAt) / 0.9) : 0,
      rotate: (p.right ? -1 : 1) * (p.r0 + p.spin * u),
      flip: Math.cos(p.flip * u),
    };
  });
}
