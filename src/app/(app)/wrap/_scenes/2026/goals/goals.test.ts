import { goodnessLetter } from '@/lib/api/mock/wraps';
import { toWrapLetter } from '@/lib/api/data/wraps';
import { goalsFrame } from './goalsFrame';
import { goalDelta, goalsView, stepGoal } from './goalsView';

const letter = () => toWrapLetter(goodnessLetter());

describe('goalsView', () => {
  it('reads three rows with this year to compare and the content limits', () => {
    const v = goalsView(letter());
    expect(v.rows.map((r) => r.key)).toEqual(['mentees', 'hours', 'sessions']);
    expect(v.rows[0]?.min).toBe(1);
    expect(v.rows[0]?.max).toBe(200);
    expect(v.saved).toBeNull();
    expect(v.sealed).toBe(false);
  });
  it('starts from saved goals when there are some', () => {
    const l = letter();
    const v = goalsView({ ...l, state: { ...l.state, goals: { mentees: 30, hours: 40, sessions: 50 } } });
    expect(v.start).toEqual({ mentees: 30, hours: 40, sessions: 50 });
    expect(v.saved).toEqual({ mentees: 30, hours: 40, sessions: 50 });
  });
});

describe('stepping', () => {
  const row = { key: 'mentees', icon: 'groups', tint: 'mint', last: 20, step: 1, min: 1, max: 200 } as const;
  it('stays inside the limits', () => {
    expect(stepGoal(row, 1, -1)).toBe(1);
    expect(stepGoal(row, 200, 1)).toBe(200);
    expect(stepGoal(row, 10, 1)).toBe(11);
  });
  it('compares with this year, or calls it new', () => {
    expect(goalDelta(row, 25)).toBe(25);
    expect(goalDelta(row, 15)).toBe(-25);
    expect(goalDelta({ ...row, last: null }, 5)).toBeNull();
  });
});

describe('goalsFrame', () => {
  it('rests with the rows, the buttons and the small headline', () => {
    const f = goalsFrame(1, false);
    expect(f.headTop).toBe(92);
    expect(f.up).toBe(1);
    expect(f.ctaOpacity).toBe(1);
    expect(f.ctaLive).toBe(true);
    expect(f.rows.every((r) => r.opacity === 1 && r.y === 0)).toBe(true);
  });
  it('starts with the headline low and the rows hidden', () => {
    const f = goalsFrame(0, false);
    expect(f.headTop).toBe(300);
    expect(f.rows[0]?.opacity).toBe(0);
    expect(f.ctaLive).toBe(false);
  });
  it('after setting, drops the stamp and hides the buttons', () => {
    const f = goalsFrame(1, true);
    expect(f.ctaOpacity).toBe(0);
    expect(f.stamp.opacity).toBe(1);
    expect(f.lockOpacity).toBe(1);
  });
});
