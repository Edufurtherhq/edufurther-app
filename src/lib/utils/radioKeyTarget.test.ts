import { describe, expect, it } from 'vitest';
import { radioKeyTarget } from './focus';

describe('radioKeyTarget (WAI-ARIA radio group keys)', () => {
  it('Right and Down go to the next option, Left and Up to the previous, wrapping', () => {
    expect(radioKeyTarget('ArrowRight', 0, 3)).toBe(1);
    expect(radioKeyTarget('ArrowDown', 2, 3)).toBe(0);
    expect(radioKeyTarget('ArrowLeft', 0, 3)).toBe(2);
    expect(radioKeyTarget('ArrowUp', 1, 3)).toBe(0);
  });

  it('Home and End jump to the ends', () => {
    expect(radioKeyTarget('Home', 2, 4)).toBe(0);
    expect(radioKeyTarget('End', 0, 4)).toBe(3);
  });

  it('nothing for any other key, or no options', () => {
    expect(radioKeyTarget('a', 0, 3)).toBeNull();
    expect(radioKeyTarget('Enter', 0, 3)).toBeNull();
    expect(radioKeyTarget('ArrowRight', 0, 0)).toBeNull();
  });

  it('no option chosen yet (-1): the next key starts at the first', () => {
    expect(radioKeyTarget('ArrowRight', -1, 3)).toBe(0);
  });

  it('upIsNext: Up reads as more, Down as less (a star rating)', () => {
    expect(radioKeyTarget('ArrowUp', 1, 5, { upIsNext: true })).toBe(2);
    expect(radioKeyTarget('ArrowDown', 1, 5, { upIsNext: true })).toBe(0);
    expect(radioKeyTarget('ArrowUp', 4, 5, { upIsNext: true })).toBe(0);
  });
});
