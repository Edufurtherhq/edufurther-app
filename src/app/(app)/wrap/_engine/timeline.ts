/**
 * The letter's clock, as pure functions so it can be tested without a browser
 * (PRD 32 "Motion and sound"; LetterV2.dc.html componentDidMount / go / anim).
 *
 * Every scene runs a timeline `t` from 0 to 1 over its own duration; what the
 * scene draws is a function of `t`. How the letter moves on is the scene's
 * mode, which a scene changes as the mentor answers it:
 *
 *  - `timeline`: the scene is a sequence; when `t` reaches 1 it moves on.
 *  - `dwell`:    the scene holds still; it moves on after the reading time
 *                (`max(slideSeconds, the scene's minimum)`), shown as progress.
 *  - `wait`:     the scene is asking something (a quiz, the unopened envelope,
 *                the goals); nothing moves on until the mentor acts, and the
 *                bottom bar stays hidden.
 *  - `hold`:     the scene stays, asking nothing (the final letter): its bar is full.
 *
 * Pause stops moving on, not the animation, as in the design.
 */

export type SceneMode = 'timeline' | 'dwell' | 'wait' | 'hold';

export type ClockState = {
  /** Position in the scene list. */
  index: number;
  /** When the current timeline started (ms, performance.now()). */
  startedAt: number;
  /** How long the current timeline runs. 0 = already at its end. */
  durationMs: number;
  /** 0..1 along the current timeline. */
  t: number;
  /** 0..1 of the reading time, in `dwell` mode. */
  dwell: number;
  /** When `dwell` last advanced. */
  dwellAt: number;
  mode: SceneMode;
  paused: boolean;
};

export type ClockConfig = {
  /** The edition's `slide_seconds` (3–12, default 6). */
  slideSeconds: number;
  /** The edition's `auto_advance`. Off: the mentor moves on by hand only. */
  autoAdvance: boolean;
  /** Reading time floor for this scene, seconds (the design's SEC). */
  minDwellSeconds: number;
};

/** Clamp to 0..1. */
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Start a scene's timeline (or restart it, e.g. after a quiz answer). */
export function startTimeline(
  s: ClockState,
  now: number,
  durationMs: number,
  reduced: boolean,
): ClockState {
  // Reduced motion: every sequence is already at its end, text in full; a
  // sequence that would move on at its end waits the reading time instead,
  // or the page would turn before it could be read.
  const d = reduced ? 0 : Math.max(0, durationMs);
  const mode = reduced && s.mode === 'timeline' ? 'dwell' : s.mode;
  return { ...s, mode, startedAt: now, durationMs: d, t: d === 0 ? 1 : 0, dwell: 0, dwellAt: now };
}

/** Enter scene `index` in `mode`. */
export function enterScene(
  s: ClockState,
  index: number,
  mode: SceneMode,
  now: number,
  durationMs: number,
  reduced: boolean,
): ClockState {
  return startTimeline({ ...s, index, mode }, now, durationMs, reduced);
}

export type TickResult = { state: ClockState; advance: boolean };

/**
 * One frame. Returns the new state and whether the letter should move on to
 * the next scene now.
 */
export function tick(s: ClockState, now: number, cfg: ClockConfig): TickResult {
  const t = s.durationMs === 0 ? 1 : clamp01((now - s.startedAt) / s.durationMs);
  let dwell = s.dwell;
  const dt = Math.max(0, now - s.dwellAt);
  const moving = !s.paused && cfg.autoAdvance;
  // The reading time runs whenever the page isn't paused, as a timeline does;
  // only moving on waits for auto-advance. A scene drawn in phases under
  // reduced motion (the Platform wrap's sessions) reads it to cut between them.
  if (s.mode === 'dwell' && !s.paused) {
    const hold = Math.max(cfg.slideSeconds, cfg.minDwellSeconds) * 1000;
    dwell = clamp01(dwell + dt / hold);
  }
  const state = { ...s, t, dwell, dwellAt: now };
  const advance =
    moving && ((s.mode === 'timeline' && t >= 1) || (s.mode === 'dwell' && dwell >= 1));
  return { state, advance };
}

/** The clock moved on by `ms` of time that didn't count (a hidden tab). */
export const skipTime = (s: ClockState, ms: number): ClockState => ({
  ...s,
  startedAt: s.startedAt + ms,
  dwellAt: s.dwellAt + ms,
});

/** Does this frame still need another frame? (Stops the rAF loop when idle.) */
export function isIdle(
  s: ClockState,
  cfg: Pick<ClockConfig, 'autoAdvance'> & { hasNext?: boolean },
): boolean {
  if (s.t < 1) return false;
  const moving = cfg.autoAdvance && !s.paused;
  if (s.mode === 'dwell' && !s.paused && s.dwell < 1) return false;
  // A timeline that ended while paused moves on at the first frame after Play.
  if (s.mode === 'timeline' && moving && cfg.hasNext) return false;
  return true;
}

/** How full the current scene's progress bar is, 0..1. */
export function barFill(s: ClockState): number {
  if (s.mode === 'dwell') return s.dwell;
  if (s.mode === 'timeline') return s.t;
  if (s.mode === 'hold') return 1;
  return 0;
}

/* ── wipes between scenes (LetterV2 WIPES / WCLIP, 560 ms) ── */

export const WIPE_MS = 560;
export type WipeDir = 'b' | 'r' | 't' | 'l' | 'c';
const WIPES: readonly WipeDir[] = ['b', 'r', 't', 'l', 'c'];

/** The design picks the wipe by the target position. */
export const wipeFor = (index: number): WipeDir => WIPES[index % WIPES.length] ?? 'b';

/** clip-path for a wipe at eased progress `e` (0 hidden → 1 covering). The
    circle grows from `at`: the letter's 55% down, the carousel's centre. */
export function wipeClip(dir: WipeDir, e: number, at = '50% 55%'): string {
  const r = ((1 - e) * 100).toFixed(2);
  switch (dir) {
    case 'b':
      return `inset(${r}% 0 0 0)`;
    case 't':
      return `inset(0 0 ${r}% 0)`;
    case 'r':
      return `inset(0 0 0 ${r}%)`;
    case 'l':
      return `inset(0 ${r}% 0 0)`;
    default:
      return `circle(${(e * 120).toFixed(1)}% at ${at})`;
  }
}

/* ── easing and helpers the scenes share (LetterV2 ez / eio / eb / TY) ── */

/** Ease out (cubic). */
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
/** Ease in-out (cubic). */
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/**
 * Ease out with a small overshoot (a stamp landing). `c1` is how far it
 * overshoots: the letter's 1.4, the Platform wrap's 1.5.
 */
export const easeBack = (x: number, c1 = 1.4) => {
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Progress of `t` between `a` and `b`, 0..1: a scene's beat. */
export const segment = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

/** Text typed in: the first `p` of `text`. */
export const typed = (text: string, p: number) => text.slice(0, Math.round(text.length * p));
