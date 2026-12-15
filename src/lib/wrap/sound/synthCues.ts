import { buzz, HAPTICS, type Engine } from './context';
import type { CueName, CueOpts } from './cueNames';
import { mtof, R } from './synthMath';

/**
 * The design prototype's synthesized cues, ported from LetterV2.dc.html. Kept
 * only as the fallback for a cue the sound pack has no file for.
 */
type Kit = Pick<Engine, 'ctx' | 'sfx' | 'fx' | 'noiseBuf'>;
type SynthCue = (k: Kit, t: number, o?: CueOpts) => void;

/** The seal's three cracks: delay (s) and level. */
const CRACKS: readonly (readonly [number, number])[] = [
  [0, 0.34],
  [0.022, 0.22],
  [0.055, 0.14],
];

function noise(
  k: Kit,
  t: number,
  dur: number,
  chain: AudioNode[],
  curve: number[] | null,
  peak: number,
) {
  const src = k.ctx.createBufferSource();
  src.buffer = k.noiseBuf;
  const g = k.ctx.createGain();
  g.gain.value = 0;
  let node: AudioNode = src;
  for (const f of chain) {
    node.connect(f);
    node = f;
  }
  node.connect(g);
  g.connect(k.sfx);
  if (curve)
    g.gain.setValueCurveAtTime(
      Float32Array.from(curve, (v) => v * peak),
      t,
      dur,
    );
  src.start(t, Math.random() * 1.5, dur + 0.05);
  src.stop(t + dur + 0.06);
}

function bp(k: Kit, f: number, q: number, f2?: number, t = 0, dur = 0): BiquadFilterNode {
  const b = k.ctx.createBiquadFilter();
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  if (f2) {
    b.frequency.setValueAtTime(f, t);
    b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  }
  return b;
}

function filt(k: Kit, type: BiquadFilterType, f: number): BiquadFilterNode {
  const b = k.ctx.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  return b;
}

function env(n: number, a: number, d: number): number[] {
  const c: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    c.push(x < a ? x / a : Math.pow(1 - (x - a) / (1 - a), d));
  }
  c[n - 1] = 0;
  return c;
}

function grain(k: Kit, t: number, dur: number, f: number, q: number, peak: number) {
  noise(k, t, dur, [bp(k, f, q)], env(16, 0.25, 2), peak);
}

function tone(
  k: Kit,
  t: number,
  f1: number,
  f2: number,
  dur: number,
  peak: number,
  type: OscillatorType = 'sine',
) {
  const o = k.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = k.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g);
  g.connect(k.sfx);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** A pen's uneven pressure: runs of strokes rising and falling. */
function strokes(n: number): number[] {
  const c: number[] = [];
  while (c.length < n) {
    const run = 4 + Math.floor(Math.random() * 6);
    for (let i = 0; i < run && c.length < n; i++)
      c.push(0.15 + 0.85 * Math.sin((Math.PI * i) / run));
  }
  c[0] = 0;
  c[n - 1] = 0;
  return c;
}

/*
 * Celebration helpers (design: oscN, bellN, brassN): sustained voices that
 * also feed the room, so bells and brass ring where the paper sounds stay dry.
 */
function voice(
  k: Kit,
  t: number,
  o: OscillatorNode,
  out: AudioNode,
  dur: number,
  v: number,
  attack = 0.005,
  hold?: number,
): void {
  const g = k.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + attack);
  if (hold !== undefined) g.gain.setValueAtTime(v, t + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  out.connect(g);
  g.connect(k.sfx);
  g.connect(k.fx);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function osc(k: Kit, f: number, type: OscillatorType = 'sine'): OscillatorNode {
  const o = k.ctx.createOscillator();
  o.type = type;
  o.frequency.value = f;
  return o;
}

/** A struck bell: the fundamental and two inharmonic partials (ratio, length, level). */
const BELL: readonly (readonly [number, number, number])[] = [
  [1, 1.6, 1],
  [2.76, 0.6, 0.35],
  [5.4, 0.25, 0.15],
];

function bell(k: Kit, t: number, f: number, v: number) {
  for (const [mult, dur, lvl] of BELL) {
    const o = osc(k, f * mult);
    voice(k, t, o, o, dur, v * lvl);
  }
}

/** A brass note: three detuned saws through a lowpass that opens on the attack. */
function brass(k: Kit, t: number, f: number, dur: number, v: number) {
  for (const dt of [-9, 0, 9]) {
    const o = osc(k, f, 'sawtooth');
    o.detune.value = dt;
    const lp = k.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(450, t);
    lp.frequency.exponentialRampToValueAtTime(2600, t + 0.14);
    o.connect(lp);
    // Brass holds before it fades: 0.05s attack, held to three quarters.
    voice(k, t, o, lp, dur, v, 0.05, Math.max(0.05, dur * 0.75));
  }
}

/** Ta-ta-taaa: G4, G4, C5, then the C major chord an octave down. */
const FANFARE: readonly (readonly [number, number, number])[] = [
  [0, 67, 0.14],
  [0.16, 67, 0.14],
  [0.32, 72, 1.2],
];
const SHIMMER = [72, 74, 76, 79, 81, 84, 86, 88];

const sealPress: SynthCue = (k, t) => {
  tone(k, t, 95, 42, 0.4, 0.36);
  tone(k, t, 220, 110, 0.12, 0.18, 'triangle');
  noise(k, t, 0.05, [bp(k, 1300, 1)], env(10, 0.06, 2), 0.12);
  noise(k, t, 0.18, [filt(k, 'lowpass', 340)], env(10, 0.08, 1.6), 0.16);
  noise(k, t + 0.05, 0.24, [bp(k, 560, 4)], env(12, 0.3, 1.4), 0.05);
  buzz(HAPTICS.sealPress);
};

export const SYNTH_CUES: Record<CueName, SynthCue> = {
  envelopeArrive: (k, t) =>
    noise(
      k,
      t,
      0.6,
      [bp(k, 950, 0.8, 480, t, 0.6), filt(k, 'lowpass', 2600)],
      env(24, 0.15, 1.6),
      0.11,
    ),
  twineSlip: (k, t) => noise(k, t, 0.2, [bp(k, 2300, 3)], env(12, 0.3, 2), 0.035),
  sealCrack: (k, t) => {
    for (const [d, p] of CRACKS)
      noise(k, t + d, 0.014, [filt(k, 'highpass', 1700)], [0, 1, 0.4, 0], p);
    tone(k, t, 170, 68, 0.13, 0.22);
    for (let i = 0; i < 7; i++)
      noise(k, t + R(0.07, 0.38), 0.008, [bp(k, R(3000, 5200), 2)], [0, 1, 0], R(0.025, 0.06));
  },
  flapLift: (k, t) => noise(k, t, 0.36, [bp(k, 1000, 1, 2200, t, 0.36)], env(16, 0.4, 1.5), 0.05),
  paperRustle: (k, t) => {
    for (let i = 0; i < 9; i++)
      grain(k, t + R(0, 0.62), R(0.03, 0.08), R(1800, 4200), 1.5, R(0.03, 0.07));
  },
  pageFlip: (k, t) => {
    noise(k, t, 0.32, [bp(k, 700, 0.9, 2600, t, 0.32)], env(16, 0.35, 1.8), 0.045);
    noise(k, t + 0.27, 0.012, [filt(k, 'highpass', 3000)], [0, 1, 0], 0.025);
  },
  penScratch: (k, t) =>
    noise(k, t, 0.65, [bp(k, 3300, 5), filt(k, 'highpass', 1500)], strokes(48), 0.034),
  keyClack: (k, t, o) => {
    const n = o?.n ?? 1;
    for (let i = 0; i < n; i++) {
      const u = t + i * 0.115;
      noise(k, u, 0.009, [filt(k, 'highpass', 2600)], [0, 1, 0], 0.12);
      tone(k, u, 1250, 900, 0.012, 0.03, 'square');
      tone(k, u + 0.002, 230, 160, 0.04, 0.08, 'triangle');
    }
  },
  stampThump: (k, t) => {
    tone(k, t, 115, 48, 0.2, 0.42);
    tone(k, t, 240, 120, 0.09, 0.26, 'triangle');
    noise(k, t, 0.06, [bp(k, 1500, 1)], env(10, 0.06, 2), 0.22);
    noise(k, t + 0.012, 0.11, [bp(k, 650, 1.5)], env(10, 0.1, 2), 0.12);
    noise(k, t, 0.07, [filt(k, 'lowpass', 480)], env(8, 0.1, 2), 0.2);
    noise(k, t + 0.004, 0.04, [bp(k, 900, 2)], env(8, 0.1, 2), 0.06);
    buzz(HAPTICS.stampThump);
  },
  pencilCircle: (k, t) => {
    const n = 64;
    const c = Array.from({ length: n }, (_, i) => {
      const x = i / (n - 1);
      return (0.45 + 0.55 * Math.abs(Math.sin(Math.PI * 4.5 * x))) * Math.sin(Math.PI * x);
    });
    noise(k, t, 0.85, [bp(k, 2400, 3), filt(k, 'highpass', 1200)], c, 0.028);
  },
  penStrike: (k, t) => noise(k, t, 0.16, [bp(k, 2400, 3, 5200, t, 0.16)], env(12, 0.2, 1.4), 0.06),
  revealTear: (k, t) => {
    const n = 48;
    const c = Array.from({ length: n }, (_, i) => {
      const x = i / (n - 1);
      return (0.25 + 0.75 * Math.random()) * (0.4 + 0.6 * x) * (x > 0.92 ? (1 - x) / 0.08 : 1);
    });
    c[0] = 0;
    noise(k, t, 0.55, [bp(k, 1100, 1.2, 3300, t, 0.55)], c, 0.11);
    noise(k, t + 0.52, 0.05, [filt(k, 'lowpass', 900)], env(8, 0.1, 2), 0.08);
  },
  paperFlutter: (k, t) => {
    for (let i = 0; i < 6; i++)
      grain(k, t + i * R(0.05, 0.075), R(0.025, 0.05), R(1400, 2600), 1.2, R(0.02, 0.035));
  },
  waxPress: (k, t) => {
    tone(k, t, 80, 36, 0.6, 0.6);
    tone(k, t, 160, 70, 0.25, 0.12, 'triangle');
    noise(k, t, 0.26, [filt(k, 'lowpass', 320)], env(12, 0.08, 1.6), 0.26);
    noise(k, t + 0.06, 0.34, [bp(k, 520, 4)], env(16, 0.3, 1.4), 0.07);
    buzz(HAPTICS.waxPress);
  },
  sealPress,
  softTap: (k, t) => {
    noise(k, t, 0.05, [bp(k, 1800, 1.5)], env(8, 0.1, 2), 0.05);
    tone(k, t, 620, 420, 0.06, 0.03);
  },
  typing: (k, t, o) => {
    const n = o?.n ?? 8;
    const gap = (o?.dur ?? 0.5) / n;
    for (let i = 0; i < n; i++) {
      const u = t + i * gap + R(-0.012, 0.012);
      noise(k, u, 0.008, [filt(k, 'highpass', 2400)], [0, 1, 0], R(0.05, 0.08));
      tone(k, u + 0.002, R(200, 250), 150, 0.03, 0.05, 'triangle');
    }
  },
  paperGlide: (k, t) => {
    noise(
      k,
      t,
      0.9,
      [bp(k, 1300, 0.7, 760, t, 0.9), filt(k, 'highpass', 280)],
      env(24, 0.35, 1.4),
      0.075,
    );
    for (let i = 0; i < 3; i++)
      grain(k, t + R(0.15, 0.7), R(0.03, 0.06), R(2200, 3600), 1.4, R(0.02, 0.035));
  },
  confettiPop: (k, t) => {
    tone(k, t, 240, 64, 0.16, 0.32);
    noise(k, t, 0.07, [filt(k, 'highpass', 1600)], [0, 1, 0.35, 0], 0.2);
    for (let i = 0; i < 16; i++)
      grain(k, t + 0.05 + R(0, 0.55), R(0.015, 0.04), R(2500, 5600), 1.6, R(0.012, 0.035));
  },
  drumroll: (k, t) => {
    const D = 1.85;
    for (let u = 0; u < D;) {
      const x = u / D;
      const lvl = 0.22 + 0.78 * x;
      noise(k, t + u, 0.05, [bp(k, R(1700, 2400), 0.8)], [0, 1, 0.4, 0.15, 0], 0.085 * lvl);
      tone(k, t + u, 210, 150, 0.04, 0.045 * lvl, 'triangle');
      u += (0.075 - 0.05 * x) * R(0.9, 1.1);
    }
  },
  cymbal: (k, t) => {
    noise(k, t, 1.3, [filt(k, 'highpass', 4200)], env(32, 0.02, 2.4), 0.06);
    tone(k, t, 110, 45, 0.36, 0.3);
    noise(k, t, 0.12, [filt(k, 'lowpass', 520)], env(10, 0.05, 2), 0.18);
  },
  whoosh: (k, t) => {
    noise(
      k,
      t,
      1.1,
      [bp(k, 260, 0.8, 1900, t, 1.1), filt(k, 'lowpass', 3000)],
      env(24, 0.55, 1.6),
      0.07,
    );
    noise(k, t + 0.15, 0.8, [bp(k, 500, 1.2, 2600, t + 0.15, 0.8)], env(16, 0.5, 1.8), 0.03);
  },
  fanfareHit: (k, t) => {
    for (const [d, n, l] of FANFARE) brass(k, t + d, mtof(n), l, 0.05);
    for (const n of [60, 64, 67]) brass(k, t + 0.32, mtof(n - 12), 1.2, 0.025);
    tone(k, t + 0.32, mtof(48), mtof(48) * 0.92, 0.9, 0.4);
    noise(k, t + 0.32, 1.8, [filt(k, 'highpass', 5000)], env(32, 0.02, 2.4), 0.07);
    buzz(HAPTICS.fanfareHit);
  },
  trophyShimmer: (k, t) => {
    SHIMMER.forEach((n, i) => bell(k, t + i * 0.07, mtof(n), 0.05));
    noise(k, t + 0.3, 1.4, [filt(k, 'highpass', 8000)], env(24, 0.1, 2), 0.02);
  },
  crowdCheer: (k, t) => {
    for (let i = 0; i < 6; i++)
      noise(k, t + R(0, 0.2), 2.8, [bp(k, R(450, 1200), 1.3)], env(24, 0.12, 1.6), 0.05);
    for (let i = 0; i < 150; i++) {
      const u = R(0, 2.6);
      noise(k, t + u, 0.03, [bp(k, R(1200, 2700), 0.8)], [0, 1, 0.3, 0], 0.045 * (1 - u / 4));
    }
    tone(k, t + 0.35, 2200, 2900, 0.5, 0.02);
    tone(k, t + 1.1, 2400, 2000, 0.4, 0.015);
  },
  paperFold: (k, t) => {
    noise(k, t, 0.22, [bp(k, 600, 0.9, 1700, t, 0.22)], env(12, 0.35, 1.8), 0.06);
    noise(k, t + 0.2, 0.22, [bp(k, 800, 0.9, 2100, t + 0.2, 0.22)], env(12, 0.35, 1.8), 0.055);
    noise(k, t + 0.4, 0.01, [filt(k, 'highpass', 2200)], [0, 1, 0], 0.05);
    sealPress(k, t + 0.52);
  },
};
