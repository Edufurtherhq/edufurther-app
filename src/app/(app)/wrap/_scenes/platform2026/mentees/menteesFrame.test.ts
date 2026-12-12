import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture } from '@/lib/api/mock/platformWrap';
import { figureFit } from '../motion';
import { menteesFrame, selectMentees } from './menteesFrame';

describe('mentees scene', () => {
  it('draws one figure per mentee, at most 100', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'public');
    expect(selectMentees(w)).toEqual({ year: 2026, mentees: 2184, people: 100 });
    w.figures.mentees = 37;
    expect(selectMentees(w).people).toBe(37);
  });

  it('starts empty: no count, no line, no figures shown', () => {
    const f = menteesFrame(0, { mentees: 100, people: 100 });
    expect(f).toMatchObject({ count: 0, lineOpacity: 0, lineY: 20, captionOpacity: 0 });
    expect(f.people.every((p) => p.opacity === 0)).toBe(true);
  });

  it('ripples the figures in from the centre', () => {
    // 1.8 s: the centre four are on their way, the corners not yet.
    const f = menteesFrame(1.8 / 5.8, { mentees: 100, people: 100 });
    expect(f.people[44]!.opacity).toBeGreaterThan(0);
    expect(f.people[0]!.opacity).toBe(0);
  });

  it('hops each figure once, after it has landed', () => {
    const mid = menteesFrame(3.5 / 5.8, { mentees: 100, people: 100 });
    expect(mid.people[44]!.y).toBeLessThan(0);
    expect(menteesFrame(1, { mentees: 100, people: 100 }).people[44]!.y).toBeCloseTo(0);
  });

  it('ends with everything in place (the reduced-motion frame)', () => {
    const f = menteesFrame(1, { mentees: 2184, people: 100 });
    expect(f).toMatchObject({ count: 2184, lineOpacity: 1, lineY: 0, captionOpacity: 1 });
    expect(f.countScale).toBeCloseTo(1);
    expect(f.people.every((p) => p.opacity === 1 && Math.abs(p.scale - 1) < 1e-9)).toBe(true);
  });
});

describe('figureFit', () => {
  it('keeps a figure as drawn up to its digits, and shrinks a longer one', () => {
    expect(figureFit('100', 3)).toBe(1);
    expect(figureFit('17', 2)).toBe(1);
    expect(figureFit('2,184', 3)).toBeCloseTo(3 / 4.6);
    expect(figureFit('146', 2)).toBeCloseTo(2 / 3);
  });
});
