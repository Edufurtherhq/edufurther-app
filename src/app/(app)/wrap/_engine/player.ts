import type { SceneCueState } from '@/lib/wrap/sound';
import {
  WIPE_MS,
  barFill,
  clamp01,
  easeInOut,
  enterScene,
  isIdle,
  readingMs,
  setPaused,
  skipTime,
  startTimeline,
  tick,
  wipeFor,
  type ClockState,
  type SceneMode,
  type WipeDir,
} from './timeline';
import type { Ground, SceneEntry } from './types';

export type Wipe = { dir: WipeDir; ground: Ground; e: number };

export type PlayerConfig = {
  slideSeconds: number;
  autoAdvance: boolean;
  reduced: boolean;
  /** A scene came on screen: its sound, the saved place, the view event. */
  onEnter?: (key: string, index: number) => void;
};

/** What the letter draws from, one immutable snapshot per change. */
export type PlayerView = {
  index: number;
  t: number;
  /** 0..1 of the reading time, in `dwell` mode (every timeline, under reduced motion). */
  dwell: number;
  mode: SceneMode;
  paused: boolean;
  wipe: Wipe | null;
  /** One fill per scene, 0..1, for the progress bars. */
  bars: number[];
};

type Clock = {
  now: () => number;
  frame: (cb: () => void) => number;
  cancel: (id: number) => void;
};

const browserClock: Clock = {
  now: () => performance.now(),
  frame: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id),
};

/**
 * Plays a list of scenes: the clock, moving on, pausing, and the wipe between
 * scenes (LetterV2.dc.html go / doGo / anim). A plain object outside React:
 * one animation-frame loop that runs only while something moves (a timeline,
 * a reading-time bar, a wipe), so a letter left open costs nothing. React
 * reads it through useSyncExternalStore (usePlayer).
 */
export class Player<L> {
  private clock: ClockState;
  private wipeRun: (Wipe & { startedAt: number; to: number }) | null = null;
  private cue: SceneCueState = {};
  private raf = 0;
  private view: PlayerView;
  private listeners = new Set<() => void>();
  private started = false;
  private hiddenAt: number | null = null;

  constructor(
    private scenes: readonly SceneEntry<L>[],
    private config: PlayerConfig,
    private time: Clock = browserClock,
    startIndex = 0,
  ) {
    const first = scenes[startIndex];
    this.clock = {
      index: startIndex,
      startedAt: 0,
      durationMs: first?.durationMs ?? 0,
      t: 0,
      restT: first?.restT ?? 1,
      dwell: 0,
      dwellAt: 0,
      mode: first?.initialMode ?? 'wait',
      paused: false,
      pausedAt: 0,
    };
    this.view = this.snapshot();
  }

  // ── React's side ──
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
  getView = () => this.view;

  /** Mounted: start the first scene's clock and count it as entered. */
  start() {
    if (this.started) return;
    this.started = true;
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', this.onVisibility);
    this.enter(this.clock.index);
  }
  stop() {
    this.time.cancel(this.raf);
    this.raf = 0;
    this.started = false;
    if (typeof document !== 'undefined')
      document.removeEventListener('visibilitychange', this.onVisibility);
  }

  /** Time in a hidden tab doesn't count: back on it, the page is where it was. */
  private onVisibility = () => {
    const at = this.time.now();
    if (document.hidden) {
      this.hiddenAt = at;
      return;
    }
    if (this.hiddenAt === null) return;
    const away = at - this.hiddenAt;
    this.hiddenAt = null;
    this.clock = skipTime(this.clock, away);
    if (this.wipeRun) this.wipeRun = { ...this.wipeRun, startedAt: this.wipeRun.startedAt + away };
    this.publish();
  };
  configure(config: PlayerConfig) {
    this.config = config;
    this.kick();
  }

  // ── controls ──
  /** Turning a page plays it, as stories do: a paused page stays paused only until then. */
  go = (index: number) => {
    if (this.wipeRun || index < 0 || index >= this.scenes.length) return;
    const target = this.scenes[index];
    if (!target) return;
    if (this.clock.paused) this.clock = { ...this.clock, paused: false };
    if (index === this.clock.index || this.config.reduced) {
      this.enter(index);
      return;
    }
    this.wipeRun = {
      dir: target.wipe ?? wipeFor(index),
      ground: target.ground(0),
      e: 0,
      startedAt: this.time.now(),
      to: index,
    };
    this.publish();
  };
  next = () => this.go(this.clock.index + 1);
  prev = () => this.go(this.clock.index - 1);
  goTo = (key: string) => {
    const i = this.scenes.findIndex((s) => s.key === key);
    if (i >= 0) this.go(i);
  };
  /**
   * Change how the scene moves on; `restartMs` restarts its timeline (an
   * answer), which plays even if the page was paused: an answer frozen on its
   * first frame would look broken.
   */
  setMode = (mode: SceneMode, restartMs?: number) => {
    const at = this.time.now();
    this.clock =
      restartMs === undefined
        ? { ...this.clock, mode, dwell: 0, dwellAt: at }
        : startTimeline({ ...this.clock, mode, paused: false }, at, restartMs, this.config.reduced);
    this.publish();
  };
  /** From the start, playing (PlatformWrap's Replay). */
  replay = () => this.go(0);
  togglePause = () => {
    this.clock = setPaused(this.clock, !this.clock.paused, this.time.now());
    // Paused, the loop idles at once (a wipe already under way still finishes).
    if (this.clock.paused && !this.wipeRun && this.raf) {
      this.time.cancel(this.raf);
      this.raf = 0;
    }
    this.publish();
  };
  /** Where the scene stands for its timed sounds (set by the scene, read per frame). */
  setCue = (cue: SceneCueState) => {
    this.cue = cue;
  };
  getCue = () => this.cue;

  // ── internals ──
  private enter(index: number) {
    const s = this.scenes[index];
    if (!s) return;
    this.cue = {};
    this.clock = enterScene(
      this.clock,
      index,
      s.initialMode,
      this.time.now(),
      s.durationMs,
      this.config.reduced,
      s.restT,
    );
    this.publish();
    this.config.onEnter?.(s.key, index);
  }

  /** One frame: the wipe, else the clock. */
  private frame = () => {
    this.raf = 0;
    const at = this.time.now();
    const w = this.wipeRun;
    if (w) {
      const p = clamp01((at - w.startedAt) / WIPE_MS);
      if (p >= 1) {
        this.wipeRun = null;
        this.enter(w.to);
      } else {
        this.wipeRun = { ...w, e: easeInOut(p) };
        this.publish();
      }
      return;
    }
    const r = tick(this.clock, at, this.clockConfig());
    this.clock = r.state;
    this.publish();
    if (r.advance) this.go(this.clock.index + 1);
  };

  private clockConfig() {
    return {
      slideSeconds: this.config.slideSeconds,
      autoAdvance: this.config.autoAdvance,
      minDwellSeconds: this.scenes[this.clock.index]?.minDwellSeconds ?? 0,
    };
  }

  /** Ask for a frame while anything moves. */
  private kick() {
    if (!this.started || this.raf) return;
    const hasNext = this.clock.index < this.scenes.length - 1;
    if (this.wipeRun || !isIdle(this.clock, { autoAdvance: this.config.autoAdvance, hasNext }))
      this.raf = this.time.frame(this.frame);
  }

  private publish() {
    this.view = this.snapshot();
    for (const l of this.listeners) l();
    this.kick();
  }

  private snapshot(): PlayerView {
    const c = this.clock;
    const fill = barFill(c, readingMs(c.mode, this.clockConfig(), c.durationMs));
    return {
      index: c.index,
      t: c.t,
      dwell: c.dwell,
      mode: c.mode,
      paused: c.paused,
      wipe: this.wipeRun
        ? { dir: this.wipeRun.dir, ground: this.wipeRun.ground, e: this.wipeRun.e }
        : null,
      bars: this.scenes.map((_, i) => (i < c.index ? 1 : i === c.index ? fill : 0)),
    };
  }
}
