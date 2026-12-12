import { toWrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter } from '@/lib/api/mock/wraps';
import { fractionOf, rhythmFrame, selectRhythm, weekdayBars } from './rhythmFrame';

describe('selectRhythm', () => {
  it('takes the favourite day, its share, the week and stamp 3', () => {
    const v = selectRhythm(toWrapLetter(goodnessLetter()));
    expect(v).toMatchObject({ favouriteDay: 3, favouriteDayPct: 33, weekdays: [6, 5, 12, 5, 4, 2, 2] });
    expect(v.stamp).toMatchObject({ slot: 3, name: 'Midweek Ally' });
  });
});

describe('fractionOf', () => {
  it('says a near fraction in words, else nothing', () => {
    expect(fractionOf(33)).toBe('A third');
    expect(fractionOf(50)).toBe('Half');
    expect(fractionOf(60)).toBe('Three in five');
    expect(fractionOf(43)).toBeNull();
  });
});

describe('weekdayBars', () => {
  it('scales the busiest day to 96 and keeps a stub for a quiet one', () => {
    expect(weekdayBars([6, 5, 12, 5, 4, 2, 0])).toEqual([48, 40, 96, 40, 32, 16, 8]);
  });
});

describe('rhythmFrame', () => {
  it('asks first: the question types in, then the days appear', () => {
    expect(rhythmFrame(0.3, false).buttons).toBe(0);
    const asked = rhythmFrame(1, false);
    expect(asked.question).toBe(1);
    expect(asked.buttons).toBe(1);
    expect(asked.react).toBe(0);
  });

  it('answers: the day, then the stamp, ending on its caption', () => {
    const mid = rhythmFrame(0.25, true);
    expect(mid.dayOpacity).toBe(1);
    expect(mid.underline).toBe(1);
    const end = rhythmFrame(1, true);
    expect(end.firstOpacity).toBe(0);
    expect(end.drop.opacity).toBe(1);
    expect(end.cap).toBe(1);
  });
});
