import { buildEngine, buzz, getEngine, HAPTICS, LEVEL, ramp } from './context';
import type { CueName, CueOpts, MusicIntensity, MusicStyle } from './cueNames';
import { Music } from './music';
import { PackLoader, type SoundPackManifest } from './pack';
import { AIRMAIL_PACK } from './packs/airmail';
import { SYNTH_CUES } from './synthCues';

/**
 * The letter's sound layer. Nothing here touches the browser until a user
 * gesture calls unlock() or firstTap(): importing it is free, and no
 * AudioContext exists before then.
 */
const MEMORY_KEY = 'efSound';

let on = false;
// Closed letter: the clock sleeps and the speaker reads off until the next gesture.
let asleep = false;
let wantMusic = false;
let resumeArmed = false;
let loader = new PackLoader(AIRMAIL_PACK);
let sleepTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const music = new Music({
  engine: getEngine,
  file: () => {
    const e = getEngine();
    return e && loader.has('music') ? loader.load('music', e.ctx) : null;
  },
});

function memory(): string | null {
  try {
    return sessionStorage.getItem(MEMORY_KEY);
  } catch {
    return null;
  }
}

function remember(value: 'on' | 'off'): void {
  try {
    sessionStorage.setItem(MEMORY_KEY, value);
  } catch {
    // Private mode: the choice lasts this page only.
  }
}

function emit(): void {
  for (const l of listeners) l();
}

/** For useSyncExternalStore: re-render the speaker button when sound turns on or off. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isOn(): boolean {
  return on && !asleep;
}

const audible = () => on && !asleep;

/**
 * The context is down while sound is on (iOS refuses a resume outside a
 * gesture, or a call interrupted it): the next tap or key brings it back.
 */
function armResume(ctx: AudioContext): void {
  if (resumeArmed || typeof window === 'undefined') return;
  resumeArmed = true;
  const wake = () => {
    window.removeEventListener('pointerdown', wake, true);
    window.removeEventListener('keydown', wake, true);
    resumeArmed = false;
    if (audible() && ctx.state !== 'running') void ctx.resume().catch(() => {});
  };
  window.addEventListener('pointerdown', wake, true);
  window.addEventListener('keydown', wake, true);
}

/** Builds (once) and resumes the audio graph. Call from a user gesture. */
export function unlock(): void {
  const created = !getEngine();
  const e = buildEngine(audible);
  if (!e) return;
  clearTimeout(sleepTimer);
  if (asleep) {
    asleep = false;
    emit();
  }
  if (created) loader.prefetch(e.ctx);
  if (e.ctx.state !== 'running') void e.ctx.resume().catch(() => {});
}

/** "Open my envelope": sound comes on unless this browser session turned it off. */
export function firstTap(): void {
  unlock();
  if (memory() === 'off') return;
  setEnabled(true, false);
}

/** The speaker button passes remember = true so the choice lasts the browser session. */
export function setEnabled(value: boolean, rememberChoice: boolean): void {
  unlock();
  const e = getEngine();
  if (!e) return;
  on = value;
  if (rememberChoice) remember(on ? 'on' : 'off');
  ramp(e.master.gain, on ? LEVEL.master : 0, e.ctx.currentTime, on ? 0.15 : 0.25);
  music.apply(on && wantMusic);
  emit();
}

// Flips what the button shows: after release() sound is on but asleep, and
// reads off, so one press must turn it on, not save "off".
export function toggle(): void {
  setEnabled(!isOn(), true);
}

export function setMusic(value: boolean): void {
  // A letter reopened before the last one's sleep fired keeps the clock awake.
  if (value) clearTimeout(sleepTimer);
  wantMusic = value;
  music.apply(on && wantMusic);
}

export function setStyle(style: MusicStyle): void {
  music.setStyle(style, on && wantMusic);
}

export function setIntensity(n: MusicIntensity): void {
  music.setIntensity(n);
}

/** Lowers the music under a moment that needs attention (a quiz answer, the reveal). */
export function duck(value: boolean): void {
  const e = getEngine();
  if (!e) return;
  ramp(e.duck.gain, value ? 0.25 : 1, e.ctx.currentTime, value ? 0.3 : 0.9);
}

/** The pack's file for the cue when it has loaded, the synth otherwise. */
export function play(cue: CueName, opts?: CueOpts): void {
  const e = getEngine();
  if (!audible() || !e) return;
  if (e.ctx.state !== 'running') {
    armResume(e.ctx);
    return;
  }
  const t = e.ctx.currentTime + 0.01;
  const sound = loader.get(cue);
  if (sound) {
    const src = e.ctx.createBufferSource();
    src.buffer = sound.buffer;
    const g = e.ctx.createGain();
    g.gain.value = sound.gain;
    src.connect(g);
    g.connect(e.sfx);
    src.start(t);
    // Finished file voices leave the graph at once, not at garbage collection.
    src.onended = () => {
      src.disconnect();
      g.disconnect();
    };
    const haptic = (HAPTICS as Partial<Record<CueName, number | readonly number[]>>)[cue];
    if (haptic) buzz(haptic);
    return;
  }
  // A file still loading also lands here, so the first cue is never silent.
  try {
    SYNTH_CUES[cue]({ ctx: e.ctx, sfx: e.sfx, fx: e.fx, noiseBuf: e.noiseBuf }, t, opts);
  } catch {
    // A cue is decoration; never let it break the letter.
  }
}

/** Swaps the sound pack. Files load lazily once audio is unlocked. */
export function loadPack(manifest: SoundPackManifest): void {
  if (manifest !== loader.manifest) loader = new PackLoader(manifest);
  const e = getEngine();
  if (e) loader.prefetch(e.ctx);
}

/** The letter closed: fade the music and let the audio clock sleep until the next gesture. */
export function release(): void {
  clearTimeout(sleepTimer);
  wantMusic = false;
  music.apply(false);
  const e = getEngine();
  if (!e) return;
  asleep = true;
  emit();
  sleepTimer = setTimeout(() => void e.ctx.suspend().catch(() => {}), 2600);
}

/** Tests only: which bed is playing. */
export function musicKind(): 'file' | 'synth' | null {
  return music.playing;
}
