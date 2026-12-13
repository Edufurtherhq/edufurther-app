/**
 * The letter's clock, as pure functions so it can be tested without a browser
 * (PRD 32 "Motion and sound"; LetterV2.dc.html componentDidMount / go / anim).
 *
 * Every scene runs a timeline `t` from 0 to 1 over its own duration; what the
 * scene draws is a function of `t`. How the letter moves on is the scene's
 * mode, which a scene changes as the mentor answers it:
 *
 *  - `timeline`: the scene is a sequence; it holds at its rest point for a
 *                short reading time, then plays the rest and moves on at 1.
 *  - `dwell`:    the scene's animation plays, then it holds still for the
 *                reading time (readingMs), then moves on.
 *  - `wait`:     the scene is asking something (a quiz, the unopened envelope,
 *                the goals); nothing moves on until the mentor acts, and the
 *                bottom bar stays hidden.
 *  - `hold`:     the scene stays, asking nothing (the final letter): its bar is full.
 *
 * The reading time is held at the scene's rest point (`restT`, default 1):
 * where its content is all on screen and still. What comes after the rest
 * point is a hand-off into the next scene (contents' tile growing
 * full-screen), played only on the way out, so no time is spent on a blank
 * or leaving frame. The bar fills across the whole time on screen (owner,
 * 13 Dec: first "too fast", then, with a 6 s tail on an exit frame, "too
 * slow, leaving a blank screen").
 *
 * Pause freezes everything: the animation, the reading time and the bar, as
 * stories do; Play goes on from the same frame. (The design only stopped
 * moving on; the owner overrode it, 13 Dec: "The pause and play doesn't work".)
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
  /** Where the current timeline holds for its reading time (0..1). */
  restT: number;
  /** 0..1 of the reading time, in `dwell` mode. */
  dwell: number;
  /** When `dwell` last advanced. */
  dwellAt: number;
  mode: SceneMode;
  paused: boolean;
  /** When the pause began (ms); read only while paused. */
  pausedAt: number;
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

/**
 * How long a page holds at its rest point, ms. A still page is on screen for
 * its animation plus the edition's slide time, or the scene's own floor if
 * that is longer: `max(floor, animation + slide)`. A sequence paces its beats
 * inside its own animation, so it holds half the slide time, enough to take
 * in its last beat. Nothing for a page that asks or holds.
 */
export function readingMs(
  mode: SceneMode,
  cfg: Pick<ClockConfig, 'slideSeconds' | 'minDwellSeconds'>,
  durationMs: number,
): number {
  const slide = cfg.slideSeconds * 1000;
  if (mode === 'dwell') return Math.max(cfg.minDwellSeconds * 1000 - durationMs, slide);
  if (mode === 'timeline') return slide / 2;
  return 0;
}

/** Does this mode move on by itself once read? */
const reads = (mode: SceneMode) => mode === 'timeline' || mode === 'dwell';

/** Start a scene's timeline (or restart it, e.g. after a quiz answer). */
export function startTimeline(
  s: ClockState,
  now: number,
  durationMs: number,
  reduced: boolean,
  restT = 1,
): ClockState {
  // Reduced motion: every sequence is already at its end, text in full; a
  // sequence that would move on at its end waits the reading time instead,
  // or the page would turn before it could be read.
  const d = reduced ? 0 : Math.max(0, durationMs);
  const mode = reduced && s.mode === 'timeline' ? 'dwell' : s.mode;
  return {
    ...s,
    mode,
    startedAt: now,
    durationMs: d,
    t: d === 0 ? 1 : 0,
    restT: clamp01(restT),
    dwell: 0,
    dwellAt: now,
  };
}

/** Enter scene `index` in `mode`. */
export function enterScene(
  s: ClockState,
  index: number,
  mode: SceneMode,
  now: number,
  durationMs: number,
  reduced: boolean,
  restT = 1,
): ClockState {
  return startTimeline({ ...s, index, mode }, now, durationMs, reduced, restT);
}

export type TickResult = { state: ClockState; advance: boolean };

/**
 * One frame. Returns the new state and whether the letter should move on to
 * the next scene now.
 */
export function tick(s: ClockState, now: number, cfg: ClockConfig): TickResult {
  // Paused: nothing moves, not the animation, the reading time or the bar.
  if (s.paused) return { state: s, advance: false };
  let { startedAt, dwell } = s;
  // The reading time runs at the rest point whether or not auto-advance is
  // on; only moving on waits for it. While it runs the timeline doesn't, so
  // the time spent there moves `startedAt` on. With auto-advance off the
  // page stays at rest once read: what follows is the way out. A scene drawn
  // in phases under reduced motion (the Platform wrap's sessions) reads
  // `dwell` to cut between them.
  if (reads(s.mode)) {
    const read = readingMs(s.mode, cfg, s.durationMs);
    const restAt = startedAt + s.restT * s.durationMs;
    const span = Math.max(0, now - Math.max(s.dwellAt, restAt));
    const held = cfg.autoAdvance ? Math.min(span, (1 - dwell) * read) : span;
    dwell = read > 0 ? clamp01(dwell + span / read) : now >= restAt ? 1 : 0;
    startedAt += held;
  }
  const t = s.durationMs === 0 ? 1 : clamp01((now - startedAt) / s.durationMs);
  const state = { ...s, startedAt, t, dwell, dwellAt: now };
  const advance = cfg.autoAdvance && reads(s.mode) && t >= 1 && dwell >= 1;
  return { state, advance };
}

/** The clock moved on by `ms` of time that didn't count (a hidden tab, a pause). */
export const skipTime = (s: ClockState, ms: number): ClockState => ({
  ...s,
  startedAt: s.startedAt + ms,
  dwellAt: s.dwellAt + ms,
  pausedAt: s.pausedAt + ms,
});

/** Pause or play. Play goes on from where the pause froze it. */
export function setPaused(s: ClockState, paused: boolean, now: number): ClockState {
  if (paused === s.paused) return s;
  if (paused) return { ...s, paused: true, pausedAt: now };
  return { ...skipTime(s, Math.max(0, now - s.pausedAt)), paused: false };
}

/** Does this frame still need another frame? (Stops the rAF loop when idle.) */
export function isIdle(
  s: ClockState,
  cfg: Pick<ClockConfig, 'autoAdvance'> & { hasNext?: boolean },
): boolean {
  if (s.paused) return true;
  if (!reads(s.mode)) return s.t >= 1;
  if (s.dwell < 1) return false;
  // Read: with auto-advance on, it plays on to the end and moves on (one
  // frame, if it was read with auto-advance off); off, it rests.
  if (!cfg.autoAdvance) return true;
  return s.t >= 1 && !cfg.hasNext;
}

/**
 * How full the current scene's progress bar is, 0..1: across the animation
 * and the reading time (`readMs`, from readingMs) as one, so it never sits
 * full or empty while the page waits, and never goes back.
 */
export function barFill(s: ClockState, readMs: number): number {
  if (s.mode === 'hold') return 1;
  if (!reads(s.mode)) return 0;
  const total = s.durationMs + readMs;
  return total > 0 ? clamp01((s.t * s.durationMs + s.dwell * readMs) / total) : 1;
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
