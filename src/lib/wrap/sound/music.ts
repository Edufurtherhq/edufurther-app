import { LEVEL, ramp, reducedMotion, type Engine } from './context';
import type { MusicIntensity, MusicStyle } from './cueNames';
import type { LoadedSound } from './pack';
import { startSynthMusic } from './synthMusic';

/** A file bed has no sparse arrangement, so intensity 0 is a quieter mix of it. */
const SPARSE_FILE_GAIN = 0.55;
const FADE_IN = 3;
const FADE_OUT = 2.2;

interface Player {
  stop(): void;
  kind: 'file' | 'synth';
  fileGain?: GainNode;
}

export interface MusicDeps {
  engine: () => Engine | null;
  /** Null when the pack has no music file; resolves null when it failed to load. */
  file: () => Promise<LoadedSound | null> | null;
}

/**
 * The music bed: the pack's looping file when it has one, the synth (afro by
 * default, or groove or ambient) otherwise. Never under reduced motion (owner rule from the design).
 */
export class Music {
  private player: Player | null = null;
  // A start in flight, and a generation that only grows: a file load that
  // finishes after a stop or a newer start is dropped.
  private starting = false;
  private generation = 0;
  // The designer's afro groove (owner, 15 Dec); a pack music file still wins.
  private style: MusicStyle = 'afro';
  private intensity: MusicIntensity = 1;

  constructor(private readonly deps: MusicDeps) {}

  apply(want: boolean): void {
    const e = this.deps.engine();
    if (!e) return;
    const t = e.ctx.currentTime;
    if (want && !reducedMotion()) {
      this.start(e);
      ramp(e.musBus.gain, LEVEL.music, t, FADE_IN);
    } else {
      ramp(e.musBus.gain, 0, t, FADE_OUT);
      this.stop();
    }
  }

  setStyle(style: MusicStyle, want: boolean): void {
    if (style === this.style) return;
    this.style = style;
    // Only the synth has styles; a file bed plays on unchanged.
    if (this.player?.kind === 'synth') {
      this.stop();
      this.apply(want);
    }
  }

  setIntensity(n: MusicIntensity): void {
    this.intensity = n;
    const e = this.deps.engine();
    if (e && this.player?.fileGain)
      ramp(this.player.fileGain.gain, this.fileLevel(), e.ctx.currentTime, 1.5);
  }

  get playing(): Player['kind'] | null {
    return this.player?.kind ?? null;
  }

  private fileLevel(): number {
    return this.intensity >= 1 ? 1 : SPARSE_FILE_GAIN;
  }

  private start(e: Engine): void {
    if (this.player || this.starting) return;
    const pending = this.deps.file();
    if (!pending) {
      this.player = this.synth(e);
      return;
    }
    const token = ++this.generation;
    this.starting = true;
    void pending
      .then((sound) => {
        // Turned off (or restarted) while the file loaded.
        if (token !== this.generation) return;
        this.starting = false;
        this.player = sound ? this.fromFile(e, sound) : this.synth(e);
      })
      .catch(() => {
        // Music is decoration: a closed context or a bad buffer stays silent.
        if (token === this.generation) this.starting = false;
      });
  }

  private stop(): void {
    this.generation++;
    this.starting = false;
    const p = this.player;
    this.player = null;
    p?.stop();
  }

  private synth(e: Engine): Player {
    return {
      kind: 'synth',
      stop: startSynthMusic(e.ctx, e.synthIn, this.style, () => this.intensity),
    };
  }

  private fromFile(e: Engine, sound: LoadedSound): Player {
    const src = e.ctx.createBufferSource();
    src.buffer = sound.buffer;
    src.loop = true;
    const level = e.ctx.createGain();
    level.gain.value = sound.gain;
    const fileGain = e.ctx.createGain();
    fileGain.gain.value = this.fileLevel();
    src.connect(level);
    level.connect(fileGain);
    fileGain.connect(e.musBus);
    src.start(e.ctx.currentTime + 0.05);
    return {
      kind: 'file',
      fileGain,
      // The dying loop fades on its own gain, not the shared bus: a restart
      // ramps the bus back up, and the old loop must not ride it (two beds).
      stop: () => {
        ramp(fileGain.gain, 0, e.ctx.currentTime, FADE_OUT);
        setTimeout(
          () => {
            try {
              src.stop();
            } catch {
              // Already stopped.
            }
            fileGain.disconnect();
          },
          (FADE_OUT + 0.4) * 1000,
        );
      },
    };
  }
}
