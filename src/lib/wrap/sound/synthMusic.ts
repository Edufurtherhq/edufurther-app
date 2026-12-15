import type { MusicIntensity, MusicStyle } from './cueNames';
import { mtof, R } from './synthMath';

/**
 * The prototype's live-generated music, ported from LetterV2.dc.html: 'afro'
 * (the default) is a highlife-style guitar, shaker, rim and talking drum at
 * 104 bpm, 'groove' a soft amapiano-flavoured groove at 108, 'ambient' a pad
 * and kalimba at 72. Only plays when the sound pack has no music file.
 */

const CURVE = (() => {
  const n = 256;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) c[i] = Math.tanh(2.4 * ((i / (n - 1)) * 2 - 1));
  return c;
})();

type Chord = readonly [number, number, number, number];
type Hit = readonly [number, number, number];
type Step = readonly [number, number];

/** Wraps the index: every table here cycles with the bar count. */
const at = <T>(a: readonly T[], i: number): T => a[i % a.length] as T;

const PADS: readonly Chord[] = [
  [53, 57, 60, 64],
  [57, 60, 64, 67],
  [50, 57, 60, 65],
  [46, 53, 57, 62],
];
const KPAT: readonly (readonly Hit[])[] = [
  [
    [0, 0, 0.075],
    [3, 2, 0.055],
    [5, 1, 0.05],
  ],
  [
    [1, 3, 0.05],
    [4, 2, 0.06],
    [6, 0, 0.045],
  ],
  [
    [0, 2, 0.065],
    [2, 3, 0.05],
    [5, 0, 0.055],
    [7, 1, 0.04],
  ],
  [
    [3, 1, 0.05],
    [6, 3, 0.05],
  ],
];
const GCH: readonly Chord[] = [
  [56, 60, 63, 67],
  [53, 56, 60, 67],
  [49, 53, 56, 60],
  [51, 55, 58, 60],
];
const GROOT = [44, 41, 37, 39];
const LOG: readonly Hit[] = [
  [0, 0, 0.3],
  [3, 0, 0.2],
  [6, 7, 0.22],
  [8, 0, 0.26],
  [11, 12, 0.16],
  [14, 7, 0.2],
];
const MAR: readonly (readonly Step[])[] = [
  [
    [2, 0],
    [5, 2],
    [7, 1],
    [10, 3],
    [13, 2],
  ],
  [
    [0, 1],
    [3, 3],
    [6, 2],
    [9, 0],
    [11, 2],
    [14, 3],
  ],
];

// afro: C | F | G | C, one bar each; the guitar plucks on these 16ths.
const AFCH: readonly (readonly [number, number, number])[] = [
  [60, 64, 67],
  [65, 69, 72],
  [67, 71, 74],
  [60, 64, 67],
];
const AFG = new Set([0, 2, 3, 5, 6, 8, 10, 11, 13, 14]);
const BPM: Record<MusicStyle, number> = { afro: 104, groove: 108, ambient: 72 };

class Voices {
  private nbuf: AudioBuffer | null = null;
  constructor(
    private readonly ctx: AudioContext,
    private readonly out: AudioNode,
  ) {}

  private noiseBuf(): AudioBuffer {
    if (this.nbuf) return this.nbuf;
    const len = this.ctx.sampleRate;
    const b = this.ctx.createBuffer(1, len, len);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return (this.nbuf = b);
  }

  noise(t: number, type: BiquadFilterType, freq: number, q: number, vel: number, dec: number) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf();
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    s.connect(f);
    f.connect(g);
    g.connect(this.out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dec + 0.02);
  }

  pad(t: number, notes: readonly number[], dur: number, lvl: number) {
    for (const m of notes) {
      for (const dt of [-6, 6]) {
        const o = this.ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = mtof(m);
        o.detune.value = dt;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 820;
        const g = this.ctx.createGain();
        const at = Math.min(1.8, dur * 0.4);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(lvl, t + at);
        g.gain.setValueAtTime(lvl, t + Math.max(at, dur - 0.6));
        g.gain.linearRampToValueAtTime(0, t + dur + 0.6);
        o.connect(lp);
        lp.connect(g);
        g.connect(this.out);
        o.start(t);
        o.stop(t + dur + 0.7);
      }
    }
  }

  bass(t: number, m: number, dur: number) {
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = mtof(m);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  kal(t: number, m: number, vel: number, len = 1.7) {
    const f = mtof(m);
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    o2.type = 'sine';
    o2.frequency.value = f * 4.17;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g2.gain.setValueAtTime(vel * 0.4, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(this.out);
    o.start(t);
    o2.start(t);
    o.stop(t + len + 0.1);
    o2.stop(t + 0.2);
  }

  kick(t: number, vel: number) {
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + 0.35);
  }

  logDrum(t: number, m: number, vel: number) {
    const f = mtof(m);
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f * 1.9, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    const ws = this.ctx.createWaveShaper();
    ws.curve = CURVE;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 680;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(ws);
    ws.connect(lp);
    lp.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + 0.42);
  }

  /** A guitar pluck: a triangle whose lowpass closes as it rings. */
  pluck(t: number, m: number, vel: number) {
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = mtof(m);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(800, t + 0.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + 0.4);
  }

  /** The talking drum: a sine bending up from G3 to D4. */
  talkingDrum(t: number, vel: number) {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(mtof(55), t);
    o.frequency.exponentialRampToValueAtTime(mtof(62), t + 0.08);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + 0.3);
  }

  /** A held bass note (the afro's; the ambient's swells in, see bass). */
  bassNote(t: number, m: number, dur: number, vel: number) {
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = mtof(m);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.01);
    g.gain.setValueAtTime(vel, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

function barAmbient(v: Voices, t: number, bi: number, spb: number) {
  const ch = at(PADS, Math.floor(bi / 2));
  if (bi % 2 === 0) {
    v.pad(t, ch, spb * 8, 0.045);
    v.bass(t, ch[0] - 12, spb * 8);
  }
  for (const [e8, deg, vel] of at(KPAT, bi))
    v.kal(t + (e8 * spb) / 2 + R(-0.004, 0.004), at(ch, deg) + 12, vel * R(0.85, 1.05));
}

function barGroove(v: Voices, t: number, bi: number, spb: number, full: boolean) {
  const s16 = spb / 4;
  const ch = at(GCH, bi);
  const root = at(GROOT, bi);
  const sw = (i: number) => (i % 2 ? s16 * 0.1 : 0);
  v.pad(t, ch, spb * 4, full ? 0.026 : 0.034);
  for (const [st, deg] of at(MAR, bi))
    v.kal(
      t + st * s16 + sw(st) + R(-0.003, 0.003),
      at(ch, deg) + 12,
      (full ? 0.05 : 0.042) * R(0.85, 1.05),
      0.9,
    );
  if (!full) return;
  v.kick(t, 0.4);
  v.kick(t + 8 * s16, 0.34);
  for (const [st, iv, vel] of LOG)
    v.logDrum(t + st * s16 + sw(st), root + 12 + iv, vel * R(0.9, 1.05));
  for (let i = 0; i < 16; i++)
    v.noise(
      t + i * s16 + sw(i),
      'highpass',
      7200,
      0.7,
      (i % 4 === 2 ? 0.045 : 0.02) * R(0.8, 1.1),
      0.045,
    );
  for (const st of [4, 12]) v.noise(t + st * s16, 'bandpass', 1900, 1.1, 0.06, 0.09);
}

/** Sparse (intensity 0) keeps only the guitar and the shaker. */
function barAfro(v: Voices, t: number, bi: number, spb: number, full: boolean) {
  const s16 = spb / 4;
  const ch = at(AFCH, bi);
  const r = ch[0] - 24;
  let k = 0;
  for (let i = 0; i < 16; i++) {
    const u = t + i * s16;
    if (AFG.has(i))
      v.pluck(u + R(-0.003, 0.003), at(ch, k++) + 12, (full ? 0.07 : 0.05) * R(0.85, 1.05));
    v.noise(u, 'highpass', 5500, 0.7, (i % 2 ? 0.03 : 0.018) * R(0.8, 1.1), 0.06);
    if (!full) continue;
    if (i === 0 || i === 6 || i === 8) v.kick(u, 0.38);
    if (i === 3 || i === 6 || i === 10 || i === 12) v.noise(u, 'bandpass', 2600, 3, 0.07, 0.05);
    if (bi % 2 && i >= 14) v.talkingDrum(u, 0.18);
    if (i === 0) v.bassNote(u, r, s16 * 5, 0.22);
    if (i === 6) v.bassNote(u, r, s16 * 3, 0.18);
    if (i === 10) v.bassNote(u, r + 7, s16 * 4, 0.18);
  }
}

/**
 * Schedules bars ~0.9s ahead on a 150ms timer (a lookahead scheduler: timers
 * jitter, the audio clock does not). Returns a stop that halts scheduling;
 * notes already scheduled ring out under the bus fade.
 */
export function startSynthMusic(
  ctx: AudioContext,
  out: AudioNode,
  style: MusicStyle,
  intensity: () => MusicIntensity,
): () => void {
  const v = new Voices(ctx, out);
  const spb = 60 / BPM[style];
  const bar = spb * 4;
  let next = ctx.currentTime + 0.2;
  let bi = 0;
  const tick = () => {
    while (next < ctx.currentTime + 0.9) {
      const full = intensity() >= 1;
      if (style === 'afro') barAfro(v, next, bi, spb, full);
      else if (style === 'groove') barGroove(v, next, bi, spb, full);
      else barAmbient(v, next, bi, spb);
      next += bar;
      bi++;
    }
  };
  tick();
  const iv = setInterval(tick, 150);
  return () => clearInterval(iv);
}
