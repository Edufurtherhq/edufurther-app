import {
  barFill,
  enterScene,
  isIdle,
  readingMs,
  setPaused,
  skipTime,
  startTimeline,
  tick,
  typed,
  wipeClip,
  wipeFor,
  type ClockState,
} from './timeline';

const base: ClockState = {
  index: 0,
  startedAt: 0,
  durationMs: 1000,
  t: 0,
  restT: 1,
  dwell: 0,
  dwellAt: 0,
  mode: 'timeline',
  paused: false,
  pausedAt: 0,
};
const cfg = { slideSeconds: 6, autoAdvance: true, minDwellSeconds: 0 };

describe('letter clock', () => {
  it('runs a timeline to its end, holds half the slide time there, then moves on', () => {
    const half = tick(base, 500, cfg);
    expect(half.state.t).toBeCloseTo(0.5);
    expect(half.advance).toBe(false);
    const end = tick(base, 1000, cfg);
    expect(end.state.t).toBe(1);
    expect(end.advance).toBe(false);
    expect(tick(end.state, 3999, cfg).advance).toBe(false);
    expect(tick(end.state, 4000, cfg).advance).toBe(true);
  });

  it('holds at the rest point, then plays the hand-off and moves on at its end, no hold after it', () => {
    // contents: at rest at 0.8, then its first tile grows full-screen.
    let s: ClockState = { ...base, restT: 0.8 };
    let advancedAt = -1;
    let lastT = 0;
    for (let at = 0; at <= 5000 && advancedAt < 0; at += 50) {
      const r = tick(s, at, cfg);
      s = r.state;
      // Never past the rest point before it is read…
      if (s.dwell < 1) expect(s.t).toBeLessThanOrEqual(0.8);
      // …and once past it, never still: every frame moves on to the end.
      if (lastT > 0.8 && !r.advance) expect(s.t).toBeGreaterThan(lastT);
      lastT = s.t;
      if (r.advance) advancedAt = at;
    }
    // 0.8 s to rest, 3 s read, 0.2 s of hand-off: moves on the moment it ends.
    expect(advancedAt).toBe(4000);
    expect(tick({ ...base, restT: 0.8 }, 2000, cfg).state.t).toBeCloseTo(0.8);
  });

  it('auto-advance off: reads at the rest point and stays there, never on its way out', () => {
    const off = { ...cfg, autoAdvance: false };
    let s: ClockState = { ...base, restT: 0.8 };
    for (const at of [500, 800, 2000, 3800, 9000]) s = tick(s, at, off).state;
    expect(s).toMatchObject({ dwell: 1 });
    expect(s.t).toBeCloseTo(0.8);
    expect(isIdle(s, { ...off, hasNext: true })).toBe(true);
    // Switched on: the hand-off plays from the rest point and moves on.
    const on = tick(s, 9100, cfg);
    expect(on.state.t).toBeCloseTo(0.9);
    expect(isIdle(on.state, { ...cfg, hasNext: true })).toBe(false);
    expect(tick(on.state, 9200, cfg).advance).toBe(true);
  });

  it('a still page is on screen for max(its floor, animation + slide time)', () => {
    // rating: 12 s of animation, a 16 s floor: 18 s, not 28.
    const s = { ...base, mode: 'dwell' as const, durationMs: 12_000 };
    const cfg16 = { ...cfg, minDwellSeconds: 16 };
    const at12 = tick(s, 12_000, cfg16);
    expect(at12.state).toMatchObject({ t: 1, dwell: 0 });
    expect(tick(at12.state, 17_999, cfg16).advance).toBe(false);
    expect(tick(at12.state, 18_000, cfg16).advance).toBe(true);
    // A short animation with a long floor: the floor (reach: 5 s, floor 10).
    const reach = { ...s, durationMs: 5000 };
    const cfg10 = { ...cfg, minDwellSeconds: 10 };
    expect(tick(tick(reach, 5000, cfg10).state, 9999, cfg10).advance).toBe(false);
    expect(tick(tick(reach, 5000, cfg10).state, 11_000, cfg10).advance).toBe(true);
    // One long frame across the end counts only the part after it.
    expect(tick(s, 15_000, cfg16).state.dwell).toBeCloseTo(3 / 6);
  });

  it('fills the bar smoothly and never back across the animation, the rest and the hand-off', () => {
    for (const [mode, restT, durationMs, total] of [
      ['dwell', 1, 12_000, 18_000],
      ['timeline', 0.8, 18_000, 21_000],
      ['timeline', 1, 5600, 8600],
    ] as const) {
      const cfg16 = { ...cfg, minDwellSeconds: 16 };
      const read = readingMs(mode, cfg16, durationMs);
      let state: ClockState = { ...base, mode, restT, durationMs };
      let last = 0;
      for (let at = 0; at <= total; at += total / 80) {
        state = tick(state, at, cfg16).state;
        const fill = barFill(state, read);
        expect(fill).toBeGreaterThanOrEqual(last);
        expect(fill).toBeCloseTo(at / total, 5);
        last = fill;
      }
      expect(last).toBeCloseTo(1, 10);
    }
  });

  it('reading time: a still page tops up to max(floor, animation + slide), a sequence holds half the slide', () => {
    expect(readingMs('dwell', { slideSeconds: 6, minDwellSeconds: 16 }, 12_000)).toBe(6000);
    expect(readingMs('dwell', { slideSeconds: 6, minDwellSeconds: 13 }, 0)).toBe(13_000);
    expect(readingMs('dwell', { slideSeconds: 6, minDwellSeconds: 10 }, 3000)).toBe(7000);
    expect(readingMs('timeline', { slideSeconds: 6, minDwellSeconds: 13 }, 18_000)).toBe(3000);
    expect(readingMs('wait', cfg, 1000)).toBe(0);
    expect(readingMs('hold', cfg, 1000)).toBe(0);
  });

  it('holds a waiting scene however long it sits', () => {
    const s = { ...base, mode: 'wait' as const };
    expect(tick(s, 60_000, cfg).advance).toBe(false);
  });

  it('moves a dwell scene on after max(slideSeconds, the scene minimum)', () => {
    const s = { ...base, mode: 'dwell' as const, durationMs: 0, t: 1 };
    const cfg12 = { ...cfg, minDwellSeconds: 12 };
    expect(tick(s, 6_000, cfg12).advance).toBe(false);
    const at12 = tick(s, 12_000, cfg12);
    expect(at12.advance).toBe(true);
    expect(barFill(at12.state, 12_000)).toBe(1);
  });

  it('a held scene never moves on and shows a full bar', () => {
    const s = { ...base, mode: 'hold' as const };
    expect(tick(s, 60_000, cfg).advance).toBe(false);
    expect(barFill(s, 0)).toBe(1);
    expect(barFill({ ...base, mode: 'wait' }, 0)).toBe(0);
  });

  it('pause freezes the animation, the reading time and the bar; Play goes on from there', () => {
    const at400 = tick(base, 400, cfg).state;
    const paused = setPaused(at400, true, 400);
    const frozen = tick(paused, 60_000, cfg);
    expect(frozen).toMatchObject({ advance: false, state: { t: at400.t } });
    expect(barFill(frozen.state, 6000)).toBe(barFill(at400, 6000));
    expect(isIdle(paused, cfg)).toBe(true);
    // A minute later, Play: the next frame is 100 ms on from where it stopped.
    const playing = setPaused(frozen.state, false, 60_400);
    expect(tick(playing, 60_500, cfg).state.t).toBeCloseTo(0.5);
  });

  it('a paused dwell keeps its reading time', () => {
    const s = { ...base, mode: 'dwell' as const, durationMs: 0, t: 1 };
    const half = tick(s, 3000, cfg).state;
    const back = setPaused(setPaused(half, true, 3000), false, 50_000);
    expect(tick(back, 50_000, cfg).state.dwell).toBeCloseTo(0.5);
    expect(tick(back, 53_000, cfg).advance).toBe(true);
  });

  it('a hidden tab while paused is not counted twice', () => {
    const paused = setPaused(tick(base, 500, cfg).state, true, 500);
    const away = skipTime(paused, 10_000); // hidden from 600 to 10 600
    const playing = setPaused(away, false, 20_500);
    expect(tick(playing, 20_500, cfg).state.t).toBeCloseTo(0.5);
  });

  it('auto-advance off: the mentor moves on by hand', () => {
    expect(tick(base, 2000, { ...cfg, autoAdvance: false }).advance).toBe(false);
  });

  it('auto-advance off: the reading time still runs, unless paused, but never turns the page', () => {
    const s = startTimeline(base, 0, 9000, true);
    const off = { ...cfg, autoAdvance: false };
    const r = tick(s, 3000, off);
    expect(r.state.dwell).toBeGreaterThan(0);
    expect(r.advance).toBe(false);
    expect(isIdle(r.state, off)).toBe(false);
    expect(tick({ ...s, paused: true }, 3000, off).state.dwell).toBe(0);
    const done = tick(s, 999_999, off);
    expect(done).toMatchObject({ advance: false, state: { dwell: 1 } });
    expect(isIdle(done.state, off)).toBe(true);
  });

  it('reduced motion: every timeline is already at its end', () => {
    const s = startTimeline(base, 100, 9000, true);
    expect(s.t).toBe(1);
    expect(s.durationMs).toBe(0);
    // …and it waits the reading time rather than turning the page at once.
    expect(s.mode).toBe('dwell');
    expect(tick(s, 200, cfg).advance).toBe(false);
  });

  it('entering a scene resets its progress', () => {
    const s = enterScene({ ...base, dwell: 0.7, t: 1 }, 3, 'dwell', 50, 4200, false);
    expect(s).toMatchObject({ index: 3, mode: 'dwell', t: 0, dwell: 0, startedAt: 50 });
  });

  it('stops asking for frames once nothing moves', () => {
    expect(isIdle({ ...base, t: 0.5 }, cfg)).toBe(false);
    expect(isIdle({ ...base, t: 1, mode: 'wait' }, cfg)).toBe(true);
    expect(isIdle({ ...base, t: 1, mode: 'dwell', dwell: 0.4 }, cfg)).toBe(false);
    expect(isIdle({ ...base, t: 1, mode: 'dwell', dwell: 0.4, paused: true }, cfg)).toBe(true);
  });
});

describe('wipes', () => {
  it('cycles bottom, right, top, left, circle by target position', () => {
    expect([0, 1, 2, 3, 4, 5].map(wipeFor)).toEqual(['b', 'r', 't', 'l', 'c', 'b']);
  });

  it('clips from fully hidden to covering', () => {
    expect(wipeClip('b', 0)).toBe('inset(100.00% 0 0 0)');
    expect(wipeClip('b', 1)).toBe('inset(0.00% 0 0 0)');
    expect(wipeClip('c', 0.5)).toBe('circle(60.0% at 50% 55%)');
  });
});

describe('typed', () => {
  it('types in the first share of the text', () => {
    expect(typed('Dear Goodness,', 0)).toBe('');
    expect(typed('Dear Goodness,', 0.5)).toBe('Dear Go');
    expect(typed('Dear Goodness,', 1)).toBe('Dear Goodness,');
  });
});
