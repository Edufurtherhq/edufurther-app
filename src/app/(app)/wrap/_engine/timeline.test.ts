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
  dwell: 0,
  dwellAt: 0,
  mode: 'timeline',
  paused: false,
  pausedAt: 0,
};
const cfg = { slideSeconds: 6, autoAdvance: true, minDwellSeconds: 0 };

describe('letter clock', () => {
  it('runs a timeline from 0 to 1, then a reading tail of slideSeconds, then moves on', () => {
    const half = tick(base, 500, cfg);
    expect(half.state.t).toBeCloseTo(0.5);
    expect(half.advance).toBe(false);
    const end = tick(base, 1000, cfg);
    expect(end.state.t).toBe(1);
    expect(end.advance).toBe(false);
    expect(tick(end.state, 6999, cfg).advance).toBe(false);
    expect(tick(end.state, 7000, cfg).advance).toBe(true);
  });

  it('starts the reading time when the animation ends, not when the page opens', () => {
    // A 7 s animation with an 8 s reading floor is on screen 15 s, not 8.
    const s = { ...base, mode: 'dwell' as const, durationMs: 7000 };
    const cfg8 = { ...cfg, minDwellSeconds: 8 };
    const at7 = tick(s, 7000, cfg8);
    expect(at7.state).toMatchObject({ t: 1, dwell: 0 });
    const at14 = tick(at7.state, 14_000, cfg8);
    expect(at14.advance).toBe(false);
    expect(at14.state.dwell).toBeCloseTo(7 / 8);
    expect(tick(at14.state, 15_000, cfg8).advance).toBe(true);
    // One long frame across the end counts only the part after it.
    expect(tick(s, 11_000, cfg8).state.dwell).toBeCloseTo(4 / 8);
  });

  it('fills the bar smoothly across the animation and the reading time', () => {
    const s = { ...base, mode: 'dwell' as const, durationMs: 7000 };
    const cfg8 = { ...cfg, minDwellSeconds: 8 };
    const read = readingMs('dwell', cfg8);
    let state: ClockState = s;
    let last = 0;
    for (let at = 0; at <= 15_000; at += 250) {
      state = tick(state, at, cfg8).state;
      const fill = barFill(state, read);
      expect(fill).toBeGreaterThanOrEqual(last);
      expect(fill).toBeCloseTo(at / 15_000, 5);
      last = fill;
    }
    expect(last).toBe(1);
  });

  it('reading time: a still page the longer of slideSeconds and its floor, a sequence slideSeconds', () => {
    expect(readingMs('dwell', { slideSeconds: 6, minDwellSeconds: 13 })).toBe(13_000);
    expect(readingMs('dwell', { slideSeconds: 9, minDwellSeconds: 8 })).toBe(9_000);
    expect(readingMs('timeline', { slideSeconds: 6, minDwellSeconds: 13 })).toBe(6_000);
    expect(readingMs('wait', cfg)).toBe(0);
    expect(readingMs('hold', cfg)).toBe(0);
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
