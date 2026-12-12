import {
  barFill,
  enterScene,
  isIdle,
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
  dwell: 0,
  dwellAt: 0,
  mode: 'timeline',
  paused: false,
};
const cfg = { slideSeconds: 6, autoAdvance: true, minDwellSeconds: 0 };

describe('letter clock', () => {
  it('runs a timeline from 0 to 1 and moves on at its end', () => {
    const half = tick(base, 500, cfg);
    expect(half.state.t).toBeCloseTo(0.5);
    expect(half.advance).toBe(false);
    const end = tick(base, 1000, cfg);
    expect(end.state.t).toBe(1);
    expect(end.advance).toBe(true);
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
    expect(barFill(at12.state)).toBe(1);
  });

  it('a held scene never moves on and shows a full bar', () => {
    const s = { ...base, mode: 'hold' as const };
    expect(tick(s, 60_000, cfg).advance).toBe(false);
    expect(barFill(s)).toBe(1);
  });

  it('pause stops moving on but not the animation', () => {
    const s = { ...base, paused: true };
    const r = tick(s, 1000, cfg);
    expect(r.state.t).toBe(1);
    expect(r.advance).toBe(false);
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
