import { describe, expect, it } from 'vitest';
import { FILL_BASE_LH, FILL_MAX_GAP, FILL_MAX_LH, fitLetter } from './LetterScene';

const ROOM = 356;
/** A 12px text block whose height follows its line spacing and gap (~52 characters a line). */
function fakeText(chars: number, paragraphs: number) {
  const el = document.createElement('div');
  Object.defineProperty(el, 'offsetHeight', {
    get() {
      const lh = parseFloat(el.style.lineHeight);
      const gap = parseFloat(el.style.gap);
      const lines = Math.ceil(chars / 52) + paragraphs - 1;
      return lines * 12 * lh + gap * (paragraphs - 1);
    },
  });
  return el;
}

describe('a short letter fills its page, never past it', () => {
  it('a full letter (Goodness) keeps 1.45 and 5px', () => {
    const el = fakeText(880, 4);
    expect(fitLetter(el, ROOM, 4)).toEqual({ lh: FILL_BASE_LH, gap: 5 });
  });

  it('a short letter opens to 1.95, then its paragraph gaps, and still fits', () => {
    const el = fakeText(400, 3);
    const fit = fitLetter(el, ROOM, 3);
    expect(fit.lh).toBe(FILL_MAX_LH);
    expect(fit.gap).toBeGreaterThan(5);
    expect(fit.gap).toBeLessThanOrEqual(FILL_MAX_GAP);
    expect(el.style.lineHeight).toBe(String(FILL_MAX_LH));
    expect(el.offsetHeight).toBeLessThanOrEqual(ROOM);
  });

  it('a mid-length letter opens only as far as fits', () => {
    const el = fakeText(620, 4);
    const fit = fitLetter(el, ROOM, 4);
    expect(fit.lh).toBeGreaterThan(FILL_BASE_LH);
    expect(fit.lh).toBeLessThan(FILL_MAX_LH);
    expect(fit.gap).toBe(5);
    expect(el.offsetHeight).toBeLessThanOrEqual(ROOM);
  });

  it('a letter that only just fits at 1.45 never grows', () => {
    const el = fakeText(1040, 4);
    expect(fitLetter(el, ROOM, 4).lh).toBe(FILL_BASE_LH);
  });
});
