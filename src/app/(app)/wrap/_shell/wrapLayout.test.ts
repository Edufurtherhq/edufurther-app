import { DEFAULT_LAYOUT, WIDE_MIN_W, decideLayout, isWideWindow } from './wrapLayout';

describe('decideLayout', () => {
  it('the card is everyone’s default, large screens included', () => {
    expect(DEFAULT_LAYOUT).toBe('card');
    expect(decideLayout(DEFAULT_LAYOUT, 1440, 900)).toBe('card');
    expect(decideLayout(DEFAULT_LAYOUT, 390, 844)).toBe('card');
  });

  it('a saved Wide holds on a large landscape window', () => {
    expect(decideLayout('wide', 1440, 900)).toBe('wide');
    expect(decideLayout('wide', 1194, 834)).toBe('wide');
    expect(decideLayout('wide', WIDE_MIN_W, 768)).toBe('wide');
  });

  it('a saved Wide gives the card on a small or portrait window', () => {
    expect(decideLayout('wide', WIDE_MIN_W - 1, 600)).toBe('card');
    expect(decideLayout('wide', 390, 844)).toBe('card');
    expect(decideLayout('wide', 1024, 1366)).toBe('card');
    expect(decideLayout('wide', 1100, 1100)).toBe('card');
  });
});

describe('isWideWindow', () => {
  it('1024+ and wider than tall', () => {
    expect(isWideWindow(1440, 900)).toBe(true);
    expect(isWideWindow(1024, 768)).toBe(true);
    expect(isWideWindow(1023, 600)).toBe(false);
    expect(isWideWindow(1024, 1366)).toBe(false);
  });
});
