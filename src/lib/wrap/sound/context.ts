import { prefersReducedMotion } from '@/lib/utils/reducedMotion';

/**
 * The audio graph, built once on the first user gesture (browsers refuse to
 * start audio before one, and building early would cost every Home visit).
 *
 *   cue  -> sfx ------------------------------------\
 *   file music -> musBus -> duck -> master -> compressor -> speakers
 *   synth music -> synthIn -> tone (lowpass) -> musBus, tone -> reverb -> musBus
 *   celebration cue -> sfx, and -> fx (0.3) -> room -> wet (0.28) -> master
 *
 * The design (fxSend) feeds the cue send into the music's reverb with its wet
 * on master. Here the music reverb sits before the music fade so a fading or
 * ducked bed fades its tail too, and a file bed stays dry; so the cues get
 * their own room, built the same way, wet straight to master as designed.
 */
export const LEVEL = { master: 0.9, sfx: 0.85, music: 0.11 } as const;
/** The room: wet level (both reverbs) and the cue send into it, from the design. */
const ROOM = { wet: 0.28, send: 0.3 } as const;

export interface Engine {
  ctx: AudioContext;
  master: GainNode;
  sfx: GainNode;
  musBus: GainNode;
  duck: GainNode;
  /** Input for the synth music, filtered and reverbed like the prototype. */
  synthIn: GainNode;
  /** Reverb send for the celebration cues (bells, brass): the design's fxSend. */
  fx: GainNode;
  noiseBuf: AudioBuffer;
}

type AudioContextCtor = new () => AudioContext;

let engine: Engine | null = null;

export function getEngine(): Engine | null {
  return engine;
}

/** Tests only: drop the graph so each test starts before any gesture. */
export function resetEngineForTests(): void {
  engine = null;
}

/** No haptics and no music swell for anyone who asked for less motion. */
export const reducedMotion = prefersReducedMotion;

/** Each heavy cue's buzz, one map for the file and the synth alike. */
export const HAPTICS = {
  sealPress: 30,
  stampThump: 25,
  waxPress: [30, 40, 60],
  fanfareHit: [30, 40, 60],
} as const satisfies Record<string, number | readonly number[]>;

/** Haptics ride on the heavy cues; never under reduced motion. */
export function buzz(pattern: number | readonly number[]): void {
  if (reducedMotion()) return;
  try {
    navigator.vibrate?.(typeof pattern === 'number' ? pattern : [...pattern]);
  } catch {
    // Unsupported; sound alone is fine.
  }
}

export function ramp(p: AudioParam, v: number, t: number, d: number): void {
  p.cancelScheduledValues(t);
  p.setValueAtTime(p.value, t);
  p.linearRampToValueAtTime(v, t + d);
}

/** Builds the graph if this browser has WebAudio. `shouldResume` is read when the tab returns. */
export function buildEngine(shouldResume: () => boolean): Engine | null {
  if (engine) return engine;
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  const AC = w.AudioContext ?? w.webkitAudioContext;
  if (!AC) return null;

  // 'ambient' mixes with other audio and honours the iOS silent switch (Safari 16.4+).
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
  } catch {
    // Older browsers: default session.
  }

  const ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 3;
  comp.connect(ctx.destination);

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(comp);

  const sfx = ctx.createGain();
  sfx.gain.value = LEVEL.sfx;
  sfx.connect(master);

  const musBus = ctx.createGain();
  musBus.gain.value = 0;
  const duck = ctx.createGain();
  duck.gain.value = 1;
  musBus.connect(duck);
  duck.connect(master);

  const synthIn = ctx.createGain();
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 3200;
  synthIn.connect(tone);
  tone.connect(musBus);
  tone.connect(room(ctx, musBus));
  const fx = ctx.createGain();
  fx.gain.value = ROOM.send;
  fx.connect(room(ctx, master));

  const n = ctx.sampleRate * 2;
  const noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) nd[i] = Math.random() * 2 - 1;

  // A hidden tab keeps no audio clock running (battery, and no music behind other apps).
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void ctx.suspend().catch(() => {});
    else if (shouldResume()) void ctx.resume().catch(() => {});
  });

  engine = { ctx, master, sfx, musBus, duck, synthIn, fx, noiseBuf };
  return engine;
}

/** A small warm room (convolver + wet gain) into `out`; returns its input. */
function room(ctx: AudioContext, out: AudioNode): AudioNode {
  const verb = ctx.createConvolver();
  verb.buffer = impulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = ROOM.wet;
  verb.connect(wet);
  wet.connect(out);
  return verb;
}

function impulse(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 1.8);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  return ir;
}
