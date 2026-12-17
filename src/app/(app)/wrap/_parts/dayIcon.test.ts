import { dayIcon, isWeekend } from './dayIcon';

describe('dayIcon', () => {
  it('Saturday and Sunday take the weekend glyph, the week the repeat one', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(dayIcon)).toEqual([
      'event_repeat',
      'event_repeat',
      'event_repeat',
      'event_repeat',
      'event_repeat',
      'weekend',
      'weekend',
    ]);
    expect(isWeekend(5)).toBe(false);
  });
});
