import { Player } from './player';
import { WIPE_MS } from './timeline';
import type { SceneEntry } from './types';

type L = object;
const scene = (key: string, over: Partial<SceneEntry<L>> = {}): SceneEntry<L> => ({
  key,
  durationMs: 1000,
  initialMode: 'timeline',
  ground: () => 'blue',
  render: () => null,
  ...over,
});

/** A hand-turned clock: frames run when the test says. */
function fakeTime() {
  let at = 0;
  let pending: (() => void) | null = null;
  return {
    get now() {
      return at;
    },
    set now(v: number) {
      at = v;
    },
    clock: {
      now: () => at,
      frame: (cb: () => void) => {
        pending = cb;
        return 1;
      },
      cancel: () => {
        pending = null;
      },
    },
    advance(ms: number) {
      at += ms;
      const cb = pending;
      pending = null;
      cb?.();
    },
    get waiting() {
      return pending !== null;
    },
  };
}

const config = { slideSeconds: 6, autoAdvance: true, reduced: false };

describe('Player', () => {
  it('enters the first scene on start and reports it', () => {
    const time = fakeTime();
    const onEnter = vi.fn();
    const p = new Player(
      [scene('envelope'), scene('member_since')],
      { ...config, onEnter },
      time.clock,
    );
    p.start();
    expect(onEnter).toHaveBeenCalledWith('envelope', 0);
    expect(p.getView().index).toBe(0);
  });

  it('moves on after a timeline and its reading tail, through a wipe, then enters the next', () => {
    const time = fakeTime();
    const onEnter = vi.fn();
    const p = new Player([scene('a'), scene('b')], { ...config, onEnter }, time.clock);
    p.start();
    time.advance(500);
    expect(p.getView().t).toBeCloseTo(0.5);
    time.advance(500); // t = 1: the reading tail (slideSeconds) starts
    expect(p.getView()).toMatchObject({ t: 1, wipe: null });
    // The bar keeps filling across the tail: 1 s animation + 6 s reading.
    expect(p.getView().bars[0]).toBeCloseTo(1 / 7);
    time.advance(3000);
    expect(p.getView().bars[0]).toBeCloseTo(4 / 7);
    time.advance(3000); // read: moves on, the wipe starts
    expect(p.getView().wipe).not.toBeNull();
    time.advance(WIPE_MS);
    expect(p.getView()).toMatchObject({ index: 1, wipe: null });
    expect(onEnter).toHaveBeenLastCalledWith('b', 1);
  });

  it('stops asking for frames while a scene waits for an answer', () => {
    const time = fakeTime();
    const p = new Player(
      [scene('minutes', { initialMode: 'wait', durationMs: 100 })],
      config,
      time.clock,
    );
    p.start();
    time.advance(100);
    expect(time.waiting).toBe(false);
    // An answer restarts the timeline: frames again.
    p.setMode('timeline', 1000);
    expect(time.waiting).toBe(true);
  });

  it('pause holds the page; the bars report it', () => {
    const time = fakeTime();
    const p = new Player([scene('a', { initialMode: 'dwell' }), scene('b')], config, time.clock);
    p.start();
    p.togglePause();
    time.advance(60_000);
    expect(p.getView()).toMatchObject({ index: 0, paused: true });
    expect(p.getView().bars).toEqual([0, 0]);
  });

  it('reduced motion: no wipe, and the page waits its reading time', () => {
    const time = fakeTime();
    const p = new Player([scene('a'), scene('b')], { ...config, reduced: true }, time.clock);
    p.start();
    expect(p.getView()).toMatchObject({ t: 1, mode: 'dwell' });
    p.next();
    expect(p.getView()).toMatchObject({ index: 1, wipe: null });
  });

  it('goTo jumps by key and ignores a scene that is not shown', () => {
    const time = fakeTime();
    const p = new Player(
      [scene('a'), scene('b'), scene('c')],
      { ...config, reduced: true },
      time.clock,
    );
    p.start();
    p.goTo('c');
    expect(p.getView().index).toBe(2);
    p.goTo('share');
    expect(p.getView().index).toBe(2);
  });

  it('keeps the scene cue state until the next scene', () => {
    const time = fakeTime();
    const p = new Player([scene('a'), scene('b')], { ...config, reduced: true }, time.clock);
    p.start();
    p.setCue({ done: true });
    expect(p.getCue()).toEqual({ done: true });
    p.next();
    expect(p.getCue()).toEqual({});
  });

  it('pause freezes the animation and the bar and stops the frames; Play goes on from there', () => {
    const time = fakeTime();
    const p = new Player([scene('a', { durationMs: 2000 }), scene('b')], config, time.clock);
    p.start();
    time.advance(500);
    const before = p.getView();
    p.togglePause();
    expect(time.waiting).toBe(false);
    time.now += 60_000; // a minute paused: no frames, nothing moves
    expect(p.getView()).toMatchObject({ index: 0, paused: true, t: before.t, bars: before.bars });
    p.togglePause();
    expect(time.waiting).toBe(true);
    time.advance(500);
    expect(p.getView()).toMatchObject({ index: 0, paused: false, t: 0.5 });
  });

  it('turning a page or answering while paused plays again', () => {
    const time = fakeTime();
    const p = new Player([scene('a'), scene('b', { initialMode: 'wait' })], config, time.clock);
    p.start();
    p.togglePause();
    p.next();
    time.advance(WIPE_MS);
    expect(p.getView()).toMatchObject({ index: 1, paused: false });
    p.togglePause();
    p.setMode('timeline', 1000);
    expect(p.getView().paused).toBe(false);
    time.advance(500);
    expect(p.getView().t).toBeCloseTo(0.5);
  });

  it('the last scene stops asking for frames once its timeline and reading tail end', () => {
    const time = fakeTime();
    const p = new Player([scene('a')], config, time.clock);
    p.start();
    time.advance(500);
    time.advance(600);
    expect(time.waiting).toBe(true);
    time.advance(6000);
    expect(p.getView().bars).toEqual([1]);
    expect(time.waiting).toBe(false);
  });

  it('time in a hidden tab does not play the page on', () => {
    const time = fakeTime();
    const p = new Player([scene('a', { durationMs: 9000 }), scene('b')], config, time.clock);
    p.start();
    time.advance(900); // t = 0.1
    const setHidden = (v: boolean) => {
      Object.defineProperty(document, 'hidden', { value: v, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    setHidden(true);
    time.now += 60_000; // a minute away, no frames
    setHidden(false);
    time.advance(16);
    expect(p.getView()).toMatchObject({ index: 0, wipe: null });
    expect(p.getView().t).toBeLessThan(0.2);
    p.stop();
  });

  it('a scene may name its own wipe (PlatformWrap); Replay goes back to the first, playing', () => {
    const time = fakeTime();
    const p = new Player(
      [scene('title'), scene('mentees', { wipe: 'l', initialMode: 'wait' })],
      config,
      time.clock,
    );
    p.start();
    p.next();
    expect(p.getView().wipe?.dir).toBe('l');
    time.advance(WIPE_MS);
    expect(p.getView().index).toBe(1);
    p.togglePause();
    p.replay();
    time.advance(WIPE_MS);
    expect(p.getView()).toMatchObject({ index: 0, paused: false });
  });
});
