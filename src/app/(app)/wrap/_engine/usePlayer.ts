'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  WIPE_MS,
  barFill,
  clamp01,
  easeInOut,
  enterScene,
  isIdle,
  startTimeline,
  tick,
  wipeFor,
  type ClockState,
  type SceneMode,
  type WipeDir,
} from './timeline';
import type { Ground, SceneEntry } from './types';

export type PlayerOptions<L> = {
  /** The scenes to play, in the backend's order (already resolved from the registry). */
  scenes: readonly SceneEntry<L>[];
  slideSeconds: number;
  autoAdvance: boolean;
  reduced: boolean;
  /** A scene came on screen: save the place, count the view. */
  onEnter?: (key: string, index: number) => void;
  /** Where to start (0 = the envelope; the PRD reopens there). */
  startIndex?: number;
};

export type Wipe = { dir: WipeDir; ground: Ground; e: number };
type WipeRun = Wipe & { startedAt: number; to: number };

export type Player = {
  index: number;
  scene: SceneEntry<unknown> | undefined;
  t: number;
  mode: SceneMode;
  paused: boolean;
  /** The covering wipe while moving between scenes, eased 0..1. */
  wipe: Wipe | null;
  /** One fill per scene, 0..1, for the progress bars. */
  bars: number[];
  go: (index: number) => void;
  next: () => void;
  prev: () => void;
  goTo: (key: string) => void;
  setMode: (mode: SceneMode, restartMs?: number) => void;
  togglePause: () => void;
};

const now = () => performance.now();

/**
 * Plays a list of scenes: the clock, moving on, pausing, and the wipe between
 * scenes. One requestAnimationFrame loop, running only while something moves
 * (a timeline, a reading-time bar, a wipe) so a letter left open costs nothing.
 */
export function usePlayer<L>({
  scenes,
  slideSeconds,
  autoAdvance,
  reduced,
  onEnter,
  startIndex = 0,
}: PlayerOptions<L>): Player {
  const first = scenes[startIndex];
  // Drawn at t = 0 on the first paint; the mount effect starts the clock (no
  // clock read during render).
  const [clock, setClock] = useState<ClockState>(() => ({
    index: startIndex,
    startedAt: 0,
    durationMs: first?.durationMs ?? 0,
    t: reduced ? 1 : 0,
    dwell: 0,
    dwellAt: 0,
    mode: first?.initialMode ?? 'wait',
    paused: false,
  }));
  const [wipe, setWipe] = useState<WipeRun | null>(null);
  // Source of truth for "a wipe is running", read synchronously by go().
  const wipeRef = useRef<WipeRun | null>(null);
  const setWipeBoth = useCallback((w: WipeRun | null) => {
    wipeRef.current = w;
    setWipe(w);
  }, []);

  // The loop reads the latest values without restarting on every frame.
  const live = useRef({ clock, wipe, scenes, slideSeconds, autoAdvance, reduced, onEnter });
  live.current = { clock, wipe, scenes, slideSeconds, autoAdvance, reduced, onEnter };

  const enter = useCallback((index: number) => {
    const { scenes: list, reduced: rm, onEnter: cb } = live.current;
    const s = list[index];
    if (!s) return;
    setClock((c) => enterScene({ ...c, paused: c.paused }, index, s.initialMode, now(), s.durationMs, rm));
    cb?.(s.key, index);
  }, []);

  // Start the first scene's clock, and count it as entered.
  useEffect(() => {
    enter(live.current.clock.index);
  }, [enter]);

  const go = useCallback(
    (index: number) => {
      const { scenes: list, reduced: rm, clock: c } = live.current;
      if (wipeRef.current || index < 0 || index >= list.length) return;
      const target = list[index];
      if (!target) return;
      if (index === c.index || rm) {
        enter(index);
        return;
      }
      setWipeBoth({ dir: wipeFor(index), ground: target.ground(0), e: 0, startedAt: now(), to: index });
    },
    [enter, setWipeBoth],
  );

  // The loop.
  const moving = wipe !== null || !isIdle(clock, { autoAdvance });
  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    const frame = () => {
      const L = live.current;
      const at = now();
      const w = wipeRef.current;
      if (w) {
        const p = clamp01((at - w.startedAt) / WIPE_MS);
        if (p >= 1) {
          setWipeBoth(null);
          enter(w.to);
        } else {
          setWipeBoth({ ...w, e: easeInOut(p) });
        }
      } else {
        const scene = L.scenes[L.clock.index];
        const r = tick(L.clock, at, {
          slideSeconds: L.slideSeconds,
          autoAdvance: L.autoAdvance,
          minDwellSeconds: scene?.minDwellSeconds ?? 0,
        });
        setClock(r.state);
        if (r.advance) go(L.clock.index + 1);
      }
      // Keeps going until nothing moves; the effect's cleanup stops it.
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [moving, enter, go, setWipeBoth]);

  const setMode = useCallback((mode: SceneMode, restartMs?: number) => {
    setClock((c) =>
      restartMs === undefined
        ? { ...c, mode, dwell: 0, dwellAt: now() }
        : startTimeline({ ...c, mode }, now(), restartMs, live.current.reduced),
    );
  }, []);

  const index = clock.index;
  const bars = useMemo(
    () => scenes.map((_, i) => (i < index ? 1 : i === index ? barFill(clock) : 0)),
    [scenes, index, clock],
  );

  const next = useCallback(() => go(live.current.clock.index + 1), [go]);
  const prev = useCallback(() => go(live.current.clock.index - 1), [go]);
  const goTo = useCallback(
    (key: string) => {
      const i = live.current.scenes.findIndex((s) => s.key === key);
      if (i >= 0) go(i);
    },
    [go],
  );
  const togglePause = useCallback(
    () => setClock((c) => ({ ...c, paused: !c.paused, dwellAt: now() })),
    [],
  );

  return {
    index,
    scene: scenes[index] as SceneEntry<unknown> | undefined,
    t: clock.t,
    mode: clock.mode,
    paused: clock.paused,
    wipe: wipe ? { dir: wipe.dir, ground: wipe.ground, e: wipe.e } : null,
    bars,
    go,
    next,
    prev,
    goTo,
    setMode,
    togglePause,
  };
}
